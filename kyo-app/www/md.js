/* Mise en forme simple des réponses (gras, italique, code, listes, titres).
   Construit des éléments DOM : aucun HTML brut n'est injecté. */
(function (root) {
  'use strict';

  var INLINE = /(\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\s][^*\n]*?\*)/g;
  var LIST = /^\s*([-*•]|\d+[.)])\s+/;

  function inline(parent, text) {
    var last = 0, m, re = new RegExp(INLINE.source, 'g'); // une regex par appel (récursion)
    while ((m = re.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var tok = m[0], el;
      if (tok.charAt(0) === '[') {
        var lk = tok.match(/^\[([^\]]+)\]\((.+)\)$/);
        el = document.createElement('a');
        el.textContent = lk[1];
        el.href = lk[2];
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      } else if (tok.charAt(0) === '`') {
        el = document.createElement('code');
        el.textContent = tok.slice(1, -1);
      } else if (tok.indexOf('**') === 0 || tok.indexOf('__') === 0) {
        el = document.createElement('strong');
        inline(el, tok.slice(2, -2));
      } else {
        el = document.createElement('em');
        inline(el, tok.slice(1, -1));
      }
      parent.appendChild(el);
      last = m.index + tok.length;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function render(text) {
    var frag = document.createDocumentFragment();
    var lines = String(text).replace(/\r/g, '').split('\n');
    var i = 0;
    while (i < lines.length) {
      var ln = lines[i];
      if (/^```/.test(ln)) {
        var code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        var pre = document.createElement('pre');
        var c = document.createElement('code');
        c.textContent = code.join('\n');
        pre.appendChild(c);
        frag.appendChild(pre);
        continue;
      }
      var h = ln.match(/^#{1,4}\s+(.*)$/);
      if (h) {
        var hp = document.createElement('p');
        var b = document.createElement('strong');
        inline(b, h[1]);
        hp.appendChild(b);
        frag.appendChild(hp);
        i++;
        continue;
      }
      if (LIST.test(ln)) {
        var list = document.createElement(/^\s*\d/.test(ln) ? 'ol' : 'ul');
        while (i < lines.length && LIST.test(lines[i])) {
          var li = document.createElement('li');
          inline(li, lines[i].replace(LIST, ''));
          list.appendChild(li);
          i++;
        }
        frag.appendChild(list);
        continue;
      }
      if (!ln.trim()) { i++; continue; }
      var p = document.createElement('p');
      var buf = [ln];
      i++;
      while (i < lines.length && lines[i].trim() && !/^```/.test(lines[i]) && !/^#{1,4}\s/.test(lines[i]) && !LIST.test(lines[i])) buf.push(lines[i++]);
      inline(p, buf.join('\n'));
      frag.appendChild(p);
    }
    return frag;
  }

  // Texte brut pour la lecture à voix haute
  function plain(text) {
    return String(text)
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/```[\s\S]*?```/g, ' (code) ')
      .replace(/[*_`#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  root.KyoMD = { render: render, plain: plain };
})(typeof self !== 'undefined' ? self : this);
