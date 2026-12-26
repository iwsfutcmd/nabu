"""Generate a course's audio on a Modal GPU: `nabu audio generate` on a T4, from main as pushed.

Kaggle's twin (pipeline/kaggle/audio_gpu.py), for when Kaggle's queue does not move. A cloud
session cannot hold Modal's own token (its proxy adds one header a host; Modal's API wants two),
so this app also serves a small control API, `api`, at https://<workspace>--nabu-audio-api.<region>.modal.run,
which takes one header: `Authorization: Bearer <NABU_AUDIO_TOKEN>`. A cloud session keeps that
token as the environment's network secret for the host, so the proxy adds it and the session
drives a run itself with pipeline/modal/audio.sh:

    pipeline/modal/audio.sh start mr            # --no-check, --no-align, --fresh
    pipeline/modal/audio.sh status mr           # status.json, the call's state, the log's tail
    pipeline/modal/audio.sh wait mr             # a line whenever the state or clip count moves
    pipeline/modal/audio.sh clips mr <dir>      # index.yaml with every clip it lists, as a tar
    pipeline/modal/audio.sh stop mr

.github/workflows/audio-modal.yml deploys the app on every push to main that changes this folder
(repository secrets MODAL_TOKEN_ID, MODAL_TOKEN_SECRET and NABU_AUDIO_TOKEN; it copies the last into
the Modal secret `nabu-audio-api`). Nothing else goes through GitHub.

`start` spawns `generate`, which clones main, installs what `nabu audio generate` needs (Node 22,
pnpm, uv, the pipeline with the omnivoice, speech and tts groups, CUDA PyTorch for the pinned CPU
build) and makes every clip main lacks. With `align` (the default, as Kaggle's ALIGN), `nabu audio
align` then gives every voice's clips that have none word timings, on the GPU (#334): run with
nothing left to make, it only aligns (#401). Every 5 minutes, and at the end, it copies the course's
audio to the volume `nabu-audio` (<course>/audio) with <course>/status.json and
<course>/generate.log, so a run cut short resumes from there (`fresh` starts from main's audio
alone). Bring the clips over as pipeline/kaggle/audio_gpu.py says: the index with every clip it
lists, never one without the other.

Billing: only GPU time costs (a T4 for a course of ~1,000 clips: about two hours). Without a payment
method on the Modal workspace its monthly credit is a hard cap; with one, set a spending limit. The
token starts GPU runs: keep it only in repository secrets and the environment's network secret.
"""

import hmac
import io
import json
import os
import re
import subprocess
import tarfile
import threading
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any

import modal

REPO_URL = "https://github.com/iwsfutcmd/nabu"
VOL = Path("/vol")
REPO = Path("/tmp/nabu")

image = (
    modal.Image.debian_slim(python_version="3.13")
    .apt_install(
        "git",
        "curl",
        "xz-utils",
        "espeak-ng",
        "ffmpeg",
        "libicu-dev",
        "pkg-config",
        "build-essential",
    )
    .run_commands(
        # Node 22 (core-cli runs TypeScript source directly: Node >= 22.18), pnpm and uv.
        "cd /opt && f=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | "
        "grep -o 'node-v22[^ ]*-linux-x64.tar.xz') && "
        "curl -fsSLO https://nodejs.org/dist/latest-v22.x/$f "
        "&& tar -xJf $f && rm $f && ln -sfn /opt/${f%.tar.xz} /opt/node",
        "PATH=/opt/node/bin:$PATH npm install -g --silent pnpm@10.28.0",
        "pip install -q uv",
    )
    .env({"PATH": "/opt/node/bin:/usr/local/bin:/usr/bin:/bin"})
)

app = modal.App("nabu-audio")
volume = modal.Volume.from_name("nabu-audio", create_if_missing=True)


