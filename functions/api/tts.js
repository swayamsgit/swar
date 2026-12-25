// POST /api/tts  {text, language_code, speaker?, model?}  -> audio/wav bytes
const SARVAM = 'https://api.sarvam.ai/text-to-speech';

export async function onRequestPost({ request, env }) {
  if (!env.SARVAM_API_KEY) return json({ error: 'SARVAM_API_KEY is not set on this deployment' }, 500);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'expected JSON body' }, 400);
  }
  const text = (payload.text ?? '').trim();
  if (!text) return json({ error: 'text is required' }, 400);

  const started = Date.now();
  const upstream = await fetch(SARVAM, {
    method: 'POST',
    headers: {
      'api-subscription-key': env.SARVAM_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      text: text.slice(0, 2400),
      language_code: payload.language_code || 'od-IN',
      speaker: payload.speaker || 'anushka',
      model: payload.model || 'bulbul:v3',
      speech_sample_rate: 22050,
    }),
  });
  const body = await upstream.json().catch(() => ({}));

  if (!upstream.ok) {
    return json({ error: 'sarvam_tts_failed', status: upstream.status, detail: body }, 502);
  }
  const b64 = body.audios?.[0];
  if (!b64) return json({ error: 'no audio returned', detail: body }, 502);

  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    status: 200,
    headers: {
      'content-type': 'audio/wav',
      'cache-control': 'no-store',
      'x-sarvam-request-id': body.request_id || '',
      'x-tts-ms': String(Date.now() - started),
    },
  });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
