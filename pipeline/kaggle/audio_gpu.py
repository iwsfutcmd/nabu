"""Generate a course's audio on a Kaggle GPU: `nabu audio generate` on a T4, from main as pushed
(or the branch REF names), then `nabu audio align` where ALIGN is set.

Heavy compute runs on Kaggle, not on a session's CPU (the owner, 2026-11-24): OmniVoice takes
about 30 s a clip on a cloud container's CPU, about 11 s on a T4. To run it, from a cloud session
(the proxy adds the Kaggle credentials; the CLI only wants placeholders in their format):

    cp -r pipeline/kaggle <scratch>/kaggle && cd <scratch>/kaggle  # set COURSE, CHECK below
    export KAGGLE_USERNAME=iwsfutcmd KAGGLE_KEY=0123456789abcdef0123456789abcdef
    uvx --with six kaggle kernels push -p .
    uvx --with six kaggle kernels status iwsfutcmd/nabu-audio-gpu  # RUNNING, then COMPLETE
    uvx --with six kaggle kernels output iwsfutcmd/nabu-audio-gpu -p out

The run clones the public repo and installs what `nabu audio generate` needs: Node 22 for the
compiler's core-cli, uv and the pipeline with the omnivoice, speech and tts groups, and the runtime
of a voice that runs in one (RUNTIMES: uz's Navoiy in pipeline/runtimes/cosyvoice). It swaps the
CPU PyTorch for a CUDA build (this run only), makes every clip main lacks (generation resumes), and
leaves <course>-audio.tar (courses/<course>/audio: index.yaml, clips/, voices/) and the logs in
/kaggle/working. With ALIGN, `nabu audio align` then gives every voice's clips that have none word
timings, on the GPU (#334): run with nothing left to make, it only aligns. Whatever happens, the
audio made so far is packed: the index is saved after every batch. Bring it over by copying
index.yaml and the clips it names into courses/<course>/audio, then `pnpm bundles`; commit the
index with every clip it lists, never one without the other.
"""

import os
import subprocess
import sys
import threading
import time
from pathlib import Path

COURSE = "bar"
# The Whisper round trip (ADR 0060): off where Whisper cannot read the language (bar: it writes
# Standard German, ADR 0156). Where Whisper has no such language at all (grc), generate skips the
# check by itself and says so (#360).
CHECK = False
# Further takes of the clips the round trip did not pass (ADR 0200); needs CHECK.
RETAKE = False
# One voice of the cast (its id), or None for all; and one part of the clips, "k/n" from 0, or None.
# A slow voice is split over machines: push this n times, each with its own k and its own `id` and
# `title` in kernel-metadata.json (five CPU sessions run at once), then `nabu audio join
# ../courses/<course> <each run's audio directory>`.
VOICE: str | None = None
SHARD: str | None = None
# Word timings for every clip without them, once generated (OmniVoice, Navoiy, Piper give none).
ALIGN = True
# A T4. Off for voices that need none (Supertonic, Piper, eSpeak NG): set `enable_gpu` to false in
# kernel-metadata.json too, and the run waits in no GPU queue; Whisper's check is then slower.
GPU = True
# The branch or tag to clone: main, or a pushed branch whose clips or code are not merged yet.
REF = "main"
# Voices whose model runs in a runtime of its own (pipeline/runtimes/<name>, its own uv project and
# torch): the runtime, and the CUDA build of its pinned torch that stands in for the CPU one here.
RUNTIMES = {
    "navoiy": ("cosyvoice", "torch==2.3.1 torchaudio==2.3.1", "cu121"),
    "qwen": ("qwen", "torch==2.8.0 torchaudio==2.8.0", "cu126"),
}

W = Path("/kaggle/working")
REPO = Path("/tmp/nabu")
LOG = W / "run.log"
STOP_AFTER = 10.5 * 3600  # Kaggle stops a session at 12 h; pack well before
AUDIO = REPO / "courses" / COURSE / "audio"


def sh(cmd: str, check: bool = True, timeout: float | None = None) -> int:
    with open(LOG, "a") as log:
        log.write(f"\n$ {cmd}\n")
    print(f"\n$ {cmd}", flush=True)
    t = time.time()
    try:
        # pipefail: a command piped to `tee` fails as itself, not as the tee that logged it.
        cmd = f"set -o pipefail; {cmd}"
        code = subprocess.run(cmd, shell=True, timeout=timeout, executable="/bin/bash").returncode
    except subprocess.TimeoutExpired:
        code = 124
    msg = f"[exit {code}, {time.time() - t:.0f} s]"
    print(msg, flush=True)
    with open(LOG, "a") as log:
        log.write(msg + "\n")
    if check and code:
        raise RuntimeError(f"failed: {cmd}")
    return code


def heartbeat() -> None:
    # Every 5 minutes, how many clips are on disk: the run's only sign of progress mid-way.
    clips = AUDIO / "clips"
    while True:
        time.sleep(300)
        if clips.is_dir():
            n = len(list(clips.glob("*.mp3")))
            print(f"[heartbeat {(time.time() - start) / 60:.0f} min] {n} clips on disk", flush=True)