@app.function(image=image, gpu="T4", timeout=24 * 3600, volumes={str(VOL): volume})
def generate(course: str, check: bool = True, fresh: bool = False, align: bool = True) -> dict:
    out = VOL / course
    out.mkdir(parents=True, exist_ok=True)
    log = out / "generate.log"
    audio = REPO / "courses" / course / "audio"
    start = time.time()
    status = {
        "course": course,
        "state": "starting",
        "check": check,
        "align": align,
        "started": start,
    }

    def save(**changes) -> None:
        status.update(changes, updated=time.time())
        if audio.is_dir():
            status["clips"] = (
                len(list((audio / "clips").glob("*"))) if (audio / "clips").is_dir() else 0
            )
            (out / "audio").mkdir(exist_ok=True)
            subprocess.run(f"cp -ru {audio}/. {out}/audio/", shell=True)
        (out / "status.json").write_text(json.dumps(status, indent=2))
        volume.commit()

    def sh(cmd: str, check_code: bool = True) -> int:
        with open(log, "a") as f:
            f.write(f"\n$ {cmd}\n")
            f.flush()
            t = time.time()
            code = subprocess.run(
                cmd, shell=True, executable="/bin/bash", stdout=f, stderr=subprocess.STDOUT
            ).returncode
            f.write(f"[exit {code}, {time.time() - t:.0f} s]\n")
        if check_code and code:
            raise RuntimeError(f"failed ({code}): {cmd}")
        return code

    def heartbeat() -> None:
        while status["state"] not in ("done", "failed"):
            time.sleep(300)
            save()

    log.write_text("")
    save()
    threading.Thread(target=heartbeat, daemon=True).start()
    try:
        sh("nvidia-smi; nproc; free -g | head -2; df -h /tmp | tail -1")
        sh(f"git clone --depth 1 --recurse-submodules --shallow-submodules {REPO_URL} {REPO}")
        commit = subprocess.run(
            ["git", "-C", str(REPO), "rev-parse", "HEAD"], capture_output=True, text=True
        ).stdout.strip()
        save(state="installing", commit=commit)
        if not fresh and (out / "audio" / "index.yaml").exists():
            # Resume: what an earlier run made (generation keeps a clip only if its sha256 matches).
            sh(f"mkdir -p {audio} && cp -r {out}/audio/. {audio}/")
        sh(f"cd {REPO} && pnpm install --frozen-lockfile --filter '@nabu/core-cli...'")
        # icu: PyICU, for a course's RBNF drills (fa); without it they are no items, and a voice's
        # `spoken` naming one stops generate.
        groups = "--group omnivoice --group speech --group tts --group icu"
        sh(f"cd {REPO}/pipeline && uv sync {groups}")
        py = f"{REPO}/pipeline/.venv/bin/python"
        # As on Kaggle: the lock's torch is CPU-only here; the newest pair built for CUDA 12.6.
        sh(
            f"uv pip install --python {py} --reinstall torch==2.11.0 torchaudio==2.11.0 "
            "--index-url https://download.pytorch.org/whl/cu126"
        )
        sh(
            f'{py} -c "import torch; '
            f"print('cuda', torch.cuda.is_available(), torch.cuda.get_device_name(0))\""
        )
        save(state="generating")
        flag = "--check" if check else "--no-check"
        code = sh(
            f"cd {REPO}/pipeline && "
            f"uv run --no-sync nabu audio generate ../courses/{course} {flag}",
            check_code=False,
        )
        if align:
            # As on Kaggle: timings for every clip without them, whatever generate's exit.
            save(state="aligning")
            sh(
                f"cd {REPO}/pipeline && uv run --no-sync nabu audio align ../courses/{course}",
                check_code=False,
            )
        sh(
            f"cd {REPO}/pipeline && uv run --no-sync nabu audio report ../courses/{course} "
            f"> {out}/report.txt 2>&1",
            check_code=False,
        )
        save(
            state="done" if code == 0 else "failed",
            exit=code,
            minutes=round((time.time() - start) / 60),
        )
    except Exception as error:  # keep whatever was made, then say what failed
        save(state="failed", error=str(error), minutes=round((time.time() - start) / 60))
    return status


# The control API. `make_api` takes what it touches as arguments: it runs in a test without Modal.

COURSE = re.compile(r"^[a-z][a-z0-9-]*$")
RUNNING = ("starting", "installing", "generating", "aligning")


