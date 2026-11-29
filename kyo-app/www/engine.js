/* Moteur de chat 100 % local : aucune connexion, aucun serveur.
   - comprend les fautes de frappe (distance de Levenshtein)
   - score par mots-clés et expressions, avec contexte ("encore", "une autre")
   - calculatrice sécurisée (parenthèses, puissances, pourcentages)
   - notes, prénom et historique conservés sur l'appareil */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RoboEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function strip(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`´]/g, "'");
  }
  function tokenize(s) {
    return strip(s).replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean);
  }
  function lev(a, b, max) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev.push(j);
    for (i = 1; i <= a.length; i++) {
      var cur = [i], rowMin = i;
      for (j = 1; j <= b.length; j++) {
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        cur.push(v);
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function near(tok, kw) {
    if (tok === kw) return 2;
    if (kw.length < 5 || tok.length < 4) return 0;
    var max = kw.length >= 7 ? 2 : 1;
    return lev(tok, kw, max) <= max ? 1.5 : 0;
  }
  function bag(list) {
    var q = [], last = null;
    return function () {
      if (!q.length) {
        q = list.slice().sort(function () { return Math.random() - 0.5; });
        if (q.length > 1 && q[q.length - 1] === last) q.unshift(q.pop());
      }
      last = q.pop();
      return last;
    };
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function fmt(n) {
    if (!isFinite(n)) return null;
    var r = Math.round(n * 1e8) / 1e8;
    return r.toLocaleString('fr-FR', { maximumFractionDigits: 8 }).replace(/[  ]/g, ' ');
  }

  function evalExpr(src) {
    var s = src.replace(/\s+/g, ''), i = 0;
    function peek() { return s[i]; }
    function num() {
      var m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
      if (!m) throw new Error('nan');
      i += m[0].length;
      return parseFloat(m[0]);
    }
    function prim() {
      if (peek() === '(') {
        i++;
        var v = expr();
        if (peek() !== ')') throw new Error('paren');
        i++;
        return v;
      }
      return num();
    }
    function un() {
      if (peek() === '-') { i++; return -un(); }
      if (peek() === '+') { i++; return un(); }
      return prim();
    }
    function pow() { var b = un(); if (peek() === '^') { i++; return Math.pow(b, pow()); } return b; }
    function term() {
      var v = pow();
      while (peek() === '*' || peek() === '/') {
        var o = s[i++], r = pow();
        if (o === '/') { if (r === 0) throw new Error('div0'); v /= r; } else v *= r;
      }
      return v;
    }
    function expr() {
      var v = term();
      while (peek() === '+' || peek() === '-') {
        var o = s[i++], r = term();
        v = o === '+' ? v + r : v - r;
      }
      return v;
    }
    var out = expr();
    if (i !== s.length) throw new Error('trail');
    return out;
  }

  function calc(t) {
    if (/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/.test(t)) return null;
    var p = t.match(/(\d+(?:[.,]\d+)?)\s*(?:%|pour ?cent|pourcent)\s*(?:de|d')\s*(\d+(?:[.,]\d+)?)/);
    if (p) {
      var pr = fmt(parseFloat(p[1].replace(',', '.')) * parseFloat(p[2].replace(',', '.')) / 100);
      return pr === null ? null : p[1] + " % de " + p[2] + " = " + pr + ".";
    }
    var e = t.replace(/(\d)\s*,\s*(\d)/g, '$1.$2')
      .replace(/\b(?:divise|divisee?) par\b/g, '/')
      .replace(/\bmultiplie(?:e)? par\b/g, '*')
      .replace(/\bfois\b|×|\bx\b/g, '*')
      .replace(/\bplus\b/g, '+').replace(/\bmoins\b/g, '-')
      .replace(/\bpuissance\b/g, '^');
    var m = e.match(/\(*\s*-?\d+(?:\.\d+)?(?:\s*[+\-*\/^]\s*\(*\s*-?\d+(?:\.\d+)?\s*\)*)+/);
    if (!m) return null;
    try {
      var r = evalExpr(m[0]);
      var f = fmt(r);
      if (f === null) return 'Ce résultat est trop grand pour moi.';
      return m[0].replace(/\s+/g, ' ').trim() + ' = ' + f;
    } catch (err) {
      if (err.message === 'div0') return 'On ne peut pas diviser par zéro !';
      return null;
    }
  }

  var JOKES = [
    'Pourquoi les programmeurs confondent Halloween et Noël ? Parce que 31 OCT = 25 DEC.',
    "Un SQL entre dans un bar, s'approche de deux tables et demande : « Je peux vous JOINdre ? »",
    'Il y a 10 types de personnes : celles qui comprennent le binaire et les autres.',
    "Pourquoi les plongeurs plongent-ils toujours en arrière ? Parce que sinon ils tombent dans le bateau.",
    "Qu'est-ce qu'un crocodile qui surveille une pharmacie ? Un Lacoste garde.",
    "Mon téléphone m'a dit qu'il avait besoin de repos. Je lui ai dit de se mettre en veille… il a pris ça mal.",
    "Pourquoi le livre de maths est triste ? Parce qu'il a trop de problèmes.",
    "Que dit un escargot sur le dos d'une tortue ? « Youhouuuu ! »"
  ];
  var QUOTES = [
    "« Haraka haraka haina baraka. » Proverbe swahili : se presser ne porte pas bonheur.",
    "« Pole pole ndio mwendo. » Proverbe swahili : doucement, c'est comme ça qu'on avance.",
    "« Umoja ni nguvu. » L'union fait la force.",
    "« Kidole kimoja hakivunji chawa. » Un seul doigt ne peut pas écraser un pou : on a besoin des autres.",
    "« C'est en forgeant qu'on devient forgeron. »",
    "« Petit à petit, l'oiseau fait son nid. »",
    "« Rome ne s'est pas faite en un jour. »"
  ];
  var nextJoke = bag(JOKES), nextQuote = bag(QUOTES);

  var INTENTS = [
    { id: 'greet', kw: ['bonjour', 'salut', 'coucou', 'hello', 'hey', 'bonsoir', 'mbote', 'jambo', 'habari', 'mambo', 'bjr', 'slt', 'cc'] },
    { id: 'how', ph: ['ca va', 'comment vas tu', 'comment tu vas', 'comment allez vous', 'tu vas bien', 'sango nini', 'u hali gani', 'habari yako', 'vipi'] },
    { id: 'who', ph: ['ton nom', "tu t'appelles", 'qui es tu', 'tu es qui', 'presente toi', 'tu es quoi'] },
    { id: 'maker', ph: ["qui t'a cree", "qui t'a fait", "qui t'a programme", "qui t'a developpe"] },
    { id: 'joke', kw: ['blague', 'drole', 'rigoler', 'rire', 'humour', 'marrer'] },
    { id: 'quote', kw: ['citation', 'proverbe', 'sagesse', 'inspiration', 'motivation', 'motive'] },
    { id: 'coin', ph: ['pile ou face'] },
    { id: 'time', kw: ['heure'] },
    { id: 'date', kw: ['date', 'jour', 'aujourd', 'quantieme'], ph: ["aujourd'hui", 'on est quel jour', 'quel jour'] },
    { id: 'weather', kw: ['meteo', 'pluie', 'temperature'] },
    { id: 'thanks', kw: ['merci', 'thanks', 'thx', 'asante', 'remercie'] },
    { id: 'bye', kw: ['revoir', 'bye', 'ciao', 'adieu', 'kwaheri'], ph: ['a plus', 'a bientot', 'a demain'] },
    { id: 'sad', kw: ['triste', 'deprime', 'fatigue', 'stresse', 'seul', 'cafard'], ph: ['ca va pas', 'je vais mal'] },
    { id: 'happy', kw: ['content', 'heureux', 'super', 'genial', 'cool', 'parfait'] },
    { id: 'help', kw: ['aide', 'help', 'fonctions', 'commandes'], ph: ['que sais tu faire', 'tu peux faire quoi', 'que peux tu faire', 'tu sers a quoi', 'tu fais quoi'] },
    { id: 'again', kw: ['encore', 'autre', 'suivante', 'suivant'] }
  ];

  function createBot(opts) {
    opts = opts || {};
    var appName = opts.appName || 'kyo.ia';
    var now = opts.now || function () { return new Date(); };
    var mem = {};
    var store = opts.store || {
      get: function (k, d) { return k in mem ? mem[k] : d; },
      set: function (k, v) { mem[k] = v; }
    };
    var ctx = { last: null, misses: 0 };

    function say(id, toks, raw) {
      var name = store.get('name', '');
      var h = now().getHours();
      switch (id) {
        case 'greet':
          if (toks.indexOf('mbote') >= 0) return 'Mbote' + (name ? ' ' + name : '') + ' ! Sango nini ?';
          if (toks.some(function (x) { return x === 'jambo' || x === 'habari' || x === 'mambo'; }))
            return 'Jambo' + (name ? ' ' + name : '') + ' ! Habari yako ?';
          return (h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour') + (name ? ' ' + name : '') + ' ! ' + pick(["Comment puis-je t'aider ?", 'Quoi de neuf ?', "Je t'écoute."]);
        case 'how': return pick(['Je vais très bien, merci ! Et toi ?', 'Tout roule. Et toi, ça va ?']);
        case 'who': return 'Je suis ' + appName + ", ton assistant. Je fonctionne directement sur ton téléphone, sans internet.";
        case 'maker': return "J'ai été programmé par mon propriétaire, avec du JavaScript et beaucoup de patience.";
        case 'joke': return nextJoke();
        case 'quote': return nextQuote();
        case 'coin': return pick(['Pile !', 'Face !']);
        case 'time': return 'Il est ' + now().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.';
        case 'date': return 'Nous sommes ' + now().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.';
        case 'weather': return "Je fonctionne sans internet, donc je ne peux pas donner la météo en direct. Regarde le ciel, il est plus fiable que moi !";
        case 'thanks': return toks.indexOf('asante') >= 0 ? 'Karibu !' : pick(['Avec plaisir !', "De rien, c'est pour ça que je suis là."]);
        case 'bye': return toks.indexOf('kwaheri') >= 0 ? 'Kwaheri ! À bientôt.' : 'À bientôt' + (name ? ' ' + name : '') + ' !';
        case 'sad': return pick(["Désolé d'entendre ça. Tu veux m'en parler ?", "Courage, ça ira mieux. Je t'écoute."]);
        case 'happy': return pick(['Ça fait plaisir à entendre !', 'Super ! Raconte-moi.']);
        case 'help':
          return "Voici ce que je sais faire :\n• Calculs : « 12 * 7 », « (5+3)*2 », « 20% de 150 »\n• Heure et date\n• Blagues, proverbes, pile ou face, dé, nombre aléatoire\n• Notes : « note : acheter du pain », « mes notes »\n• Retenir ton prénom : « je m'appelle … »";
      }
      return null;
    }

    function notes() { return store.get('notes', []); }

    function reply(text, strict) {
      var raw = String(text).replace(/[’‘`´]/g, "'").trim();
      if (!raw) return '';
      var t = strip(raw), toks = tokenize(raw), flat = toks.join(' '), m;

      // prénom
      m = raw.match(/(?:je m'appelle|moi c'est|mon nom est|mon pr[ée]nom est|appelle[- ]moi)\s+([A-Za-zÀ-ÖØ-öø-ÿ'-]+)/i);
      if (m) {
        var n = cap(m[1].toLowerCase());
        store.set('name', n);
        ctx.last = null;
        return 'Enchanté ' + n + ' ! Je retiendrai ton prénom.';
      }
      if (/comment je m'appelle|(connais|sais) mon (nom|prenom)|c'est quoi mon (nom|prenom)/.test(t)) {
        var nm = store.get('name', '');
        return nm ? 'Tu t\'appelles ' + nm + '.' : 'Je ne connais pas encore ton prénom. Dis « je m\'appelle … ».';
      }

      // notes
      m = raw.match(/^\s*(?:note|ajoute(?:r)?(?:\s+une)?\s+note|retiens(?:\s+que)?)\s*:?\s+(.+)$/i);
      if (m) {
        var list = notes(); list.push(m[1].trim()); store.set('notes', list);
        return 'Noté ! (' + list.length + ' note' + (list.length > 1 ? 's' : '') + ')';
      }
      m = t.match(/(?:supprime|efface|enleve|retire)\s+(?:la\s+)?note\s+(\d+)/);
      if (m) {
        var l2 = notes(), idx = parseInt(m[1], 10) - 1;
        if (idx < 0 || idx >= l2.length) return "Je n'ai pas de note numéro " + m[1] + '.';
        var gone = l2.splice(idx, 1)[0]; store.set('notes', l2);
        return 'Supprimé : « ' + gone + ' ».';
      }
      if (/(efface|supprime|vide)\s+(mes\s+|toutes\s+(mes\s+)?|les\s+)?notes/.test(t)) {
        store.set('notes', []); return 'Toutes tes notes sont effacées.';
      }
      if (/\b(mes notes|liste (de )?(mes )?notes|voir (mes )?notes|affiche (mes )?notes)\b/.test(t) || t.trim() === 'notes') {
        var l3 = notes();
        if (!l3.length) return "Tu n'as aucune note. Écris « note : ton texte » pour en ajouter.";
        return 'Tes notes :\n' + l3.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n');
      }

      // dé, hasard
      if (/\b(lance|lancer|jette|jeter|tire)\b.*\bdes?\b/.test(t)) {
        ctx.last = 'dice'; return 'Tu as fait ' + (1 + Math.floor(Math.random() * 6)) + '.';
      }
      m = t.match(/(?:aleatoire|hasard).*?(\d+)\D+(\d+)/);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (a > b) { var tmp = a; a = b; b = tmp; }
        ctx.last = null;
        return 'Mon tirage entre ' + a + ' et ' + b + ' : ' + (a + Math.floor(Math.random() * (b - a + 1))) + '.';
      }

      // calcul
      if (/\d/.test(t)) {
        var c = calc(t);
        if (c) { ctx.last = null; return c; }
      }

      // intentions (en mode strict, les longues phrases sont laissées à l'IA)
      if (strict && toks.length > 6) return null;
      var padded = ' ' + flat + ' ', best = null, bestScore = 0;
      INTENTS.forEach(function (it) {
        var s = 0;
        (it.kw || []).forEach(function (kw) {
          var top = 0;
          toks.forEach(function (tk) { var v = near(tk, kw); if (v > top) top = v; });
          s += top;
        });
        (it.ph || []).forEach(function (p) { if (padded.indexOf(' ' + p + ' ') >= 0) s += 3; });
        if (s > bestScore) { bestScore = s; best = it.id; }
      });

      if (best === 'again') {
        var rep = { joke: 'joke', quote: 'quote', coin: 'coin', dice: 'dice' };
        if (ctx.last && rep[ctx.last]) return reply(ctx.last === 'dice' ? 'lance un dé' : ctx.last === 'coin' ? 'pile ou face' : ctx.last === 'joke' ? 'une blague' : 'un proverbe');
        return 'Encore quoi ? Dis-moi ce que tu veux : blague, proverbe, calcul…';
      }
      if (best && bestScore >= 1.5) {
        var out = say(best, toks, raw);
        if (out) { ctx.last = best; ctx.misses = 0; return out; }
      }

      if (strict) return null;
      ctx.last = null;
      ctx.misses++;
      if (ctx.misses >= 2) { ctx.misses = 0; return "Je n'ai pas compris. Tape « aide » pour voir ce que je sais faire."; }
      return pick(["Hmm, je ne suis pas sûr de comprendre. Tu peux reformuler ?", "Intéressant ! Dis-m'en plus.", "Je suis encore en apprentissage. Essaie : une blague, un calcul, ou « aide »."]);
    }

    function welcome() {
      var name = store.get('name', '');
      return name ? 'Content de te revoir, ' + name + ' ! Que veux-tu faire ?' : 'Salut ! Je suis ' + appName + ". Pose-moi une question ou touche une suggestion.";
    }

    return { reply: reply, welcome: welcome };
  }

  return { createBot: createBot, _calc: calc, _lev: lev };
});
