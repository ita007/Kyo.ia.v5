/* Connexion à l'IA : serveur relais de l'app (par défaut), ou clé personnelle Gemini / Claude.
   Gère les photos, les PDF, l'arrêt d'une réponse et le repli automatique sur d'autres modèles. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KyoAI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SYSTEM = "Tu es kyo.ia, un assistant utile, chaleureux et précis. Réponds dans la langue de l'utilisateur (français par défaut), de façon claire et concise. Tu peux utiliser du gras, des listes et des blocs de code quand c'est utile. Pour la santé, le droit ou la finance, donne des informations générales et conseille de consulter un professionnel.";
  var GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
  var DEFAULT_MODEL = { claude: 'claude-haiku-5-5', gemini: GEMINI_MODELS[0] };
  var CODES = ['network', 'key', 'limit', 'model', 'busy', 'empty', 'config', 'bad', 'abort'];

  function fail(code, detail) { var e = new Error(detail || code); e.code = code; return e; }

  function request(url, init) {
    return fetch(url, init).catch(function (e) {
      if (init && init.signal && init.signal.aborted) throw fail('abort');
      throw fail('network');
    }).then(function (res) {
      if (res.ok) return res.json();
      return res.text().then(function (t) { return t; }, function () { return ''; }).then(function (t) {
        var msg = t, code = null;
        try {
          var j = JSON.parse(t);
          if (j.error) {
            msg = j.error.message || (typeof j.error === 'string' ? j.error : t);
            if (CODES.indexOf(j.error.code) >= 0) code = j.error.code;
          }
        } catch (e) {}
        if (!code) {
          code = res.status === 401 || res.status === 403 ? 'key'
            : res.status === 429 ? 'limit'
            : res.status === 404 ? 'model'
            : res.status >= 500 ? 'busy' : 'bad';
        }
        throw fail(code, String(msg || '').slice(0, 180));
      });
    });
  }

  function geminiContents(msgs) {
    return msgs.map(function (m) {
      var parts = [];
      if (m.image) parts.push({ inlineData: { mimeType: m.image.mime, data: m.image.data } });
      if (m.doc) parts.push({ inlineData: { mimeType: m.doc.mime, data: m.doc.data } });
      parts.push({ text: m.content });
      return { role: m.role === 'assistant' ? 'model' : 'user', parts: parts };
    });
  }
  function geminiText(d) {
    var c = d.candidates && d.candidates[0];
    var t = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
    if (!t) throw fail('empty');
    return t;
  }

  function one(cfg, model, msgs, system, signal) {
    if (cfg.provider === 'relay') {
      return request(cfg.url, {
        method: 'POST', signal: signal,
        headers: { 'content-type': 'application/json', 'x-kyo-device': cfg.device || '' },
        body: JSON.stringify({ system: system, contents: geminiContents(msgs) })
      }).then(function (d) {
        if (!d || !d.text) throw fail('empty');
        return d.text;
      });
    }
    if (cfg.provider === 'claude') {
      return request('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': cfg.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model, max_tokens: 2048, system: system,
          messages: msgs.map(function (m) {
            if (!m.image && !m.doc) return { role: m.role, content: m.content };
            var parts = [];
            if (m.image) parts.push({ type: 'image', source: { type: 'base64', media_type: m.image.mime, data: m.image.data } });
            if (m.doc) parts.push({ type: 'document', source: { type: 'base64', media_type: m.doc.mime, data: m.doc.data } });
            parts.push({ type: 'text', text: m.content });
            return { role: m.role, content: parts };
          })
        })
      }).then(function (d) {
        var t = (d.content || []).map(function (b) { return b.text || ''; }).join('').trim();
        if (!t) throw fail('empty');
        return t;
      });
    }
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    return request(url, {
      method: 'POST', signal: signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': cfg.key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: geminiContents(msgs) })
    }).then(geminiText);
  }

  // msgs : [{ role: 'user' | 'assistant', content, image?, doc? }], commence par 'user'
  function ask(cfg, msgs, system, signal) {
    system = system || SYSTEM;
    var chosen = (cfg.model || '').trim();
    if (cfg.provider !== 'gemini' || chosen) return one(cfg, chosen || DEFAULT_MODEL[cfg.provider], msgs, system, signal);
    var i = 0, lastErr;
    function next() {
      if (i >= GEMINI_MODELS.length) throw lastErr;
      var model = GEMINI_MODELS[i++];
      return one(cfg, model, msgs, system, signal).catch(function (e) {
        if (e.code === 'model' || e.code === 'limit' || e.code === 'busy') { lastErr = e; return next(); }
        throw e;
      });
    }
    return next();
  }

  function explain(e) {
    switch (e && e.code) {
      case 'network': return "Pas de connexion internet. Vérifiez vos données mobiles ou le Wi-Fi, puis réessayez. Les calculs, notes et l'heure marchent toujours.";
      case 'key': return 'Clé refusée. Vérifiez-la dans ☰ > Réglages.';
      case 'limit': return "Beaucoup de questions d'un coup : patientez une minute puis réessayez.";
      case 'model': return 'Modèle introuvable. Laissez le champ Modèle vide dans les réglages.';
      case 'busy': return "L'IA est très demandée en ce moment (problème temporaire chez Google). Réessayez dans un instant.";
      case 'config': return "Le serveur de kyo.ia est mal configuré. Prévenez la personne qui vous a partagé l'app.";
      case 'empty': return "L'IA n'a rien répondu. Reformulez votre question.";
      case 'bad': return 'Demande refusée' + (e.message && e.message !== 'bad' ? ' : ' + e.message : '.');
      default: return "Erreur de l'IA" + (e && e.message ? ' : ' + e.message : '.');
    }
  }

  return { ask: ask, explain: explain, SYSTEM: SYSTEM, DEFAULT_MODEL: DEFAULT_MODEL, GEMINI_MODELS: GEMINI_MODELS };
});