def make_api(
    root: Path,
    token: str,
    spawn: Callable[[str, bool, bool, bool], str],
    call_state: Callable[[str], str],
    cancel: Callable[[str], None],
    reload: Callable[[], None] = lambda: None,
    commit: Callable[[], None] = lambda: None,
) -> Any:
    from fastapi import Depends, FastAPI, Header, HTTPException
    from fastapi.responses import Response

    def authorized(authorization: str = Header("")) -> None:
        given = authorization.removeprefix("Bearer ").strip()
        if not token or not hmac.compare_digest(given.encode(), token.encode()):
            raise HTTPException(401, "unauthorized")

    api = FastAPI(dependencies=[Depends(authorized)], docs_url=None, redoc_url=None)

    def folder(course: str) -> Path:
        if not COURSE.match(course):
            raise HTTPException(400, "bad course id")
        return root / course

    def read_json(path: Path) -> dict[str, Any] | None:
        return json.loads(path.read_text()) if path.exists() else None

    def call_of(course: str) -> dict[str, Any] | None:
        call = read_json(folder(course) / "call.json")
        if call:
            call["state"] = call_state(call["id"])
        return call

    @api.get("/runs")
    def runs() -> dict[str, Any]:
        reload()
        out: dict[str, Any] = {}
        for d in sorted(root.iterdir()) if root.exists() else []:
            status = read_json(d / "status.json")
            if status and COURSE.match(d.name):
                out[d.name] = {k: status.get(k) for k in ("state", "clips", "updated")}
        return out

    @api.get("/status/{course}")
    def status(course: str, lines: int = 40) -> dict[str, Any]:
        reload()
        d = folder(course)
        log = d / "generate.log"
        tail = log.read_text(errors="replace").splitlines()[-max(1, min(lines, 2000)) :]
        return {
            "status": read_json(d / "status.json"),
            "call": call_of(course),
            "log": tail if log.exists() else [],
        }

    @api.get("/report/{course}")
    def report(course: str) -> Response:
        reload()
        path = folder(course) / "report.txt"
        if not path.exists():
            raise HTTPException(404, "no report yet")
        return Response(path.read_text(errors="replace"), media_type="text/plain; charset=utf-8")

    @api.post("/start/{course}")
    def start(
        course: str, check: bool = True, fresh: bool = False, align: bool = True
    ) -> dict[str, Any]:
        reload()
        d = folder(course)
        call = call_of(course)
        if call and call["state"] == "running":
            raise HTTPException(409, f"a run is going: {call['id']}")
        d.mkdir(parents=True, exist_ok=True)
        call = {
            "id": spawn(course, check, fresh, align),
            "check": check,
            "fresh": fresh,
            "align": align,
            "spawned": time.time(),
        }
        (d / "call.json").write_text(json.dumps(call))
        commit()
        return call

    @api.post("/stop/{course}")
    def stop(course: str) -> dict[str, Any]:
        reload()
        d = folder(course)
        call = call_of(course)
        if not call:
            raise HTTPException(404, "no run")
        cancel(call["id"])
        status = read_json(d / "status.json")
        if status and status.get("state") in RUNNING:
            status.update(state="stopped", updated=time.time())
            (d / "status.json").write_text(json.dumps(status, indent=2))
            commit()
        return {"stopped": call["id"]}

    @api.get("/clips/{course}")
    def clips(course: str) -> Response:
        # The index and the clips it lists, as one tar (index.yaml, clips/...), never one alone.
        reload()
        audio = folder(course) / "audio"
        index = audio / "index.yaml"
        if not index.exists():
            raise HTTPException(404, "no audio yet")
        names = set(re.findall(r"clips/[^\s'\"]+", index.read_text()))
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w") as tar:
            tar.add(index, "index.yaml")
            for name in sorted(names):
                if (audio / name).is_file():
                    tar.add(audio / name, name)
        return Response(buf.getvalue(), media_type="application/x-tar")

    return api


api_image = modal.Image.debian_slim(python_version="3.13").pip_install("fastapi[standard]")


@app.function(
    image=api_image,
    volumes={str(VOL): volume},
    secrets=[modal.Secret.from_name("nabu-audio-api")],
    timeout=600,
)
@modal.asgi_app(label="nabu-audio-api")
def api() -> Any:
    def call_state(call_id: str) -> str:
        try:
            modal.FunctionCall.from_id(call_id).get(timeout=0)
        except TimeoutError:
            return "running"
        except Exception as error:  # cancelled, crashed, preempted for good
            return f"ended: {type(error).__name__}"
        return "finished"

    return make_api(
        VOL,
        os.environ.get("NABU_AUDIO_TOKEN", ""),
        spawn=lambda c, check, fresh, align: (
            generate.spawn(course=c, check=check, fresh=fresh, align=align).object_id
        ),
        call_state=call_state,
        cancel=lambda call_id: modal.FunctionCall.from_id(call_id).cancel(),
        reload=volume.reload,
        commit=volume.commit,
    )
