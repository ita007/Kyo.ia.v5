const assert = require('node:assert');
const { createBot } = require('../www/engine.js');

const bot = createBot({ appName: 'Rafiki', now: () => new Date('2026-11-28T09:05:00') });
const r = (s) => bot.reply(s);

assert.match(r('Bonjour'), /^Bonjour/);
assert.match(r('bonjuor'), /Bonjour/, 'faute de frappe');
assert.match(r('mbote'), /Mbote/);
assert.match(r('je m\'appelle marie'), /Marie/);
assert.match(r('comment je m\'appelle ?'), /Marie/);
assert.match(r('salut'), /Marie/);
assert.strictEqual(r('12 * 7'), '12 * 7 = 84');
assert.strictEqual(r('calcule (5+3)*2'), '(5+3)*2 = 16');
assert.strictEqual(r('2 puissance 10'), '2 ^ 10 = 1 024');
assert.strictEqual(r('7 divisé par 2'), '7 / 2 = 3,5');
assert.strictEqual(r('1,5 plus 2,25'), '1.5 + 2.25 = 3,75');
assert.match(r('20% de 150'), /= 30\./);
assert.match(r('5 / 0'), /zéro/);
assert.match(r('quelle heure est-il ?'), /09:05/);
assert.match(r('quelle est la date'), /28 novembre 2026/);
assert.match(r('une blague stp'), /\S/);
assert.match(r('encore'), /\S{3,}/);
assert.match(r('note : acheter du pain'), /Noté/);
assert.match(r('mes notes'), /1\. acheter du pain/);
assert.match(r('supprime la note 1'), /Supprimé/);
assert.match(r('mes notes'), /aucune/);
assert.match(r('lance un dé'), /Tu as fait [1-6]\./);
assert.match(r('nombre aléatoire entre 1 et 10'), /entre 1 et 10/);
assert.match(r('pile ou face'), /Pile|Face/);
assert.match(r('merci'), /\S/);
assert.match(r('aide'), /Calculs/);
assert.doesNotMatch(r('bonjour'), /Calculs/);
assert.match(r('12/05/2026'), /./, 'une date ne doit pas être calculée');

// mode strict : l'IA répond aux questions libres
const strict = createBot({ appName: 'k', now: () => new Date('2026-11-28T09:05:00') });
assert.strictEqual(strict.reply("Pourquoi le ciel est bleu quand il fait beau ?", true), null);
assert.strictEqual(strict.reply('qui a gagné la coupe du monde', true), null);
assert.strictEqual(strict.reply('12 * 7', true), '12 * 7 = 84');
assert.match(strict.reply('bonjour', true), /Bonjour/);
assert.match(strict.reply('mes notes', true), /note/);

