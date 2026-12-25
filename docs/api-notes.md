# Sarvam API notes, verified against docs.sarvam.ai on 25 Dec 2026

## Speech to text
- `POST https://api.sarvam.ai/speech-to-text`, multipart/form-data, max 30 s per request.
- Model `saaras:v4` (default). `mode` is one of `transcribe`, `translate`, `verbatim`, `translit`, `codemix`.
- `mode=translate` returns **English text** from Indic audio directly. The old `/speech-to-text-translate` endpoint with `saaras:v2.5` is deprecated.
- Response: `{request_id, transcript, language_code, language_probability}`.
- 8 kHz telephony audio is accepted without upsampling, which matters if this ever runs on a phone call.
- Formats: WAV, MP3, AAC, FLAC, OGG/Opus, M4A/MP4, AIFF, AMR, WMA, WebM.

## Translate
- `POST https://api.sarvam.ai/translate`, JSON: `{input, source_language_code, target_language_code, model}`.
- `mayura:v1` covers the 11 major Indian languages including Odia (`od-IN`); `sarvam-translate:v1` adds the rest.
- `input` max 1000 characters on mayura, 2000 on sarvam-translate. `source_language_code: "auto"` is supported on mayura.

## Text to speech
- `POST https://api.sarvam.ai/text-to-speech`, JSON: `{text, language_code, speaker, model}`.
- Default model `bulbul:v3` with 37 named speakers (`shubh`, `anushka`-style names: aditya, ritu, priya, neha, rahul, pooja, ...). `bulbul:v4-flash` has 200+ persona voices named `<name>_<language>_<style>`.
- Text max 2500 characters. `speech_sample_rate` 8000 to 48000 Hz, default 22050.
- Response: `{request_id, audios: [base64]}`. Decode before use. WAV unless `output_audio_codec` is set.

## Odia language code
`od-IN` on STT, TTS, translate, transliterate, voice cloning. `or-IN` on realtime STT, Dictate, Dubbing, Document Translation. The wrong one is rejected outright.
