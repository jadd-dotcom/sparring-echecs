// En partie : navigation en lecture seule, dernier coup affiché, sons ; assistance seulement en partie non comptée.
const { gameEnded, reviewAfterGame } = require('./lib.cjs');
const { chromium, devices } = require('playwright');
const { Chess } = require('chess.js');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const assert = (c, m) => { if (!c) throw new Error('ÉCHEC: ' + m); console.log('ok -', m); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPad (gen 7) landscape'], deviceScaleFactor: 1 });
  // Réponses du worker Maia retardées à la demande (window.__maiaReplyDelay, en ms ; 0 par défaut) : sert au scénario
  // « Maia joue pendant la navigation », qui doit toucher ◀ avant que Maia ait répondu (P2-06). Le coup reste choisi par
  // Maia et l'appli garde ses propres délais (30 s par réponse).
  await ctx.addInitScript(() => {
    const W = window.Worker;
    const onmessage = Object.getOwnPropertyDescriptor(W.prototype, 'onmessage');
    window.__maiaReplyDelay = 0;
    window.Worker = class extends W {
      constructor(url, opts) {
        super(url, opts);
        if (!String(url).includes('maia.worker')) return;
        let handler = null;
        Object.defineProperty(this, 'onmessage', {
          get: () => handler,
          set: (fn) => {
            handler = fn;
            onmessage.set.call(this, fn && ((e) => { const d = window.__maiaReplyDelay; if (d) setTimeout(() => fn(e), d); else fn(e); }));
          },
        });
      }
    };
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cur = () => p.evaluate(() => window.__db.meta.get('current').then((m) => m?.value ?? null));
  const sq = (s) => p.locator(`[data-square="${s}"]`);
  const pieceOn = (s) => p.locator(`[data-square="${s}"] [data-piece]`).getAttribute('data-piece').catch(() => null);
  const waitFor = async (fn, ms = 60000, what = 'délai dépassé') => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error(what); await p.waitForTimeout(100); } };
  /** Attend que la partie compte `n` demi-coups ; échoue tout de suite si l'appli affiche une erreur de Maia. */
  const plies = (n, ms, what) => waitFor(async () => {
    const err = await p.locator('.card.error').count() ? await p.locator('.card.error').innerText() : null;
    if (err) throw new Error(`${what} : l'appli affiche « ${err.trim()} »`);
    return (await cur())?.uci.length >= n;
  }, ms, `${what} : délai de ${ms / 1000} s dépassé`);
  const sfMove = async () => { const g = await cur(); const c = new Chess(); g.uci.forEach((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); return p.evaluate((f) => window.__sfBest(f, 100), c.fen()); };
  const myMove = async () => {
    await p.getByText('à toi de jouer').waitFor({ timeout: 120000 });
    const g = await cur(); const u = await sfMove();
    await sq(u.slice(0, 2)).tap(); await sq(u.slice(2, 4)).tap();
    // Deux attentes distinctes : mon coup enregistré, puis la réponse de Maia (≈ 0,5 s ici ; 60 s de marge).
    await plies(g.uci.length + 1, 10000, `mon coup ${u} non enregistré`);
    await plies(g.uci.length + 2, 60000, `Maia n'a pas répondu à ${u}`);
    return u;
  };
  const home = async () => { await p.goto(URL + '#/stats'); await p.goto(URL); await p.getByRole('heading', { name: 'Sparring Échecs' }).waitFor(); await p.getByTestId('tab-jouer').tap(); await p.getByRole('heading', { name: 'Jouer contre Maia' }).waitFor(); };

  // ---------- partie comptée
  await home();
  await p.getByRole('button', { name: /^Jouer/ }).tap();
  await p.getByText('à toi de jouer').waitFor({ timeout: 120000 });
  assert(await p.getByRole('button', { name: /Indice/ }).count() === 0 && await p.getByRole('button', { name: /menaces/ }).count() === 0
    && await p.getByRole('button', { name: /Reprendre mon coup/ }).count() === 0, 'partie comptée : aucune assistance (indice, menaces, reprise)');
  await p.evaluate(() => { window.__soundLog.length = 0; });
  for (let i = 0; i < 3; i++) await myMove();
  const g3 = await cur();
  const sounds = await p.evaluate(() => window.__soundLog.slice());
  assert(sounds.length >= 6, `sons joués : ${sounds.join(', ')}`);
  const caption = p.getByText(/^Maia a joué :/);
  await caption.waitFor();
  const board = await p.locator('.board-wrap').boundingBox();
  assert((await caption.boundingBox()).x >= board.x + board.width, 'à droite de l’échiquier : « Maia a joué : … »');

  // Navigation : ◀ ◀ → coup revu, échiquier bloqué
  await p.getByRole('button', { name: 'Coup précédent' }).tap();
  await p.getByRole('button', { name: 'Coup précédent' }).tap();
  await p.getByText(/Tu revois le coup 2… — touche\s*pour revenir/).waitFor();
  const c2 = new Chess(); g3.uci.slice(0, 4).forEach((u) => c2.move({ from: u.slice(0, 2), to: u.slice(2, 4) }));
  const sq4 = g3.uci[4].slice(0, 2);   // case de départ de mon 3e coup : la pièce y est encore dans la position revue
  assert(await pieceOn(sq4) !== null, `position revue (coup 2…) : la pièce de mon 3e coup est encore en ${sq4}`);
  await p.screenshot({ path: OUT + '/n-1-navigation.png' });
  // Essai de coup pendant la navigation : refusé (le tap ramène à la position actuelle, sans jouer)
  const legal = c2.moves({ verbose: true })[0];
  await sq(legal.from).tap();
  await p.waitForTimeout(300);
  assert(await p.getByText(/Tu revois le coup/).count() === 0, 'tap sur l’échiquier : retour à la position actuelle');
  assert((await cur()).uci.join() === g3.uci.join(), 'aucun effet sur la partie (même liste de coups)');

  // Tap sur un coup de la liste
  await p.locator('.moves .mv').nth(0).tap();
  await p.getByText(/Tu revois le coup 1/).waitFor();
  assert(true, 'tap sur 1er coup de la liste : position après ce coup');
  await p.getByRole('button', { name: 'Position actuelle' }).tap();
  assert(await p.getByText(/Tu revois le coup/).count() === 0, '⏭ : retour à la position actuelle');

  // Coup de Maia pendant la navigation
  // Le nombre de coups est relevé avant mon coup : relu après ◀, il pouvait déjà compter la réponse de Maia (machine lente)
  // et l'attente d'« un coup de plus » ne finissait jamais (P2-06). Maia répond 2 s après sa recherche, pour que ◀ arrive
  // pendant sa réflexion.
  await p.getByText('à toi de jouer').waitFor();
  const n0 = (await cur()).uci.length;
  const u = await sfMove();
  await p.evaluate(() => { window.__maiaReplyDelay = 2000; });
  await sq(u.slice(0, 2)).tap(); await sq(u.slice(2, 4)).tap();
  await plies(n0 + 1, 10000, `mon coup ${u} non enregistré`);
  await p.getByRole('button', { name: 'Coup précédent' }).tap();       // pendant que Maia réfléchit
  assert((await cur()).uci.length === n0 + 1, '◀ touché pendant que Maia réfléchit');
  await plies(n0 + 2, 60000, `Maia n'a pas répondu à ${u}`);
  await p.evaluate(() => { window.__maiaReplyDelay = 0; });
  await p.getByText('Maia a joué', { exact: false }).last().waitFor();
  assert(await p.getByText(/Tu revois le coup/).count() === 1, 'Maia a joué pendant la navigation : on reste sur le coup revu');
  assert(await p.locator('button.blink', { hasText: 'Maia a joué' }).count() === 1, '⏭ clignote avec « Maia a joué »');
  await p.screenshot({ path: OUT + '/n-2-maia-a-joue.png' });
  await p.getByRole('button', { name: /Position actuelle/ }).tap();
  assert(await p.getByText(/Tu revois le coup/).count() === 0 && await p.locator('button.blink').count() === 0, '⏭ : position actuelle, clignotement arrêté');
  await p.getByText('à toi de jouer').waitFor();
  assert(true, 'échiquier débloqué : à toi de jouer');
  await p.getByRole('button', { name: /Abandonner/ }).tap();
  await p.locator('.modal-box').getByRole('button', { name: 'Abandonner' }).tap();
  await gameEnded(p);

  // ---------- partie non comptée : assistance
  await home();
  await p.getByText('Partie non comptée').tap();
  await p.getByRole('button', { name: /^Jouer/ }).tap();
  const gu = await waitFor(cur);
  if (gu.myColor === 'b') await waitFor(async () => (await cur()).uci.length >= 1);
  await p.getByText('à toi de jouer').waitFor({ timeout: 120000 });
  await p.getByRole('button', { name: /Indice/ }).tap();
  await p.getByRole('button', { name: /Montrer le coup/ }).waitFor({ timeout: 20000 });
  assert(true, 'Indice : la pièce du meilleur coup est surlignée');
  assert(await p.evaluate(() => window.__db.meta.get('current').then((m) => m.value.assisted === true)), 'indice utilisé : partie marquée « avec aide »');
  await p.getByRole('button', { name: /Montrer le coup/ }).tap();
  await p.waitForTimeout(300);
  assert(await p.locator('svg line, svg path, svg polygon').count() > 0, '2e appui : flèche du coup');
  assert(await p.getByRole('button', { name: /Afficher les menaces/ }).count() === 0, '« Afficher les menaces » remplacé');
  await p.getByRole('button', { name: /Qu’est-ce qu’il menace/ }).tap();
  await p.getByTestId('threat-text').waitFor({ timeout: 30000 });
  assert(/Il menace|Pas de menace sérieuse/.test(await p.getByTestId('threat-text').innerText()), '« Qu’est-ce qu’il menace ? » : ' + (await p.getByTestId('threat-text').innerText()).replace(/\s+/g, ' '));
  await myMove(); await myMove();
  const beforeTake = await cur();
  await p.getByRole('button', { name: /Reprendre mon coup/ }).tap();
  await waitFor(async () => (await cur()).uci.length === beforeTake.uci.length - 2);
  assert(true, 'Reprendre mon coup : ma réponse et celle de Maia sont retirées');
  await p.screenshot({ path: OUT + '/n-3-assistance.png' });
  assert(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
