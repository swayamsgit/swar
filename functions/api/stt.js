// POST /api/stt  ->  Sarvam saaras:v4
// multipart/form-data: file (audio), optional mode (default translate), optional language_code
const SARVAM = 'https://api.sarvam.ai/speech-to-text';

export async function onRequestPost({ request, env }) {
  if (!env.SARVAM_API_KEY) return json({ error: 'SARVAM_API_KEY is not set on this deployment' }, 500);

  let incoming;
  try {
    incoming = await request.formData();
  } catch {
    return json({ error: 'expected multipart/form-data with a "file" field' }, 400);
  }

  const file = incoming.get('file');
  if (!file || typeof file === 'string') return json({ error: 'missing audio file' }, 400);

  const form = new FormData();
  form.append('file', file, file.name || 'audio.webm');
  form.append('model', incoming.get('model') || 'saaras:v4');
  form.append('mode', incoming.get('mode') || 'translate');
  const lang = incoming.get('language_code');
  if (lang) form.append('language_code', lang);

  const started = Date.now();
  const upstream = await fetch(SARVAM, {
    method: 'POST',
    headers: { 'api-subscription-key': env.SARVAM_API_KEY },
    body: form,
  });
  const body = await upstream.json().catch(() => ({}));

  if (!upstream.ok) {
    return json({ error: 'sarvam_stt_failed', status: upstream.status, detail: body }, 502);
  }
  return json({
    transcript: body.transcript ?? '',
    language_code: body.language_code ?? null,
    language_probability: body.language_probability ?? null,
    request_id: body.request_id ?? null,
    ms: Date.now() - started,
  });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
