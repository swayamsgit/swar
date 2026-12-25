#!/usr/bin/env python3
"""Prove the three Sarvam calls with real HTTP requests, no mocks.

    export SARVAM_API_KEY=...
    python3 scripts/prove_pipeline.py

Flow: speak an Odia sentence with bulbul:v3, feed that exact audio back through
saaras:v4 in translate mode to get English, then translate the English back to
Odia with mayura:v1. Every step is timed and written to docs/evidence/.
"""
import base64
import json
import mimetypes
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = "https://api.sarvam.ai"
KEY = os.environ.get("SARVAM_API_KEY", "").strip()
ROOT = pathlib.Path(__file__).resolve().parent.parent
EVIDENCE = ROOT / "docs" / "evidence"
ODIA_CODE = "od-IN"  # or-IN only on realtime STT / dictate / dubbing / doc translation


def post_json(path, payload):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(payload).encode(),
        headers={"api-subscription-key": KEY, "content-type": "application/json"},
        method="POST",
    )
    started = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = json.loads(resp.read())
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"{path} failed {exc.code}: {exc.read().decode()[:600]}")
    return body, round((time.perf_counter() - started) * 1000)


def post_multipart(path, fields, file_field, filename, file_bytes, content_type):
    boundary = "----swar" + uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode())
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; filename=\"{filename}\"\r\n"
        f"Content-Type: {content_type}\r\n\r\n".encode()
        + file_bytes
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode())
    body = b"".join(parts)
    req = urllib.request.Request(
        BASE + path,
        data=body,
        headers={"api-subscription-key": KEY, "content-type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    started = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            parsed = json.loads(resp.read())
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"{path} failed {exc.code}: {exc.read().decode()[:600]}")
    return parsed, round((time.perf_counter() - started) * 1000)


def main():
    if not KEY:
        raise SystemExit("SARVAM_API_KEY is not set")

    report = {"ran_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "steps": {}}

    # 1. Odia text -> Odia speech
    odia_sentence = "ନମସ୍କାର, ମୁଁ ଆଜି ଡାକ୍ତରଙ୍କୁ ଦେଖା କରିବାକୁ ଆସିଛି।"
    tts, tts_ms = post_json(
        "/text-to-speech",
        {
            "text": odia_sentence,
            "language_code": ODIA_CODE,
            "speaker": "anushka",
            "model": "bulbul:v3",
            "speech_sample_rate": 22050,
        },
    )
    audio = base64.b64decode(tts["audios"][0])
    wav_path = pathlib.Path("/tmp/swar_odia_probe.wav")
    wav_path.write_bytes(audio)
    report["steps"]["tts_odia"] = {
        "ms": tts_ms,
        "request_id": tts.get("request_id"),
        "chars": len(odia_sentence),
        "audio_bytes": len(audio),
        "text": odia_sentence,
    }
    print(f"[1/3] tts  {tts_ms:>5} ms  {len(audio):>7} bytes of Odia speech")

    # 2. That audio -> English text, in one call (saaras:v4, mode=translate)
    stt, stt_ms = post_multipart(
        "/speech-to-text",
        {"model": "saaras:v4", "mode": "translate", "language_code": ODIA_CODE},
        "file",
        "probe.wav",
        audio,
        "audio/wav",
    )
    english = stt.get("transcript", "")
    report["steps"]["stt_odia_to_english"] = {
        "ms": stt_ms,
        "request_id": stt.get("request_id"),
        "language_code": stt.get("language_code"),
        "language_probability": stt.get("language_probability"),
        "transcript": english,
    }
    print(f"[2/3] stt  {stt_ms:>5} ms  {stt.get('language_code')} -> {english!r}")

    # 3. English text -> Odia text
    if english:
        tr, tr_ms = post_json(
            "/translate",
            {
                "input": english,
                "source_language_code": "en-IN",
                "target_language_code": ODIA_CODE,
                "model": "mayura:v1",
            },
        )
        report["steps"]["translate_english_to_odia"] = {
            "ms": tr_ms,
            "request_id": tr.get("request_id"),
            "translated_text": tr.get("translated_text"),
        }
        print(f"[3/3] tr   {tr_ms:>5} ms  -> {tr.get('translated_text')!r}")
        total = tts_ms + stt_ms + tr_ms
        report["round_trip_ms"] = total
        print(f"\nround trip, three calls: {total} ms")
    else:
        report["steps"]["translate_english_to_odia"] = {"skipped": "empty transcript"}

    EVIDENCE.mkdir(parents=True, exist_ok=True)
    out = EVIDENCE / f"proof-{time.strftime('%Y%m%d-%H%M%S')}.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(f"saved {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
