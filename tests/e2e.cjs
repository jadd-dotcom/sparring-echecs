// Parcours tactile complet sur tablette : jouer (tap), abandon, analyse, revue, révision, stats, export.
const { gameEnded, reviewAfterGame } = require('./lib.cjs');
const { chromium, devices } = require('playwright');
const { Chess } = require('chess.js');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const assert = (c, m) => { if (!c) throw new Error('ÉCHEC: ' + m); console.log('ok -', m); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPad (gen 7) landscape'], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(URL);
  await p.getByTestId('tab-jouer').tap();
  await p.getByRole('button', { name: /^Jouer \(Blancs\)/ }).tap();
  await p.waitForSelector('[data-square="e2"]');
  const cur = () => p.evaluate(() => window.__db.meta.get('current').then((m) => m?.value ?? null));
  const sq = (s) => p.locator(`[data-square="${s}"]`);
  const waitPlies = async (n, timeout = 30000) => {
    const end = Date.now() + timeout;
    for (;;) { const g = await cur(); if (!g || g.uci.length >= n) return g; if (Date.now() > end) throw new Error('timeout plies ' + n); await p.waitForTimeout(100); }
  };

  // 1er coup par tap-tap
  await p.getByText('à toi de jouer').waitFor({ timeout: 120000 });
  await sq('e2').tap(); await sq('e4').tap();
  await waitPlies(2);
  assert((await cur()).uci[0] === 'e2e4', 'coup e2e4 joué au toucher, Maia a répondu');

  // Tap sur une case illégale : rien ne doit se passer
  await sq('a2').tap(); await sq('a6').tap();
  await p.waitForTimeout(400);
  { const u = (await cur()).uci; assert(u.length === 2, 'coup illégal refusé ' + u.join(',')); }
  await sq('a2').tap(); // désélection

  // Glisser-déposer pour le 2e coup (souris)
  {
    const c = new Chess(); for (const u of (await cur()).uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    const m = c.moves({ verbose: true }).find((x) => x.piece === 'n') ?? c.moves({ verbose: true })[0];
    const a = await sq(m.from).boundingBox(), z = await sq(m.to).boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await p.mouse.down();
    await p.mouse.move(a.x + a.width / 2 + 5, a.y + a.height / 2 + 5, { steps: 3 });
    await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 12 });
    await p.mouse.up();
    await waitPlies(4);
    assert(true, `coup ${m.san} joué par glisser-déposer`);
  }

  // 10 coups aléatoires par tap (crée des erreurs à analyser)
  for (let i = 0; i < 4; i++) {
    const g = await cur(); if (!g) break;
    const c = new Chess(); for (const u of g.uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    if (c.isGameOver()) break;
    const ms = c.moves({ verbose: true }).filter((x) => !x.promotion);
    const m = ms[Math.floor(Math.random() * ms.length)];
    await sq(m.from).tap(); await sq(m.to).tap();
    const n = g.uci.length + 2;
    await waitPlies(n);
  }
  await p.screenshot({ path: OUT + '/1-partie.png' });

  // Nulle proposée trop tôt → refusée
  if (await cur()) {
    await p.getByRole('button', { name: /Proposer nulle/ }).tap();
    await p.getByText(/Maia refuse/).waitFor();
    assert(true, 'nulle refusée avant le 10e coup');
  }
  // Abandon
  if (await cur()) {
    await p.getByRole('button', { name: /Abandonner/ }).tap();
    await p.getByRole('dialog').or(p.locator('.modal-box')).first().getByRole('button', { name: 'Abandonner' }).tap();
  }
  await gameEnded(p);
  await p.screenshot({ path: OUT + '/2-fin.png' });
  const prof = await p.evaluate(() => window.__db.meta.get('profile').then((m) => m.value));
  assert(prof.gamesPlayed === 1 && prof.nextColor === 'b', `profil mis à jour (niveau ${prof.rating.toFixed(1)}, prochaine couleur Noirs)`);

  // Analyse
  const t0 = Date.now();
  await p.getByTestId('comment-analysing').waitFor();
  await p.screenshot({ path: OUT + '/3-analyse.png' });
  await reviewAfterGame(p);
  await p.locator('table.classes').waitFor({ timeout: 180000 });
  const g = await p.evaluate(() => window.__db.games.toArray().then((a) => a[0]));
  assert(g.analysis.length === Math.ceil(g.uci.length / 2), `analyse de ${g.analysis.length} coups en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log('   classement :', JSON.stringify(g.counts), g.analysis.map((a) => `${a.san}:${a.drop.toFixed(0)}`).join(' '));
  const nCards = await p.evaluate(() => window.__db.cards.filter((c) => c.kind !== 'drill').count());
  // P2-08 : une carte par gaffe, 3 au plus (avant : une par erreur ou gaffe).
  const blunders = g.analysis.filter((a) => a.severity === 'blunder' && a.bestUci).length;
  assert(nCards === Math.min(3, blunders), `${nCards} carte(s) créée(s) = gaffes, 3 au plus (${blunders} gaffe(s), ${g.counts.mistake} erreur(s) sans carte)`);
  // Partie sans gaffe : une carte est créée à la main depuis la 1re erreur, pour tester quand même la révision.
  let nRev = nCards;
  const firstErr = g.analysis.find((a) => a.severity === 'mistake' && a.bestUci);
  if (nRev === 0 && firstErr) {
    const c = new Chess(g.startFen === 'startpos' ? undefined : g.startFen);
    g.uci.slice(0, firstErr.ply).forEach((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    await p.evaluate(([gid, fen, a, color]) => window.__db.cards.add({ gameId: gid, source: 'app', fen, myColor: color, playedUci: a.uci, playedSan: a.san,
      bestUci: a.bestUci, bestSan: a.bestSan, wpBefore: a.wpBefore, drop: a.drop, severity: a.severity, step: 0, due: '2000-01-01', createdAt: Date.now(), attempts: [] }),
    [g.id, c.fen(), firstErr, g.myColor]);
    nRev = 1;
  }
  const errBtn = p.getByRole('button', { name: 'Erreur suivante' });
  await errBtn.tap();
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/4-revue.png' });

  // Révision : on force l'échéance à aujourd'hui
  if (nRev > 0) {
    await p.evaluate(() => window.__db.cards.filter((c) => c.kind !== 'drill').modify({ due: '2000-01-01' }));
    await p.goto(URL);
    await p.getByTestId('step-revise').waitFor();
    assert(/\d+ cartes?/.test(await p.getByTestId('step-revise').innerText()), 'Aujourd’hui : étape « Révision » avec ses cartes');
    await p.screenshot({ path: OUT + '/5-accueil.png' });
    await p.getByTestId('step-revise').getByRole('button').tap();
    // La carte affichée (la révision commence par les motifs de l'objectif).
    await p.locator('.play[data-best]').waitFor();
    const shown = { best: await p.locator('.play[data-best]').getAttribute('data-best'), played: await p.locator('.play[data-best]').getAttribute('data-played') };
    const card = await p.evaluate((sh) => window.__db.cards.filter((c) => c.bestUci === sh.best && c.playedUci === sh.played).first(), shown);
    await sq(card.bestUci.slice(0, 2)).tap(); await sq(card.bestUci.slice(2, 4)).tap();
    if (card.bestUci.length === 5) await p.getByRole('button', { name: /Dame/ }).tap();
    await p.getByText(/Bien joué/).waitFor({ timeout: 20000 });
    await p.screenshot({ path: OUT + '/6-revision.png' });
    const after = await p.evaluate((id) => window.__db.cards.get(id), card.id);
    assert(after.step === 1 && after.attempts.length === 1, `carte réussie → prochaine échéance ${after.due} (J+3)`);
  }

  // Stats
  await p.goto(URL + '#/stats');
  await p.locator('svg.chart').first().waitFor();
  await p.screenshot({ path: OUT + '/7-stats.png', fullPage: true });

  // Export
  await p.goto(URL + '#/settings');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Exporter/ }).tap()]);
  const json = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
  assert(json.games.length === 1 && json.cards.filter((c) => c.kind !== 'drill').length === nRev && json.openings.length === 7 && json.openings.filter((o) => o.archived).length === 3, 'export JSON complet (parties, cartes, 7 ouvertures dont 3 archivées)');

  // Portrait
  await p.setViewportSize({ width: 768, height: 1024 });
  await p.goto(URL + '#/play');
  await p.locator('[data-square="e2"]').waitFor();
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/8-portrait.png' });

  assert(errors.length === 0, 'aucune erreur JS (' + errors.join(' | ') + ')');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