start = time.time()
made = 1  # the exit code of making the clips
threading.Thread(target=heartbeat, daemon=True).start()
try:
    sh(f"{'nvidia-smi; ' if GPU else ''}nproc; free -g | head -2; df -h /tmp | tail -1")
    # A mirror mid-sync fails `apt-get update` now and then: retry, and install from what it got.
    sh(
        "for i in 1 2 3; do apt-get update -qq && break; sleep 20; done; "
        "apt-get install -y -qq espeak-ng ffmpeg sox libicu-dev pkg-config > /dev/null"
    )
    # Node 22 (core-cli runs TypeScript source directly: Node >= 22.18), and pnpm.
    sh(
        "cd /opt && f=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | "
        "grep -o 'node-v22[^ ]*-linux-x64.tar.xz') && "
        "curl -fsSLO https://nodejs.org/dist/latest-v22.x/$f && "
        "tar -xJf $f && ln -sfn /opt/${f%.tar.xz} /opt/node"
    )
    os.environ["PATH"] = "/opt/node/bin:" + os.environ["PATH"]
    sh("node --version && npm install -g --silent pnpm@10.28.0 && pnpm --version")
    sh(
        f"git clone --depth 1 --recurse-submodules --shallow-submodules --branch {REF} "
        f"https://github.com/iwsfutcmd/nabu {REPO} && "
        f"git -C {REPO} rev-parse HEAD | tee {W}/commit.txt"
    )
    sh(
        f"cd {REPO} && pnpm install --frozen-lockfile --filter '@nabu/core-cli...' "
        f"> {W}/pnpm.log 2>&1"
    )
    # The pipeline, then CUDA PyTorch in place of the pinned CPU build.
    sh("pip install -q uv")
    # icu: PyICU, for a course's RBNF drills (fa); without it they are no items (#401).
    groups = "--group omnivoice --group speech --group tts --group icu"
    sh(f"cd {REPO}/pipeline && uv sync {groups} > {W}/uv.log 2>&1")
    py = f"{REPO}/pipeline/.venv/bin/python"
    # The lock's torch has CUDA builds only for CUDA 13.2, newer than Kaggle's drivers; omnivoice
    # needs torch >= 2.9, so the newest pair built for CUDA 12.6 stands in for this run.
    if GPU:
        sh(
            f"uv pip install --python {py} --reinstall torch==2.11.0 torchaudio==2.11.0 "
            f"--index-url https://download.pytorch.org/whl/cu126 >> {W}/uv.log 2>&1"
        )
        sh(
            f"{py} -c \"import torch; print('cuda', torch.cuda.is_available(), "
            f"torch.cuda.get_device_name(0), 'bf16', torch.cuda.is_bf16_supported())\""
        )
    # A runtime the course's voices need (uz's Navoiy: CosyVoice2), with CUDA torch in place of
    # its pinned CPU build. UV_NO_SYNC keeps `uv run --project` from putting the CPU build back
    # when the pipeline starts the worker (#289).
    providers = subprocess.run(
        [
            py,
            "-c",
            "import sys, yaml; d = yaml.safe_load(open(sys.argv[1])); "
            "print(*sorted({v['provider'] for v in d.get('audio', {}).get('voices', [])}))",
            f"{REPO}/courses/{COURSE}/course.yaml",
        ],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.split()
    for provider in providers:
        if provider not in RUNTIMES:
            continue
        runtime, torch, cuda = RUNTIMES[provider]
        project = f"{REPO}/pipeline/runtimes/{runtime}"
        sh(f"cd {project} && uv sync > {W}/uv-{runtime}.log 2>&1")
        if GPU:
            sh(
                f"uv pip install --python {project}/.venv/bin/python --reinstall {torch} "
                f"--index-url https://download.pytorch.org/whl/{cuda} >> {W}/uv-{runtime}.log 2>&1"
            )
            sh(
                f"{project}/.venv/bin/python -c "
                f"\"import torch; print('cuda', torch.cuda.is_available())\""
            )
        os.environ["UV_NO_SYNC"] = "1"
    left = STOP_AFTER - (time.time() - start)
    check = "--check" if CHECK else "--no-check"
    voice = f"--voice {VOICE}" if VOICE else ""
    shard = f"--shard {SHARD}" if SHARD else ""
    made = sh(
        f"cd {REPO}/pipeline && uv run --no-sync nabu audio generate ../courses/{COURSE} {check} "
        f"{voice} {shard} 2>&1 | tee {W}/generate.log",
        check=False,
        timeout=left,
    )
    if RETAKE and CHECK:
        left = STOP_AFTER - (time.time() - start)
        sh(
            f"cd {REPO}/pipeline && uv run --no-sync nabu audio retake ../courses/{COURSE} {voice} "
            f"2>&1 | tee {W}/retake.log",
            check=False,
            timeout=left,
        )
    if ALIGN:
        left = STOP_AFTER - (time.time() - start)
        sh(
            f"cd {REPO}/pipeline && uv run --no-sync nabu audio align ../courses/{COURSE} "
            f"{voice} 2>&1 | tee {W}/align.log",
            check=False,
            timeout=left,
        )
    sh(
        f"cd {REPO}/pipeline && uv run --no-sync nabu audio report ../courses/{COURSE} "
        f"> {W}/report.txt 2>&1",
        check=False,
    )
except Exception as error:  # pack whatever was made, then say what failed
    print(f"!! {error}", flush=True)
    with open(LOG, "a") as log:
        log.write(f"!! {error}\n")
finally:
    if (AUDIO / "index.yaml").exists():
        sh(f"tar -cf {W}/{COURSE}-audio.tar -C {AUDIO.parent} audio && ls -la {W}", check=False)
    print(f"done in {(time.time() - start) / 60:.0f} min", flush=True)
    sys.stdout.flush()
# What was made is packed either way; a run that stopped short of every clip ends as failed.
sys.exit(made)
