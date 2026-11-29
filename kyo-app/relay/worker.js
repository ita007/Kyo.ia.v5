// kyo.ia : serveur relais (Cloudflare Worker, offre gratuite).
// L'app envoie les questions ici ; seul ce serveur connaît la clé Gemini (secret GEMINI_KEY).
//
// Réglages (Cloudflare > Worker > Settings > Variables and Secrets) :
//   GEMINI_KEY  (Secret, obligatoire) : votre clé Gemini
//   LIMIT       (facultatif) : questions par minute et par téléphone, 15 par défaut
//   MODELS      (facultatif) : liste de modèles séparés par des virgules

const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MAX_BODY = 15 * 1024 * 1024;
const hits = new Map(); // limite approximative (mémoire de l'instance)

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-kyo-device',
  'access-control-max-age': '86400'
};

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } });
}
function err(code, message, status) {
  return json({ error: { code, message } }, status);
}

function limited(id, max) {
  const now = Date.now();
  const list = (hits.get(id) || []).filter((t) => now - t < 60000);
  if (list.length >= max) { hits.set(id, list); return true; }
  list.push(now);
  hits.set(id, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method === 'GET') return json({ ok: true, service: 'kyo-relay', ready: !!env.GEMINI_KEY });
    if (request.method !== 'POST') return err('bad', 'Méthode non autorisée.', 405);
    if (!env.GEMINI_KEY) return err('config', 'Le secret GEMINI_KEY est absent du serveur.', 500);

    const id = request.headers.get('x-kyo-device') || request.headers.get('cf-connecting-ip') || 'inconnu';
    if (limited(id, Number(env.LIMIT) || 15)) return err('limit', 'Trop de questions en une minute. Patientez un peu.', 429);

    if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return err('bad', 'Fichier trop lourd (15 Mo maximum).', 413);

    let body;
    try { body = await request.json(); } catch (e) { return err('bad', 'Requête illisible.', 400); }
    if (!body || !Array.isArray(body.contents) || !body.contents.length) return err('bad', 'Aucun message.', 400);
    const payload = JSON.stringify({
      systemInstruction: body.system ? { parts: [{ text: String(body.system).slice(0, 8000) }] } : undefined,
      contents: body.contents.slice(-24),
      generationConfig: { maxOutputTokens: 2048 }
    });

    const models = env.MODELS ? env.MODELS.split(',').map((m) => m.trim()).filter(Boolean) : DEFAULT_MODELS;
    let last = { code: 'busy', message: 'Service indisponible.', status: 503 };

    for (const model of models) {
      let res;
      try {
        res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
          body: payload
        });
      } catch (e) {
        last = { code: 'busy', message: 'Google ne répond pas.', status: 503 };
        continue;
      }
      if (res.ok) {
        const d = await res.json();
        const c = d.candidates && d.candidates[0];
        const text = c && c.content && c.content.parts ? c.content.parts.map((p) => p.text || '').join('').trim() : '';
        if (text) return json({ text, model });
        last = { code: 'empty', message: 'Réponse vide.', status: 502 };
        continue;
      }
      let message = '';
      try { const j = await res.json(); message = (j.error && j.error.message) || ''; } catch (e) {}
      if (res.status === 401 || res.status === 403) return err('config', 'Clé Gemini refusée par Google.', 500);
      if (res.status === 400) return err('bad', message || 'Requête refusée.', 400);
      last = res.status === 429 ? { code: 'limit', message, status: 429 } : { code: 'busy', message, status: 503 };
    }
    return err(last.code, last.message, last.status);
  }
};
