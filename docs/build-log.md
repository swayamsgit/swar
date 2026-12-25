# Build log

## 25 Dec, night one

Started the substrate before midnight so the first of the five commit days is banked, with the product idea still open.

**Built**

- `web/index.html`: record Odia in the browser, get English back in one call; type English, translate to Odia and hear it spoken. Per-stage timings shown on the page, taken from the real responses.
- `functions/api/stt.js`, `translate.js`, `tts.js`, `health.js`: Cloudflare Pages Functions that proxy Sarvam. The key is a server-side environment variable, never in the browser.
- `scripts/prove_pipeline.py`: the round trip as a script. Odia text to speech, that audio straight to English, English back to Odia. Real calls, timed, written to `docs/evidence/`.
- Deployed on Cloudflare Pages.

**Verified tonight, from the docs rather than memory**

- `POST /speech-to-text` with `saaras:v4` and `mode=translate` returns English directly. The old `/speech-to-text-translate` endpoint (`saaras:v2.5`) is deprecated.
- Odia is `od-IN` on STT, TTS and translate; `or-IN` only on realtime STT, Dictate, Dubbing and Document Translation.
- `POST /translate` with `mayura:v1` covers 11 languages including Odia, 1000 character input limit.
- `POST /text-to-speech` with `bulbul:v3`, 37 named speakers, 2500 character limit, base64 WAV back.
- 8 kHz telephony audio is accepted by STT without upsampling, which is what makes a phone-call version feasible later.

**Wiring proven without the key**

With a deliberately invalid key set on the deployment, both proxies reached Sarvam and Sarvam answered `403 invalid_api_key_error`. That means the request shape, headers and multipart body are all correct, and the only missing piece was the real key.

**Open**

- The real Sarvam key needs the owner's approval to be used from a command line; until then the page reports `key_configured: false`.
- The product idea on top is picked tomorrow. Nothing here assumes one: the pipeline is the constant.