// ai.js avec faux fetch
const AI = require('../www/ai.js');
(async () => {
  let seen;
  global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => url.includes('anthropic') ? { content: [{ text: 'Salut' }] } : { candidates: [{ content: { parts: [{ text: 'Coucou' }] } }] } }; };
  assert.strictEqual(await AI.ask({ provider: 'claude', key: 'k', model: '' }, [{ role: 'user', content: 'hi' }]), 'Salut');
  assert.match(seen.url, /anthropic/); assert.strictEqual(JSON.parse(seen.init.body).model, AI.DEFAULT_MODEL.claude);
  assert.strictEqual(await AI.ask({ provider: 'gemini', key: 'k', model: 'm1' }, [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'yo' }]), 'Coucou');
  assert.match(seen.url, /models\/m1:generateContent/); assert.strictEqual(JSON.parse(seen.init.body).contents[1].role, 'model');
  const tried = [];
  global.fetch = async (url) => { tried.push(url); return tried.length < 3 ? { ok: false, status: 404, text: async () => '{}' } : { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }) }; };
  assert.strictEqual(await AI.ask({ provider: 'gemini', key: 'k', model: '' }, [{ role: 'user', content: 'x' }]), 'ok');
  assert.strictEqual(tried.length, 3, 'repli sur le 3e modèle');
  const tried2 = [];
  global.fetch = async (url) => { tried2.push(url); return tried2.length < 2 ? { ok: false, status: 503, text: async () => '{"error":{"message":"high demand"}}' } : { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }) }; };
  assert.strictEqual(await AI.ask({ provider: 'gemini', key: 'k', model: '' }, [{ role: 'user', content: 'x' }]), 'ok');
  assert.strictEqual(tried2.length, 2, 'repli après surcharge 503');
  global.fetch = async () => ({ ok: false, status: 401, text: async () => '{"error":{"message":"bad key"}}' });
  await assert.rejects(() => AI.ask({ provider: 'gemini', key: 'x' }, []), (e) => e.code === 'key');
  global.fetch = async () => { throw new TypeError('x'); };
  await assert.rejects(() => AI.ask({ provider: 'claude', key: 'x' }, []), (e) => e.code === 'network');
  // images
  global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => url.includes('anthropic') ? { content: [{ text: 'a' }] } : { candidates: [{ content: { parts: [{ text: 'b' }] } }] } }; };
  await AI.ask({ provider: 'gemini', key: 'k', model: 'm' }, [{ role: 'user', content: 'q', image: { mime: 'image/jpeg', data: 'AAA' } }]);
  assert.strictEqual(JSON.parse(seen.init.body).contents[0].parts[0].inlineData.data, 'AAA');
  await AI.ask({ provider: 'claude', key: 'k' }, [{ role: 'user', content: 'q', image: { mime: 'image/jpeg', data: 'AAA' } }]);
  assert.strictEqual(JSON.parse(seen.init.body).messages[0].content[0].source.data, 'AAA');
  // recherche
  const S = require('../www/search.js');
  assert.strictEqual(S.clean('Qui est Patrice Lumumba ?'), 'Patrice Lumumba');
  assert.strictEqual(S.clean("C'est quoi la photosynthèse"), 'photosynthèse');
  global.fetch = async (url) => ({ ok: true, json: async () => url.includes('list=search')
    ? { query: { search: [{ pageid: 2, title: 'B' }, { pageid: 1, title: 'A' }] } }
    : { query: { pages: { 1: { pageid: 1, title: 'A', extract: 'Texte A', fullurl: 'https://fr.wikipedia.org/wiki/A' }, 2: { pageid: 2, title: 'B', extract: 'Texte B', fullurl: 'https://fr.wikipedia.org/wiki/B' } } } } });
  const res = await S.search('Qui est B ?');
  assert.deepStrictEqual(res.map((r) => r.title), ['B', 'A'], 'ordre de pertinence');
  assert.match(S.sourcesMd(res), /\[1\] \[B\]\(https:\/\/fr\.wikipedia\.org\/wiki\/B\)/);
  assert.match(S.plain(res, 'x'), /\*\*B\*\*\n\nTexte B/);
  assert.match(S.prompt('q', res), /\[1\] B : Texte B/);
  // relais + PDF
  global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => ({ text: 'relais ok' }) }; };
  assert.strictEqual(await AI.ask({ provider: 'relay', url: 'https://r.dev', device: 'd1' }, [{ role: 'user', content: 'q', doc: { mime: 'application/pdf', data: 'PDF' } }], 'sys'), 'relais ok');
  const rb = JSON.parse(seen.init.body);
  assert.strictEqual(seen.init.headers['x-kyo-device'], 'd1'); assert.strictEqual(rb.system, 'sys');
  assert.strictEqual(rb.contents[0].parts[0].inlineData.mimeType, 'application/pdf');
  global.fetch = async () => ({ ok: false, status: 500, text: async () => '{"error":{"code":"config","message":"x"}}' });
  await assert.rejects(() => AI.ask({ provider: 'relay', url: 'u' }, [{ role: 'user', content: 'q' }]), (e) => e.code === 'config');
  console.log('Tous les tests passent.');
})();
