/* Recherche avec sources : Wikipédia (gratuit, sans clé).
   Sans clé IA : affiche le résumé trouvé. Avec une clé : l'IA rédige la réponse à partir des sources. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KyoSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LEAD = /^(?:dis[- ]moi\s+)?(?:qui\s+(?:est|etait|était|sont|était)|qu'est[- ]ce\s+qu(?:e|')\s*|c'est\s+quoi|quel(?:le|s|les)?\s+(?:est|sont|etait|était)|parle[- ]moi\s+de|cherche|recherche|definition\s+de|définition\s+de|que\s+sais[- ]tu\s+sur)\s*(?:le |la |l'|les |un |une |des |de |d')?/i;

  var SYSTEM_HINT = "Tu réponds à partir des sources fournies. Cite-les avec [1], [2]… Si les sources ne suffisent pas, dis-le clairement au lieu d'inventer.";

  function clean(q) {
    var c = String(q).replace(/[?!.]+$/, '').trim().replace(LEAD, '').trim();
    return c || String(q).trim();
  }

  function api(lang, params) {
    var qs = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    var url = 'https://' + lang + '.wikipedia.org/w/api.php?' + qs + '&format=json&origin=*';
    return fetch(url).then(function (r) {
      if (!r.ok) { var e = new Error('http ' + r.status); e.code = 'http'; throw e; }
      return r.json();
    }, function () { var e = new Error('network'); e.code = 'network'; throw e; });
  }

  function lookup(query, lang) {
    return api(lang, { action: 'query', list: 'search', srsearch: query, srlimit: 3, srprop: '' }).then(function (d) {
      var hits = (d.query && d.query.search) || [];
      if (!hits.length) return [];
      return api(lang, {
        action: 'query', prop: 'extracts|info', exintro: 1, explaintext: 1, exchars: 1200,
        exlimit: 'max', inprop: 'url', redirects: 1, titles: hits.map(function (h) { return h.title; }).join('|')
      }).then(function (d2) {
        var pages = d2.query && d2.query.pages ? Object.keys(d2.query.pages).map(function (k) { return d2.query.pages[k]; }) : [];
        var rank = {};
        hits.forEach(function (h, i) { rank[h.pageid] = i; });
        pages.sort(function (a, b) { return (rank[a.pageid] == null ? 9 : rank[a.pageid]) - (rank[b.pageid] == null ? 9 : rank[b.pageid]); });
        return pages.filter(function (p) { return p.extract && p.extract.trim(); }).map(function (p) {
          return { title: p.title, extract: p.extract.trim(), url: p.fullurl || ('https://' + lang + '.wikipedia.org/?curid=' + p.pageid), lang: lang };
        });
      });
    });
  }

  function search(query) {
    var q = clean(query);
    return lookup(q, 'fr').then(function (r) { return r.length ? r : lookup(q, 'en'); });
  }

  function sourcesMd(results) {
    if (!results.length) return '\n\n_Aucune source trouvée : réponse sans recherche._';
    return '\n\n**Sources**\n' + results.map(function (r, i) {
      return '- [' + (i + 1) + '] [' + r.title.replace(/[\[\]]/g, '') + '](' + r.url + ') · Wikipédia ' + r.lang;
    }).join('\n');
  }

  function prompt(question, results) {
    if (!results.length) return question;
    return 'Question : ' + question + '\n\nSources :\n' + results.map(function (r, i) {
      return '[' + (i + 1) + '] ' + r.title + ' : ' + r.extract;
    }).join('\n\n');
  }

  // Réponse sans IA : résumé de la meilleure source
  function plain(results, question) {
    if (!results.length) return 'Aucun résultat sur Wikipédia pour « ' + clean(question) + ' ». Essayez avec d\'autres mots.';
    var r = results[0];
    var text = r.extract.length > 800 ? r.extract.slice(0, 800).replace(/\s+\S*$/, '') + '…' : r.extract;
    return '**' + r.title + '**\n\n' + text + sourcesMd(results);
  }

  return { search: search, clean: clean, prompt: prompt, plain: plain, sourcesMd: sourcesMd, SYSTEM_HINT: SYSTEM_HINT };
});
