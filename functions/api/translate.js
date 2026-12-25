// POST /api/translate  {input, source_language_code, target_language_code, model?}
const SARVAM = 'https://api.sarvam.ai/translate';

export async function onRequestPost({ request, env }) {
  if (!env.SARVAM_API_KEY) return json({ error: 'SARVAM_API_KEY is not set on this deployment' }, 500);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'expected JSON body' }, 400);
  }
  const input = (payload.input ?? '').trim();
  if (!input) return json({ error: 'input is required' }, 400);

  const started = Date.now();
  const upstream = await fetch(SARVAM, {
    method: 'POST',
    headers: {
      'api-subscription-key': env.SARVAM_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      input,
      source_language_code: payload.source_language_code || 'en-IN',
      target_language_code: payload.target_language_code || 'od-IN',
      model: payload.model || 'mayura:v1',
    }),
  });
  const body = await upstream.json().catch(() => ({}));

  if (!upstream.ok) {
    return json({ error: 'sarvam_translate_failed', status: upstream.status, detail: body }, 502);
  }
  return json({
    translated_text: body.translated_text ?? '',
    source_language_code: body.source_language_code ?? null,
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
