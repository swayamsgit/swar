# swar

A small, honest voice pipeline on Sarvam's APIs: **Odia speech in, English out, and back again**, with the audio spoken by an Indian voice.

This repo is the substrate for the Sarvam Year-End Hackathon build. The pipeline is the part that does not change when the product on top of it does.

## What actually runs

| Step | Endpoint | Model | Notes |
| --- | --- | --- | --- |
| Speech to English | `POST https://api.sarvam.ai/speech-to-text` | `saaras:v4` | `mode=translate` returns English directly from Odia audio, no separate translation step |
| Text translate | `POST https://api.sarvam.ai/translate` | `mayura:v1` | English to Odia and back |
| Text to speech | `POST https://api.sarvam.ai/text-to-speech` | `bulbul:v3` | Indian voices, `od-IN` and `en-IN` |

Auth is the `api-subscription-key` header. The key lives only in the server-side environment (`SARVAM_API_KEY`), never in the browser.

**Odia's language code is `od-IN` on all three of these APIs.** It is `or-IN` only on realtime STT, Dictate, Dubbing and Document Translation. Mixing them up returns an invalid-language error, which is the single easiest way to lose an hour here.

## Layout

```
web/index.html          the page: record, translate, speak, with per-stage timings
functions/api/stt.js    POST /api/stt        audio in, English text out (saaras:v4, mode=translate)
functions/api/translate.js  POST /api/translate  text in, text out (mayura:v1)
functions/api/tts.js    POST /api/tts        text in, WAV out (bulbul:v3)
scripts/prove_pipeline.py   real calls against the live API, timed, no mocks
docs/evidence/          the JSON output of the proof run
```

The `functions/` directory is Cloudflare Pages Functions, so the same repo deploys as a static site plus a tiny API proxy on Cloudflare.

## Running the proof locally

```bash
export SARVAM_API_KEY=...        # never commit this
python3 scripts/prove_pipeline.py
```

It speaks an Odia sentence with `bulbul:v3`, feeds that audio back through `saaras:v4` in translate mode to get English, then translates the English back to Odia with `mayura:v1`. Every step is a live HTTP call, and the timings are printed and saved to `docs/evidence/`.

## Live

https://swar-3qz.pages.dev

## Deploying

Cloudflare Pages, no build step: output directory `web`, Functions in `functions/`. Set `SARVAM_API_KEY` as an encrypted environment variable on the project.

## Costs

Everything here is on Sarvam credits already on the account. Raw STT, translate and TTS calls are cheap; the expensive thing to avoid is realtime voice-agent minutes.
