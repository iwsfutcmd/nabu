"""Qwen3-TTS inference for `nabu audio generate` (ADR 0201), run in this directory's environment.

The pipeline starts it as a subprocess (nabu.audio.providers.QwenWorker) and talks to it in JSON
lines. Its first line on stdin says what to load:

    {"model": {"repo": <HF repo>, "revision": <40 hex>}, "maxTokens": 400}

and it answers {"ready": {"sampleRate": 24000, "torch": <version>, "qwen-tts": <version>}}.
Every later line asks for one clip, cloning a reference recording with its transcript:

    {"text": ..., "language": "spanish", "prompt": <WAV path>, "promptText": ..., "seed": n}

answered {"pcm": <base64 s16le, mono>} or {"error": ...}. The language is the model's own name for
it. Seeds are set per clip, so a clip does not depend on earlier ones.
"""

from __future__ import annotations

import base64
import json
import os
import random
import sys
from importlib.metadata import version
from typing import Any


class Engine:
    def __init__(self, config: dict[str, Any]) -> None:
        import numpy
        import torch
        from huggingface_hub import snapshot_download
        from qwen_tts import Qwen3TTSModel

        self.torch, self.numpy = torch, numpy
        path = snapshot_download(config["model"]["repo"], revision=config["model"]["revision"])
        cuda = torch.cuda.is_available()
        self.model = Qwen3TTSModel.from_pretrained(
            path,
            device_map="cuda:0" if cuda else "cpu",
            dtype=torch.float32,
            attn_implementation="sdpa",
        )
        self.max_tokens = int(config["maxTokens"])
        self.sample_rate = int(self.model.model.speech_tokenizer.get_output_sample_rate())
        self.prompts: dict[tuple[str, str], Any] = {}

    def speak(self, req: dict[str, Any]) -> bytes:
        key = (req["prompt"], req["promptText"])
        if key not in self.prompts:
            self.prompts[key] = self.model.create_voice_clone_prompt(
                ref_audio=key[0], ref_text=key[1], x_vector_only_mode=False
            )
        seed = int(req["seed"])
        random.seed(seed)
        self.numpy.random.seed(seed % 2**32)
        self.torch.manual_seed(seed)
        wavs, rate = self.model.generate_voice_clone(
            text=req["text"],
            language=req["language"],
            voice_clone_prompt=self.prompts[key],
            max_new_tokens=self.max_tokens,
        )
        if rate != self.sample_rate:
            raise ValueError(f"the model gave {rate} Hz, not {self.sample_rate}")
        audio = self.numpy.clip(
            self.numpy.asarray(wavs[0], dtype=self.numpy.float32).squeeze(), -1.0, 1.0
        )
        return (audio * 32767.0).round().astype("<i2").tobytes()


def main() -> None:
    # The protocol owns the real stdout; anything the libraries print goes to stderr.
    proto = os.fdopen(os.dup(1), "w", encoding="utf-8")
    os.dup2(2, 1)

    def send(message: dict[str, Any]) -> None:
        proto.write(json.dumps(message, ensure_ascii=False) + "\n")
        proto.flush()

    config = json.loads(sys.stdin.readline())
    engine = Engine(config)
    send(
        {
            "ready": {
                "sampleRate": engine.sample_rate,
                "torch": engine.torch.__version__,
                "qwen-tts": version("qwen-tts"),
            }
        }
    )
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            send({"pcm": base64.b64encode(engine.speak(json.loads(line))).decode("ascii")})
        except Exception as error:  # one bad clip does not end the run
            send({"error": f"{type(error).__name__}: {error}"})


if __name__ == "__main__":
    main()
