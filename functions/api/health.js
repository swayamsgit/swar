// GET /api/health -> whether the key is wired up, and the models this build uses
export async function onRequestGet({ env }) {
  return new Response(
    JSON.stringify({
      ok: Boolean(env.SARVAM_API_KEY),
      key_configured: Boolean(env.SARVAM_API_KEY),
      models: { stt: 'saaras:v4', translate: 'mayura:v1', tts: 'bulbul:v3' },
      languages: { odia: 'od-IN', english: 'en-IN' },
      time: new Date().toISOString(),
    }),
    { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }
  );
}
