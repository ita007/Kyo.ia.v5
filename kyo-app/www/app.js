(function () {
  'use strict';
  var APP = window.APP || {};
  APP.name = APP.name || 'kyo.ia';
  var root = document.documentElement;
  var Cap = window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins : {};
  document.title = APP.name;
  document.getElementById('title').textContent = APP.title || 'Chat';

  // ---------- Stockage local ----------
  var mem = {};
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem('app.' + k); return v == null ? d : JSON.parse(v); }
      catch (e) { return k in mem ? mem[k] : d; }
    },
    set: function (k, v) {
      try { localStorage.setItem('app.' + k, JSON.stringify(v)); }
      catch (e) { mem[k] = v; }
    }
  };
  function uid() { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  var device = store.get('device', '');
  if (!device) { device = 'd' + uid(); store.set('device', device); }

  var bot = RoboEngine.createBot({ appName: APP.name, store: store });
  var thread = document.getElementById('thread');
  var input = document.getElementById('input');
  var form = document.getElementById('form');
  var statusLine = document.getElementById('status');
  var banner = document.getElementById('banner');
  var downBtn = document.getElementById('down');
  var MAX_MSGS = 200, MAX_SHOWN = 100, MAX_CHATS = 30, MAX_PDF = 10 * 1024 * 1024;
  var busy = false, active = null;

  // ---------- Couleurs ----------
  var PALETTES = [
    { id: 'or', name: 'Or', brand: '#b45309', grad: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)' },
    { id: 'or', name: 'Or', brand: '#b45309', grad: 'linear-gradient(135deg, #fde68a 0%, #d97706 100%)', on: '#1c1206' },
    { id: 'violet', name: 'Violet', brand: '#6d28d9', grad: 'linear-gradient(135deg, #22d3ee 0%, #8b5cf6 100%)' },
    { id: 'ocean', name: 'Océan', brand: '#0369a1', grad: 'linear-gradient(135deg, #06b6d4 0%, #2563eb 100%)' },
    { id: 'emeraude', name: 'Émeraude', brand: '#047857', grad: 'linear-gradient(135deg, #34d399 0%, #0d9488 100%)' },
    { id: 'corail', name: 'Corail', brand: '#c2410c', grad: 'linear-gradient(135deg, #fbbf24 0%, #ef4444 100%)' }
  ];
  function applyPalette(id) {
    var p = PALETTES[0];
    for (var i = 0; i < PALETTES.length; i++) if (PALETTES[i].id === id) p = PALETTES[i];
    root.style.setProperty('--brand', p.brand);
    root.style.setProperty('--grad', p.grad);
    root.style.setProperty('--on-grad', p.on || '#fff');
    return p.id;
  }
  var palette = applyPalette(store.get('palette', 'or'));

  // ---------- Modes ----------
  var MODES = [
    { id: 'assistant', name: 'Assistant', hint: 'Réponses générales. Les calculs, notes et blagues restent instantanés.', prompt: '' },
    { id: 'recherche', name: 'Recherche', hint: 'Cherche sur Wikipédia et répond avec les sources.', prompt: '' },
    { id: 'prof', name: 'Professeur', hint: 'Explique pas à pas, avec des exemples simples.', prompt: "Adopte le rôle d'un professeur patient : explique pas à pas avec des exemples simples, puis propose parfois un petit exercice pour vérifier la compréhension." },
    { id: 'traducteur', name: 'Traducteur', hint: 'Français, anglais, swahili, lingala…', prompt: "Adopte le rôle d'un traducteur (français, anglais, swahili, lingala et autres langues). Si l'utilisateur ne précise pas la langue cible : traduis le français vers l'anglais et toute autre langue vers le français. Donne la traduction d'abord, puis une courte note seulement si une nuance compte." },
    { id: 'coach', name: 'Coach', hint: 'Objectifs clairs, étapes courtes, encouragements.', prompt: "Adopte le rôle d'un coach bienveillant : aide à fixer un objectif clair, propose des étapes courtes et concrètes, encourage sans exagérer." },
    { id: 'dev', name: 'Développeur', hint: 'Code court et correct, avec explications.', prompt: "Adopte le rôle d'un développeur expérimenté : réponds avec du code court et correct dans des blocs de code, et explique brièvement." }
  ];
  function modeOf(chat) {
    for (var i = 0; i < MODES.length; i++) if (MODES[i].id === chat.mode) return MODES[i];
    return MODES[0];
  }

  // ---------- Discussions ----------
  function newChat(mode) {
    return { id: 'c' + uid(), title: 'Nouvelle discussion', mode: mode || 'assistant', msgs: [], updated: Date.now() };
  }
  var data = store.get('chats', null);
  if (!data || !data.list || !data.list.length) {
    var first = newChat();
    first.msgs = store.get('history', []);
    var firstUser = first.msgs.filter(function (m) { return m.who === 'user'; })[0];
    if (firstUser) first.title = firstUser.text.slice(0, 30);
    data = { list: [first], current: first.id };
  }
  data.list.forEach(function (c) { c.msgs.forEach(function (m) { if (!m.id) m.id = 'm' + uid() + Math.random().toString(36).slice(2, 5); }); });
  function cur() {
    for (var i = 0; i < data.list.length; i++) if (data.list[i].id === data.current) return data.list[i];
    data.current = data.list[0].id;
    return data.list[0];
  }
  function save() { store.set('chats', data); }

  var prefs = store.get('prefs', { about: '', speak: false });
  function savePrefs() { store.set('prefs', prefs); }

  // ---------- Connexion ----------
  var online = navigator.onLine !== false;
  function setOnline(v) { if (online !== v) { online = v; refreshStatus(); } }
  window.addEventListener('online', function () { setOnline(true); toast('Connexion rétablie'); });
  window.addEventListener('offline', function () { setOnline(false); });

  // ---------- Voix ----------
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function stopSpeaking() { if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} } }
  function speak(text) {
    if (!canSpeak) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(KyoMD.plain(text));
      u.lang = 'fr-FR';
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ---------- Copier, partager ----------
  function copyText(text, btn) {
    function done() {
      if (btn) { var old = btn.innerHTML; btn.textContent = 'Copié'; setTimeout(function () { btn.innerHTML = old; }, 1200); }
      else toast('Copié');
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function shareText(text) {
    var t = String(text).replace(/\*\*(.+?)\*\*/g, '*$1*') + '\n\n— ' + APP.name;
    if (Cap.Share && Cap.Share.share) {
      Cap.Share.share({ title: APP.name, text: t, dialogTitle: 'Partager la réponse' }).catch(function () {});
    } else if (navigator.share) {
      navigator.share({ title: APP.name, text: t }).catch(function () {});
    } else {
      copyText(t);
    }
  }

  // ---------- Icônes ----------
  var I = {
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.5M8.2 13.2l7.6 4.5"/></svg>',
    spk: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    redo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
  };

  // ---------- Bulles ----------
  function tool(icon, label, fn, cls) {
    var b = document.createElement('button');
    b.type = 'button'; b.innerHTML = icon; b.setAttribute('aria-label', label); b.title = label;
    if (cls) b.className = cls;
    b.addEventListener('click', function () { fn(b); });
    return b;
  }
  var AV_SVG = '<svg width="28" height="28" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><linearGradient id="avb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a0a0a"/><stop offset="1" stop-color="#27272a"/></linearGradient><linearGradient id="avp" gradientUnits="userSpaceOnUse" x1="300" y1="300" x2="724" y2="724"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#avb)"/><g transform="translate(512 512) scale(1.5) translate(-512 -512)"><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(0 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(60 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(120 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(180 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(240 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#avp)" fill-opacity=".65" transform="rotate(300 512 512)"/><circle cx="512" cy="512" r="70" fill="#fef3c7"/></g></svg>';
  function avatar() {
    var a = document.createElement('div');
    a.className = 'av'; a.innerHTML = AV_SVG; a.setAttribute('aria-hidden', 'true');
    return a;
  }
  function bubble(m) {
    if (m.who === 'user') {
      var wrap = document.createElement('div');
      wrap.className = 'msg userwrap';
      wrap.dataset.id = m.id;
      var d = document.createElement('div');
      d.className = 'msg user';
      if (m.thumb) {
        var img = document.createElement('img');
        img.className = 'thumb'; img.alt = 'Photo envoyée'; img.src = m.thumb;
        d.appendChild(img);
      }
      if (m.doc) {
        var f = document.createElement('span');
        f.className = 'ufile'; f.textContent = 'PDF · ' + m.doc;
        d.appendChild(f);
        d.appendChild(document.createElement('br'));
      }
      d.appendChild(document.createTextNode(m.text));
      wrap.appendChild(d);
      return wrap;
    }
    var el = document.createElement('div');
    el.className = 'msg bot';
    el.dataset.id = m.id;
    var body = document.createElement('div');
    body.className = 'body';
    body.appendChild(KyoMD.render(m.text));
    var col = document.createElement('div');
    col.className = 'col';
    col.appendChild(body);
    var tools = document.createElement('div');
    tools.className = 'tools';
    if (!m.sys) {
      tools.appendChild(tool(I.copy, 'Copier', function (b) { copyText(m.text, b); }));
      tools.appendChild(tool(I.share, 'Partager', function () { shareText(m.text); }));
      if (canSpeak) tools.appendChild(tool(I.spk, 'Écouter', function () { speak(m.text); }));
    }
    col.appendChild(tools);
    el.appendChild(avatar());
    el.appendChild(col);
    return el;
  }

  // Boutons « Modifier » et « Régénérer » sur les derniers messages
  function lastUserIndex() {
    var msgs = cur().msgs;
    for (var i = msgs.length - 1; i >= 0; i--) if (msgs[i].who === 'user') return i;
    return -1;
  }
  function markLast() {
    Array.prototype.forEach.call(thread.querySelectorAll('.x-last'), function (n) { n.remove(); });
    if (busy) return;
    var msgs = cur().msgs, iu = lastUserIndex();
    if (iu < 0) return;
    var mu = msgs[iu];
    var uel = thread.querySelector('.userwrap[data-id="' + mu.id + '"]');
    if (uel) {
      var ut = document.createElement('div');
      ut.className = 'utools x-last';
      var eb = document.createElement('button');
      eb.type = 'button'; eb.innerHTML = I.edit + ' Modifier';
      eb.addEventListener('click', editLast);
      ut.appendChild(eb);
      uel.appendChild(ut);
    }
    var lb = msgs[msgs.length - 1];
    if (lb && lb.who === 'bot' && !mu.thumb && msgs.length - 1 > iu) {
      var bel = thread.querySelector('.msg.bot[data-id="' + lb.id + '"] .tools');
      if (bel) bel.appendChild(tool(I.redo + '<span>Autre réponse</span>', 'Régénérer', regenerate, 'x-last'));
    }
  }
  function editLast() {
    if (busy) return;
    var c = cur(), iu = lastUserIndex();
    if (iu < 0) return;
    var text = c.msgs[iu].text;
    c.msgs = c.msgs.slice(0, iu);
    save(); render();
    input.value = text; autosize(); input.focus();
  }
  function regenerate() {
    if (busy) return;
    var c = cur(), iu = lastUserIndex();
    if (iu < 0) return;
    var mu = c.msgs[iu];
    c.msgs = c.msgs.slice(0, iu + 1);
    save(); render();
    respond(mu.text, null);
  }

  function nearBottom() { return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 140; }
  function toBottom() { thread.scrollTop = thread.scrollHeight; downBtn.hidden = true; }
  thread.addEventListener('scroll', function () { downBtn.hidden = nearBottom(); });
  downBtn.addEventListener('click', function () { thread.scrollTo({ top: thread.scrollHeight, behavior: 'smooth' }); });

  function reveal(el, text, done) {
    var body = el.querySelector('.body');
    var words = text.split(/(\s+)/);
    var step = Math.max(2, Math.ceil(words.length / 70)), i = 0, timer;
    el.classList.add('plainbody');
    body.textContent = '';
    function tick() {
      i += step;
      body.textContent = words.slice(0, i).join('');
      if (nearBottom()) toBottom();
      if (i >= words.length) {
        clearInterval(timer);
        el.classList.remove('plainbody');
        body.textContent = '';
        body.appendChild(KyoMD.render(text));
        if (nearBottom()) toBottom();
        el._finish = null;
        done();
      }
    }
    el._finish = function () { i = words.length; tick(); };
    timer = setInterval(tick, 30);
  }

  function push(who, text, opts) {
    opts = opts || {};
    var w = thread.querySelector('.welcome');
    if (w) w.remove();
    var c = cur();
    var m = { id: 'm' + uid(), who: who, text: text, t: Date.now() };
    if (opts.sys) m.sys = true;
    if (opts.thumb) m.thumb = opts.thumb;
    if (opts.doc) m.doc = opts.doc;
    c.msgs.push(m);
    if (c.msgs.length > MAX_MSGS) c.msgs = c.msgs.slice(-MAX_MSGS);
    if (who === 'user' && c.title === 'Nouvelle discussion') c.title = (opts.thumb ? 'Photo · ' : opts.doc ? 'PDF · ' : '') + text.slice(0, 30);
    c.updated = Date.now();
    save();
    var el = bubble(m);
    thread.appendChild(el);
    while (thread.children.length > MAX_SHOWN) thread.removeChild(thread.firstChild);
    toBottom();
    if (opts.animate) reveal(el, text, opts.done || function () {});
    else if (opts.done) opts.done();
    return el;
  }

  function render() {
    thread.textContent = '';
    var c = cur();
    if (!c.msgs.length) { drawWelcome(); return; }
    var frag = document.createDocumentFragment();
    c.msgs.slice(-MAX_SHOWN).forEach(function (m) { frag.appendChild(bubble(m)); });
    thread.appendChild(frag);
    toBottom();
    markLast();
    showAttach();
  }

  // ---------- Accueil ----------
  var LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><linearGradient id="wlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a0a0a"/><stop offset="1" stop-color="#27272a"/></linearGradient><linearGradient id="wkg" gradientUnits="userSpaceOnUse" x1="300" y1="300" x2="724" y2="724"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#wlg)"/><g transform="translate(512 512) scale(1.2) translate(-512 -512)"><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(0 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(60 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(120 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(180 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(240 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#wkg)" fill-opacity=".65" transform="rotate(300 512 512)"/><circle cx="512" cy="512" r="70" fill="#fef3c7"/></g></svg>';
  var CARDS = [
    { t: 'Rechercher', s: 'Qui était Patrice Lumumba ?', run: function () { setMode('recherche'); send('Qui était Patrice Lumumba ?'); } },
    { t: 'Photo ou PDF', s: 'Exercice, cours, document…', run: function () { camMenu.hidden = false; } },
    { t: 'Traduire', s: 'Une phrase en swahili', run: function () { send('Traduis en swahili : Bonjour, comment vas-tu ?'); } },
    { t: 'Écrire', s: 'Une lettre de motivation', run: function () { send("Aide-moi à écrire une lettre de motivation courte pour un stage. Pose-moi d'abord les questions utiles."); } }
  ];
  function drawWelcome() {
    thread.textContent = '';
    var w = document.createElement('div');
    w.className = 'welcome';
    var h = new Date().getHours();
    var name = store.get('name', '');
    var logo = document.createElement('div');
    logo.className = 'logo'; logo.innerHTML = LOGO;
    var h2 = document.createElement('h2');
    h2.textContent = (h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour') + (name ? ' ' + name : '');
    var p = document.createElement('p');
    p.textContent = 'Comment puis-je vous aider ?';
    w.appendChild(logo); w.appendChild(h2); w.appendChild(p);
    var cards = document.createElement('div');
    cards.className = 'cards';
    CARDS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card';
      var t = document.createElement('b'); t.textContent = c.t;
      var s = document.createElement('small'); s.textContent = c.s;
      b.appendChild(t); b.appendChild(s);
      b.addEventListener('click', c.run);
      cards.appendChild(b);
    });
    w.appendChild(cards);
    if (!aiConfig()) {
      var pill = document.createElement('button');
      pill.type = 'button'; pill.className = 'pill';
      pill.textContent = 'Ajouter ma clé pour répondre à tout';
      pill.addEventListener('click', openSheet);
      w.appendChild(pill);
    }
    thread.appendChild(w);
    showAttach();
  }

  var toastTimer = null;
  function toast(text) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = text;
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 2200);
  }

  // ---------- IA ----------
  function personalKey() {
    var c = store.get('ai', null);
    return c && c.key ? c : null;
  }
  function aiConfig() {
    return personalKey() || (APP.relay ? { provider: 'relay', url: APP.relay, device: device } : null);
  }
  var docs = {}; // PDF actif par discussion (en mémoire)
  function context(extra) {
    var out = [];
    cur().msgs.filter(function (m) { return !m.sys; }).slice(-12).forEach(function (m) {
      var role = m.who === 'user' ? 'user' : 'assistant';
      if (!out.length && role !== 'user') return;
      if (out.length && out[out.length - 1].role === role) out[out.length - 1].content += '\n' + m.text;
      else out.push({ role: role, content: m.text });
    });
    if (out.length) {
      var last = out[out.length - 1];
      if (extra && extra.content) last.content = extra.content;
      if (extra && extra.image) last.image = extra.image;
      var d = docs[cur().id];
      if (d) last.doc = { mime: d.mime, data: d.data };
    }
    return out;
  }
  function systemPrompt(extra) {
    var s = KyoAI.SYSTEM;
    var mode = modeOf(cur());
    if (mode.prompt) s += '\n' + mode.prompt;
    if (extra) s += '\n' + extra;
    var d = docs[cur().id];
    if (d) s += "\nL'utilisateur a joint le document PDF « " + d.name + ' ». Appuie-toi dessus pour répondre.';
    var name = store.get('name', '');
    if (name) s += "\nL'utilisateur s'appelle " + name + '.';
    if (prefs.about && prefs.about.trim()) s += "\nInformations données par l'utilisateur sur lui-même : " + prefs.about.trim();
    return s;
  }
  function showTyping(label) {
    var typing = document.createElement('div');
    typing.className = 'msg bot';
    typing.appendChild(avatar());
    var tcol = document.createElement('div');
    tcol.className = 'col';
    tcol.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    if (label) {
      var l = document.createElement('small');
      l.className = 'tlabel'; l.textContent = label;
      tcol.appendChild(l);
    }
    typing.appendChild(tcol);
    thread.appendChild(typing);
    toBottom();
    return typing;
  }
  function setBusy(v) {
    busy = v;
    form.classList.toggle('busy', v);
    document.getElementById('send').setAttribute('aria-label', v ? 'Arrêter' : 'Envoyer');
    if (!v) active = null;
    markLast();
  }
  function sysMsg(text) {
    push('bot', text, { sys: true, done: function () { setBusy(false); } });
  }
  function runAI(label, makePromise) {
    var typing = showTyping(label);
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var req = { dead: false };
    active = {
      stop: function () {
        req.dead = true;
        if (ctrl) ctrl.abort();
        typing.remove();
        sysMsg('Réponse arrêtée.');
      }
    };
    makePromise(ctrl ? ctrl.signal : undefined).then(function (text) {
      if (req.dead) return;
      typing.remove();
      setOnline(true);
      if (prefs.speak) speak(text);
      var el = push('bot', text, { animate: true, done: function () { setBusy(false); } });
      active = { stop: function () { if (el._finish) el._finish(); stopSpeaking(); } };
    }, function (e) {
      if (req.dead) return;
      typing.remove();
      if (e && e.code === 'network') setOnline(false);
      sysMsg(KyoAI.explain(e));
    });
  }

  function send(text, image) {
    text = String(text || '').trim();
    var d = docs[cur().id];
    if ((!text && !image) || busy) return;
    if (!text) text = 'Décris cette photo.';
    stopSpeaking();
    var opts = {};
    if (image) opts.thumb = image.thumb;
    if (d && d.fresh) { opts.doc = d.name; d.fresh = false; }
    push('user', text, opts);
    showAttach();
    respond(text, image);
  }

  function respond(text, image) {
    setBusy(true);
    var cfg = aiConfig();
    var mode = modeOf(cur());
    var hasDoc = !!docs[cur().id];

    if (image || hasDoc) {
      if (!cfg) return sysMsg("Pour analyser une photo ou un PDF, ajoutez d'abord une clé (☰ > Réglages).");
      if (!online) { setOnline(false); return sysMsg(KyoAI.explain({ code: 'network' })); }
      return runAI(image ? 'Analyse de la photo…' : 'Lecture du document…', function (signal) {
        return KyoAI.ask(cfg, context(image ? { image: { mime: image.mime, data: image.data } } : null), systemPrompt(), signal);
      });
    }

    var local = mode.id === 'recherche' ? null : (mode.id === 'assistant' || !cfg ? bot.reply(text, !!cfg) : null);
    if (local !== null) {
      var tl = showTyping();
      setTimeout(function () { tl.remove(); push('bot', local, { done: function () { setBusy(false); } }); }, Math.min(700, 250 + local.length * 4));
      return;
    }

    if (!online) { setOnline(false); return sysMsg(KyoAI.explain({ code: 'network' })); }

    if (mode.id === 'recherche') {
      return runAI('Recherche en cours…', function (signal) {
        return KyoSearch.search(text).then(function (results) {
          if (!cfg) return KyoSearch.plain(results, text);
          return KyoAI.ask(cfg, context({ content: KyoSearch.prompt(text, results) }), systemPrompt(KyoSearch.SYSTEM_HINT), signal)
            .then(function (a) { return a + KyoSearch.sourcesMd(results); });
        });
      });
    }

    if (!cfg) return sysMsg("Pour cette question, ajoutez d'abord une clé (☰ > Réglages). Sans clé, je sais faire les calculs, les notes, l'heure et le mode Recherche.");
    runAI(null, function (signal) { return KyoAI.ask(cfg, context(), systemPrompt(), signal); });
  }

  // ---------- Saisie ----------
  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) { if (active) active.stop(); return; }
    var v = input.value, img = pendingImage, d = docs[cur().id];
    if (!v.trim() && !img && !(d && d.fresh)) return;
    if (!v.trim() && d && d.fresh && !img) v = 'Résume ce document.';
    input.value = '';
    autosize();
    pendingImage = null;
    send(v, img);
  });

  // ---------- Photo et PDF ----------
  var pendingImage = null;
  var attach = document.getElementById('attach');
  var camMenu = document.getElementById('cammenu');
  var fileCam = document.getElementById('fileCam');
  var fileGal = document.getElementById('fileGal');
  var filePdf = document.getElementById('filePdf');
  var QUICK_IMG = ['Décris cette photo', 'Lis le texte', 'Traduis le texte en français', "Résous l'exercice", "Qu'est-ce que c'est ?"];
  var QUICK_DOC = ['Résume ce document', 'Les points clés', 'Fais-moi un quiz', 'Explique simplement'];

  document.getElementById('cam').addEventListener('click', function () { camMenu.hidden = !camMenu.hidden; });
  document.addEventListener('click', function (e) {
    if (!camMenu.hidden && !camMenu.contains(e.target) && !e.target.closest('#cam') && !e.target.closest('.card')) camMenu.hidden = true;
  });
  document.getElementById('pickcam').addEventListener('click', function () { camMenu.hidden = true; fileCam.click(); });
  document.getElementById('pickgal').addEventListener('click', function () { camMenu.hidden = true; fileGal.click(); });
  document.getElementById('pickpdf').addEventListener('click', function () { camMenu.hidden = true; filePdf.click(); });

  function shrink(img, max, quality) {
    var s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  }
  function loadImage(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('Choisissez une image.'); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      pendingImage = { mime: 'image/jpeg', data: shrink(img, 1280, 0.85).split(',')[1], thumb: shrink(img, 240, 0.7) };
      URL.revokeObjectURL(url);
      showAttach();
      input.focus();
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast("Impossible d'ouvrir cette image."); };
    img.src = url;
  }
  function loadPdf(file) {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) { toast('Choisissez un fichier PDF.'); return; }
    if (file.size > MAX_PDF) { toast('PDF trop lourd (10 Mo maximum).'); return; }
    var r = new FileReader();
    r.onload = function () {
      docs[cur().id] = { mime: 'application/pdf', data: String(r.result).split(',')[1], name: file.name || 'document.pdf', size: file.size, fresh: true };
      showAttach();
      input.focus();
    };
    r.onerror = function () { toast('Impossible de lire ce PDF.'); };
    r.readAsDataURL(file);
  }
  function chipRow(list, onPick) {
    var chips = document.createElement('div');
    chips.className = 'achips';
    list.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = q;
      b.addEventListener('click', function () { onPick(q); });
      chips.appendChild(b);
    });
    return chips;
  }
  function closeBtn(label, fn) {
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', label);
    x.addEventListener('click', fn);
    return x;
  }
  function showAttach() {
    attach.textContent = '';
    var d = docs[cur().id];
    if (!pendingImage && !d) { attach.hidden = true; input.placeholder = 'Écrivez un message…'; return; }
    if (d) {
      var row = document.createElement('div');
      row.className = 'arow doc';
      var ic = document.createElement('div'); ic.className = 'dicon'; ic.textContent = 'PDF';
      var sp = document.createElement('span');
      var b = document.createElement('b'); b.textContent = d.name;
      sp.appendChild(b);
      sp.appendChild(document.createTextNode(d.fresh ? (Math.max(1, Math.round(d.size / 1024)) + ' Ko · que voulez-vous savoir ?') : 'Document utilisé dans cette discussion'));
      row.appendChild(ic); row.appendChild(sp);
      row.appendChild(closeBtn('Retirer le PDF', function () { delete docs[cur().id]; showAttach(); }));
      attach.appendChild(row);
      if (d.fresh && !pendingImage) attach.appendChild(chipRow(QUICK_DOC, function (q) { send(q); }));
    }
    if (pendingImage) {
      var irow = document.createElement('div');
      irow.className = 'arow';
      var im = document.createElement('img'); im.src = pendingImage.thumb; im.alt = 'Photo choisie';
      var isp = document.createElement('span');
      isp.textContent = aiConfig() ? 'Que voulez-vous savoir ?' : 'Ajoutez une clé pour analyser les photos.';
      irow.appendChild(im); irow.appendChild(isp);
      irow.appendChild(closeBtn('Retirer la photo', function () { pendingImage = null; showAttach(); }));
      attach.appendChild(irow);
      attach.appendChild(chipRow(QUICK_IMG, function (q) { var img = pendingImage; pendingImage = null; send(q, img); }));
    }
    attach.hidden = false;
    input.placeholder = pendingImage ? 'Votre question…' : 'Votre question…';
  }
  fileCam.addEventListener('change', function () { loadImage(fileCam.files[0]); fileCam.value = ''; });
  fileGal.addEventListener('change', function () { loadImage(fileGal.files[0]); fileGal.value = ''; });
  filePdf.addEventListener('change', function () { loadPdf(filePdf.files[0]); filePdf.value = ''; });

  // ---------- Micro ----------
  var mic = document.getElementById('mic');
  var NativeSR = Cap.SpeechRecognition;
  var WebSR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var listening = false, webRec = null;
  function micState(on) {
    listening = on;
    mic.classList.toggle('on', on);
    mic.setAttribute('aria-label', on ? 'Arrêter' : 'Parler');
  }
  function micDone() {
    micState(false);
    if (input.value.trim()) form.requestSubmit();
  }
  function micFail(msg) { micState(false); toast(msg); }
  function startNative() {
    NativeSR.available().then(function (a) {
      if (!a || !a.available) return micFail("La dictée n'est pas disponible sur ce téléphone.");
      return NativeSR.requestPermissions().then(function (p) {
        if (p.speechRecognition !== 'granted') return micFail('Autorisez le micro pour ' + APP.name + ' dans les réglages du téléphone.');
        NativeSR.removeAllListeners();
        NativeSR.addListener('partialResults', function (e) { if (e.matches && e.matches[0]) { input.value = e.matches[0]; autosize(); } });
        NativeSR.addListener('listeningState', function (e) { if (e.status === 'stopped' && listening) micDone(); });
        micState(true);
        return NativeSR.start({ language: 'fr-FR', maxResults: 1, partialResults: true, popup: false });
      });
    }).catch(function () { micFail('Impossible de lancer le micro.'); });
  }
  function startWeb() {
    webRec = new WebSR();
    webRec.lang = 'fr-FR'; webRec.interimResults = true; webRec.continuous = false;
    webRec.onresult = function (e) {
      var t = '';
      for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      input.value = t; autosize();
    };
    webRec.onend = function () { if (listening) micDone(); };
    webRec.onerror = function () { if (listening) micFail('Impossible de lancer le micro.'); };
    micState(true);
    webRec.start();
  }
  if (NativeSR || WebSR) {
    mic.hidden = false;
    mic.addEventListener('click', function () {
      if (listening) { if (NativeSR) NativeSR.stop(); else if (webRec) webRec.stop(); return; }
      stopSpeaking();
      if (NativeSR) startNative(); else startWeb();
    });
  }

  // ---------- Thème et barre d'état ----------
  var themes = ['auto', 'light', 'dark'];
  var darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : !!(darkMq && darkMq.matches); }
  function syncBars() {
    var sb = Cap.StatusBar;
    if (!sb) return;
    var dark = isDark();
    try {
      sb.setBackgroundColor({ color: dark ? '#0c0c16' : '#f6f6fb' }).catch(function () {});
      sb.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(function () {});
    } catch (e) {}
  }
  function applyTheme(t) {
    if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
    syncBars();
  }
  var theme = store.get('theme', 'auto');
  applyTheme(theme);
  if (darkMq && darkMq.addEventListener) darkMq.addEventListener('change', syncBars);
  document.getElementById('theme').addEventListener('click', function () {
    theme = themes[(themes.indexOf(theme) + 1) % themes.length];
    store.set('theme', theme);
    applyTheme(theme);
    toast('Thème : ' + (theme === 'auto' ? 'automatique' : theme === 'light' ? 'clair' : 'sombre'));
  });

  // ---------- Statut ----------
  function refreshStatus() {
    var m = modeOf(cur());
    var text = '', cls = '';
    if (!online) { text = 'Hors connexion'; cls = 'off'; }
    else if (!aiConfig()) { text = 'Clé manquante'; cls = 'warn'; }
    if (m.id !== 'assistant') text = m.name + (text ? ' · ' + text : '');
    statusLine.textContent = text;
    statusLine.className = cls;
    statusLine.hidden = !text;
    banner.hidden = online;
    if (thread.querySelector('.welcome')) drawWelcome();
  }
  statusLine.addEventListener('click', function () { if (statusLine.className === 'warn') openSheet(); else if (modeOf(cur()).id !== 'assistant') openDrawer(); });

  // ---------- Deux appuis pour confirmer ----------
  function twoTap(btn, label, confirmLabel, fn) {
    var armed = null;
    btn.addEventListener('click', function () {
      if (!armed) {
        btn.classList.add('armed'); btn.textContent = confirmLabel;
        armed = setTimeout(function () { btn.classList.remove('armed'); btn.textContent = label; armed = null; }, 2500);
        return;
      }
      clearTimeout(armed); armed = null;
      btn.classList.remove('armed'); btn.textContent = label;
      fn();
    });
  }
  twoTap(document.getElementById('clear'), 'Vider', 'Confirmer ?', function () {
    var c = cur();
    c.msgs = []; c.title = 'Nouvelle discussion';
    delete docs[c.id];
    save(); closeDrawer(); render();
  });

  // ---------- Tiroir ----------
  var drawer = document.getElementById('drawer');
  var modeSel = document.getElementById('mode');
  var chatList = document.getElementById('chatlist');
  MODES.forEach(function (m) {
    var o = document.createElement('option');
    o.value = m.id; o.textContent = m.name;
    modeSel.appendChild(o);
  });
  function setMode(id) { cur().mode = id; save(); refreshStatus(); }
  function drawList() {
    chatList.textContent = '';
    data.list.slice().sort(function (a, b) { return b.updated - a.updated; }).forEach(function (c) {
      var li = document.createElement('li');
      if (c.id === data.current) li.className = 'on';
      var open = document.createElement('button');
      open.type = 'button'; open.className = 'open';
      var b = document.createElement('b'); b.textContent = c.title;
      var sm = document.createElement('small'); sm.textContent = modeOf(c).name + ' · ' + c.msgs.length + ' messages';
      open.appendChild(b); open.appendChild(sm);
      open.addEventListener('click', function () {
        if (busy && active) active.stop();
        pendingImage = null;
        data.current = c.id; save(); closeDrawer(); stopSpeaking(); render(); refreshStatus();
      });
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'del'; del.textContent = '✕'; del.setAttribute('aria-label', 'Supprimer');
      var t = null;
      del.addEventListener('click', function () {
        if (!del.classList.contains('armed')) {
          del.classList.add('armed'); del.textContent = 'Sûr ?';
          t = setTimeout(function () { del.classList.remove('armed'); del.textContent = '✕'; }, 2500);
          return;
        }
        clearTimeout(t);
        if (busy && c.id === data.current && active) active.stop();
        delete docs[c.id];
        data.list = data.list.filter(function (x) { return x.id !== c.id; });
        if (!data.list.length) data.list.push(newChat());
        if (data.current === c.id) data.current = data.list[0].id;
        save(); drawList(); render(); refreshStatus(); drawerMode();
      });
      li.appendChild(open); li.appendChild(del);
      chatList.appendChild(li);
    });
  }
  function drawerMode() {
    modeSel.value = cur().mode;
    document.getElementById('modehint').textContent = modeOf(cur()).hint;
  }
  function openDrawer() { drawList(); drawerMode(); drawer.hidden = false; }
  function closeDrawer() { drawer.hidden = true; }
  document.getElementById('menu').addEventListener('click', openDrawer);
  document.getElementById('dclose').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  modeSel.addEventListener('change', function () { setMode(modeSel.value); drawerMode(); drawList(); });
  function createChat(modeId) {
    if (busy && active) active.stop();
    var c = newChat(modeId);
    data.list.push(c);
    if (data.list.length > MAX_CHATS) {
      data.list.sort(function (a, b) { return a.updated - b.updated; });
      var gone = data.list.slice(0, data.list.length - MAX_CHATS);
      gone.forEach(function (x) { delete docs[x.id]; });
      data.list = data.list.slice(-MAX_CHATS);
    }
    data.current = c.id; save();
    pendingImage = null;
    closeDrawer(); stopSpeaking(); render(); refreshStatus();
  }
  document.getElementById('newchat').addEventListener('click', function () { createChat(modeSel.value); });
  document.getElementById('newtop').addEventListener('click', function () { createChat('assistant'); });

  // ---------- Réglages ----------
  var sheet = document.getElementById('sheet');
  var provider = document.getElementById('provider');
  var keyInput = document.getElementById('key');
  var modelInput = document.getElementById('model');
  var aiStatus = document.getElementById('aistatus');
  var aboutBox = document.getElementById('about');
  var speakBox = document.getElementById('speak');
  var swatches = document.getElementById('swatches');
  var keyBox = document.getElementById('keybox');
  var HELP = {
    gemini: "Clé gratuite : aistudio.google.com/apikey (compte Google, puis « Create API key »). Sur l'offre gratuite, Google peut utiliser les conversations pour améliorer ses produits.",
    claude: 'Clé : console.anthropic.com > API Keys (compte avec crédit).'
  };
  PALETTES.forEach(function (p) {
    var b = document.createElement('button');
    b.type = 'button'; b.style.background = p.grad;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-label', p.name); b.title = p.name;
    b.dataset.id = p.id;
    b.addEventListener('click', function () { palette = applyPalette(p.id); store.set('palette', palette); drawSwatches(); });
    swatches.appendChild(b);
  });
  function drawSwatches() {
    Array.prototype.forEach.call(swatches.children, function (b) { b.setAttribute('aria-checked', b.dataset.id === palette ? 'true' : 'false'); });
  }
  function refreshHelp() {
    document.getElementById('keyhelp').textContent = HELP[provider.value];
    modelInput.placeholder = provider.value === 'gemini' ? 'automatique' : KyoAI.DEFAULT_MODEL.claude;
  }
  function openSheet() {
    var c = store.get('ai', null) || { provider: 'gemini', key: '', model: '' };
    provider.value = c.provider || 'gemini';
    keyInput.value = c.key || '';
    modelInput.value = c.model || '';
    aboutBox.value = prefs.about || '';
    speakBox.checked = !!prefs.speak;
    aiStatus.textContent = ''; aiStatus.className = 'result';
    document.getElementById('relayinfo').textContent = APP.relay
      ? (personalKey() ? 'Votre clé personnelle est utilisée.' : APP.name + " est prêt à l'emploi : aucune clé n'est nécessaire.")
      : 'Ajoutez une clé ci-dessous pour activer les réponses de l\'IA.';
    keyBox.open = !APP.relay || !!personalKey();
    refreshHelp(); drawSwatches(); closeDrawer();
    sheet.hidden = false;
  }
  function closeSheet() { sheet.hidden = true; }
  if (!canSpeak) document.getElementById('speakrow').hidden = true;
  document.getElementById('opensettings').addEventListener('click', openSheet);
  document.getElementById('aiclose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  provider.addEventListener('change', refreshHelp);
  aboutBox.addEventListener('input', function () { prefs.about = aboutBox.value; savePrefs(); });
  speakBox.addEventListener('change', function () { prefs.speak = speakBox.checked; savePrefs(); if (!prefs.speak) stopSpeaking(); });
  document.getElementById('keyoff').addEventListener('click', function () {
    store.set('ai', null); keyInput.value = ''; refreshStatus();
    aiStatus.textContent = APP.relay ? 'Clé retirée : ' + APP.name + ' utilise son serveur.' : 'Clé retirée.';
    aiStatus.className = 'result ok';
  });
  document.getElementById('aiform').addEventListener('submit', function (e) {
    e.preventDefault();
    var cfg = { provider: provider.value, key: keyInput.value.trim(), model: modelInput.value.trim() };
    if (!cfg.key) { aiStatus.textContent = 'Collez votre clé API.'; aiStatus.className = 'result bad'; return; }
    aiStatus.textContent = 'Test en cours…'; aiStatus.className = 'result';
    KyoAI.ask(cfg, [{ role: 'user', content: 'Réponds uniquement : OK' }]).then(function () {
      store.set('ai', cfg); setOnline(true); refreshStatus();
      aiStatus.textContent = 'Connecté. ' + APP.name + ' est actif.';
      aiStatus.className = 'result ok';
      setTimeout(closeSheet, 900);
    }, function (err) {
      if (err && err.code === 'network') setOnline(false);
      if (err && (err.code === 'busy' || err.code === 'limit')) {
        store.set('ai', cfg); refreshStatus();
        aiStatus.textContent = "Clé enregistrée. L'IA est surchargée pour le moment : vos questions passeront dès que ça se libère.";
        aiStatus.className = 'result warn';
        return;
      }
      aiStatus.textContent = KyoAI.explain(err);
      aiStatus.className = 'result bad';
    });
  });

  // ---------- À propos ----------
  var aboutSheet = document.getElementById('aboutsheet');
  document.getElementById('aboutlogo').innerHTML = LOGO.replace(/wl([bp])/g, 'al$1');
  document.getElementById('aboutname').textContent = APP.name;
  document.getElementById('aboutver').textContent = 'Version ' + (APP.version || '1.0');
  document.getElementById('aboutauthor').textContent = APP.author ? 'Créé par ' + APP.author + '.' : '';
  document.getElementById('openabout').addEventListener('click', function () { closeDrawer(); aboutSheet.hidden = false; });
  document.getElementById('aboutclose').addEventListener('click', function () { aboutSheet.hidden = true; });
  aboutSheet.addEventListener('click', function (e) { if (e.target === aboutSheet) aboutSheet.hidden = true; });
  twoTap(document.getElementById('wipe'), 'Effacer toutes mes données', 'Appuyez encore pour tout effacer', function () {
    try { localStorage.clear(); } catch (e) {}
    location.reload();
  });

  // ---------- Premier lancement ----------
  var onboard = document.getElementById('onboard');
  document.getElementById('oblogo').innerHTML = LOGO.replace(/wl([bp])/g, 'ol$1');
  document.getElementById('obname').textContent = APP.name;
  if (!store.get('onboarded', false)) onboard.hidden = false;
  document.getElementById('obgo').addEventListener('click', function () {
    store.set('onboarded', true);
    onboard.hidden = true;
    if (!aiConfig()) openSheet(); else input.focus();
  });

  // ---------- Bouton retour Android ----------
  if (Cap.App && Cap.App.addListener) {
    Cap.App.addListener('backButton', function () {
      if (!onboard.hidden) return;
      if (!aboutSheet.hidden) { aboutSheet.hidden = true; return; }
      if (!sheet.hidden) { closeSheet(); return; }
      if (!drawer.hidden) { closeDrawer(); return; }
      if (!camMenu.hidden) { camMenu.hidden = true; return; }
      if (busy && active) { active.stop(); return; }
      if (Cap.App.minimizeApp) Cap.App.minimizeApp().catch(function () { Cap.App.exitApp(); });
      else Cap.App.exitApp();
    });
  }

  // ---------- Démarrage ----------
  save();
  refreshStatus();
  render();
})();
