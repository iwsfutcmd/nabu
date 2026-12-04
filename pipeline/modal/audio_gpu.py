"""Generate a course's audio on a Modal GPU: `nabu audio generate` on a T4, from main as pushed.

Kaggle's twin (pipeline/kaggle/audio_gpu.py), for when Kaggle's queue does not move. A cloud
session cannot hold a Modal token (its proxy injects one header a host; Modal wants two), so the
GitHub workflow .github/workflows/audio-modal.yml runs this file with the repository secrets
MODAL_TOKEN_ID and MODAL_TOKEN_SECRET. From a cloud session:

    gh api -X POST repos/iwsfutcmd/nabu/actions/workflows/audio-modal.yml/dispatches \\
      -f ref=main -f 'inputs[action]=start' -f 'inputs[course]=mr' -f 'inputs[check]=true'
    # later: inputs[action]=status (the run's status.json and log tail in the job's log),
    # then inputs[action]=fetch, which commits courses/<course>/audio to the branch audio-<course>

`start` deploys this app and spawns `generate`, which runs on its own (up to 24 h) after the
workflow ends. The run clones main, installs what `nabu audio generate` needs (Node 22, pnpm, uv,
the pipeline with the omnivoice and speech groups, CUDA PyTorch in place of the pinned CPU build)
and makes every clip main lacks. Every 5 minutes, and at the end, it copies the course's audio to
the volume `nabu-audio` (<course>/audio) with <course>/status.json and <course>/generate.log, so a
run cut short resumes from there (`fresh` starts from main's audio alone). Bring the clips over as
pipeline/kaggle/audio_gpu.py says: the index with every clip it lists, never one without the other.

Billing: only GPU time costs (a T4 for a course of ~1,000 clips: a few hours). Without a payment
method on the Modal workspace its monthly credit is a hard cap; with one, set a spending limit.
"""

import json
import subprocess
import threading
import time
from pathlib import Path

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
def generate(course: str, check: bool = True, fresh: bool = False) -> dict:
    out = VOL / course
    out.mkdir(parents=True, exist_ok=True)
    log = out / "generate.log"
    audio = REPO / "courses" / course / "audio"
    start = time.time()
    status = {"course": course, "state": "starting", "check": check, "started": start}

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
        sh(f"git clone --depth 1 {REPO_URL} {REPO}")
        commit = subprocess.run(
            ["git", "-C", str(REPO), "rev-parse", "HEAD"], capture_output=True, text=True
        ).stdout.strip()
        save(state="installing", commit=commit)
        if not fresh and (out / "audio" / "index.yaml").exists():
            # Resume: what an earlier run made (generation keeps a clip only if its sha256 matches).
            sh(f"mkdir -p {audio} && cp -r {out}/audio/. {audio}/")
        sh(f"cd {REPO} && pnpm install --frozen-lockfile --filter '@nabu/core-cli...'")
        sh(f"cd {REPO}/pipeline && uv sync --group omnivoice --group speech")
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
