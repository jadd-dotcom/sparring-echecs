// Navigation par onglets et « Aujourd'hui » : chip niveau, Réglages (roue dentée), objectif compact, séance du jour
// (5 étapes, « Continuer », étape cochée au retour), retour = écran parent, onglets Jouer / Entraînement / Progrès,
// révision plafonnée, bouton principal à la couleur de la variable --primary-fill (texte Ardoise gras ≥ 18 px, contraste
// ≥ 4,5:1), cibles ≥ 44 px (iPhone émulé).
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const assert = (c, m) => { if (!c) throw new Error('ÉCHEC: ' + m); console.log('ok -', m); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/api.chess.com/**', (r) => r.abort());
  const sq = (s) => p.locator(`[data-square="${s}"]`);
  const move = async (u) => { await sq(u.slice(0, 2)).tap(); await sq(u.slice(2, 4)).tap(); };
  const back = async (label) => {
    await p.getByTestId('back').filter({ hasText: label }).waitFor({ timeout: 5000 }).catch(() => {});
    const t = await p.getByTestId('back').innerText();
    assert(t.includes(label), `retour vers « ${label} » (${t.trim()})`);
    await p.getByTestId('back').tap();
  };
  await p.goto(URL);
  await p.getByTestId('session').waitFor();

  // ---------- Aujourd'hui
  assert((await p.getByTestId('level-chip').innerText()).replace(/\s+/g, ' ').trim() === 'Niveau interne 900 · Maia 950', 'pastille « Niveau interne » avec les valeurs 900 · Maia 950');
  assert(await p.getByTestId('goal-card').count() === 1 && /Ne rien donner/.test(await p.getByTestId('goal-card').innerText()), 'carte Objectif compacte');
  const steps = await p.locator('.session-step').allInnerTexts();
  assert(steps.length === 5 && /Échauffement échiquier/.test(steps[0]) && /piège/.test(steps[1]) && /Lis la menace/.test(steps[2]) && /Révision/.test(steps[3]) && /partie contre Maia/.test(steps[4]), 'séance du jour en 5 étapes');
  assert(steps.every((s) => /\d+ min/.test(s)), 'chaque étape avec sa durée');
  assert((await p.getByTestId('continue').innerText()).trim() === 'Continuer' && (await p.getByTestId('next-step-name').innerText()).trim() === 'Échauffement échiquier', '« Continuer : Échauffement échiquier »');
  // Couleur attendue lue dans la feuille de style (variable --primary-fill), et non écrite en dur : un changement de teinte
  // ne casse pas le test ; le contraste du texte reste contrôlé.
  const st = await p.getByTestId('continue').evaluate((e) => {
    const s = getComputedStyle(e);
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--primary-fill)';
    document.body.appendChild(probe);
    probe.style.color = 'var(--primary-ink)';
    const fill = getComputedStyle(probe).backgroundColor;
    const ink = getComputedStyle(probe).color;
    probe.remove();
    const rgb = (c) => c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const [l1, l2] = [lum(s.color), lum(s.backgroundColor)].sort((a, b) => b - a);
    return { bg: s.backgroundColor, fill, ink, variable: getComputedStyle(document.documentElement).getPropertyValue('--primary-fill').trim(), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), contrast: Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100 };
  });
  assert(st.variable !== '' && st.bg === st.fill && st.color === st.ink && st.contrast >= 4.5 && st.size >= 18 && st.weight >= 700,
    `bouton principal à la couleur --primary-fill (${st.variable}), texte Ardoise gras ≥ 18 px, contraste ${st.contrast}:1 (${JSON.stringify(st)})`);
  const small = await p.evaluate(() => [...document.querySelectorAll('button, a.tab')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim()));
  assert(small.length === 0, 'cibles ≥ 44 px ' + small.join(' | '));
  const tabs = await p.locator('.tabbar .tab').allInnerTexts();
  assert(tabs.map((t) => t.replace(/\d+/g, '').trim()).join(' · ') === 'Aujourd’hui · Jouer · Ouvertures · Entraînement · Progrès', 'barre d’onglets : ' + tabs.join(' · '));
  assert(await p.locator('.tab-badge').count() >= 1, 'pastilles de nombre sur les onglets');
  await p.screenshot({ path: OUT + '/today-1.png' });

  // ---------- Réglages (roue dentée) et retour
  await p.getByRole('button', { name: 'Réglages' }).tap();
  await p.getByRole('heading', { name: 'Réglages' }).waitFor();
  await back('Aujourd’hui');
  await p.getByTestId('session').waitFor();

  // ---------- Retour = écran parent : Entraînement › Pièges › un piège › exercice
  await p.getByTestId('tab-training').tap();
  await p.getByRole('heading', { name: 'Entraînement', level: 1 }).waitFor();
  const tiles = await p.locator('.training .nav-card').evaluateAll((buttons) => buttons.map((button) => {
    const { width, height } = button.getBoundingClientRect();
    return { width, height };
  }));
  assert(tiles.length === 8 && tiles.every(({ width, height }) => width >= 44 && height >= 44), 'Entraînement : huit tuiles, cibles d’au moins 44 × 44 px');
  assert(await p.getByTestId('back').count() === 0, 'racine d’onglet : pas de bouton retour');
  await p.getByRole('button', { name: /Pièges d’ouverture/ }).tap();
  await p.getByTestId('trap-berger-h5').tap();
  await p.getByTestId('trap-defend').tap();
  await p.locator('[data-testid="trap-ex"]').waitFor();
  await back('Mat du berger (dame en h5)');
  await p.getByTestId('trap-lesson').waitFor();
  await back('Pièges d’ouverture');
  await back('Entraînement');
  await p.getByRole('heading', { name: 'Entraînement' }).waitFor();

  // ---------- Séance : échauffement fait → « Continuer : Un piège » → piège défendu et puni → retour, étape cochée
  await p.evaluate(() => { const d = new Date(); return window.__db.meta.put({ key: 'warmupDay', value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }); });
  await p.getByTestId('tab-today').tap();
  await p.locator('[data-testid="step-warmup"][data-done="true"]').waitFor();
  assert((await p.getByTestId('continue').getAttribute('aria-label')) === 'Continuer : Un piège d’ouverture', 'échauffement coché → « Continuer : Un piège d’ouverture »');
  assert(/Gambit Englund/.test(await p.getByTestId('step-trap').innerText()), 'piège du jour : mes ouvertures d’abord (Englund)');
  await p.getByTestId('continue').tap();
  await p.locator('[data-testid="trap-ex"][data-mode="defend"]').waitFor();
  await move('b1c3');
  await p.locator('[data-testid="trap-ex"][data-phase="won"]').waitFor({ timeout: 30000 });
  await p.getByRole('button', { name: 'Punis-le' }).tap();
  await p.locator('[data-testid="trap-ex"][data-mode="punish"]').waitFor();
  await move('f8b4');
  await p.locator('[data-testid="trap-ex"][data-phase="won"]').waitFor({ timeout: 30000 });
  await p.getByTestId('session-back').tap();
  await p.locator('[data-testid="step-trap"][data-done="true"]').waitFor();
  assert(true, 'fin d’étape : retour sur Aujourd’hui, l’étape est cochée');
  assert((await p.getByTestId('continue').getAttribute('aria-label')) === 'Continuer : Révision', 'étape suivante : Révision (rien à lire aujourd’hui)');
  await p.screenshot({ path: OUT + '/today-2-coche.png' });

  // ---------- Révision plafonnée (15 par défaut, réglable) : le reste attend
  // Positions déjà tentées : une sur deux en retard de 2 jours, les autres de plus de 30 jours, mises de côté (P2-17).
  // Plus 3 gaffes jamais tentées, échues hier : des nouvelles (P2-19) ; 1 entre dans la file, 2 restent en réserve.
  const fresh = await p.evaluate(async () => {
    const d = new Date(); d.setDate(d.getDate() - 2);
    const recent = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await window.__db.cards.filter((c) => c.kind === 'drill').modify((c) => { c.due = c.id % 2 ? recent : '2000-01-01'; c.attempts = [{ date: 1, uci: 'a', ok: false }]; });
    const drill = (await window.__db.cards.filter((c) => c.kind === 'drill').toArray())[0];
    const { id, openingId, key, ...rest } = drill;
    const out = [];
    for (let i = 0; i < 3; i++) out.push(await window.__db.cards.add({ ...rest, kind: 'mistake', severity: 'blunder', gameId: 0, due: recent, createdAt: Date.now() + i, attempts: [] }));
    return out;
  });
  await p.getByTestId('tab-training').tap();
  const rv = (await p.getByTestId('nav-revise').innerText()).replace(/\s+/g, ' ');
  // Les ouvertures archivées restent hors de la file du jour (comme avant) : on ne compte que les autres.
  const n = await p.evaluate(async () => {
    const arch = new Set((await window.__db.openings.toArray()).filter((o) => o.archived).map((o) => o.id));
    const drills = await window.__db.cards.filter((c) => c.kind === 'drill').toArray();
    const live = drills.filter((c) => !arch.has(c.openingId));
    return { all: drills.length, old: drills.filter((c) => c.due === '2000-01-01').length,
      liveRecent: live.filter((c) => c.due !== '2000-01-01').length, liveOld: live.filter((c) => c.due === '2000-01-01').length,
      dormant: drills.filter((c) => typeof c.dormantAt === 'number').length,
      reserve: (await window.__db.cards.filter((c) => (c.kind ?? 'mistake') === 'mistake' && c.attempts.length === 0).count()) - 1 };
  });
  const m = rv.match(/15 cartes aujourd’hui · (\d+) à réviser ensuite · (\d+) en réserve · (\d+) mises? de côté/);
  assert(m && +m[1] === n.liveRecent - 14 && +m[2] === n.reserve && +m[3] === n.liveOld,
    `Entraînement : 15 cartes (1 gaffe nouvelle + 14 révisions), ${n.liveRecent - 14} à réviser ensuite, ${n.reserve} en réserve, ${n.liveOld} mises de côté (${rv})`);
  assert(n.dormant === n.old && (await p.evaluate(() => window.__db.cards.filter((c) => c.kind === 'drill').count())) === n.all,
    `cartes tentées en retard de plus de 30 jours marquées dormantAt (${n.dormant}/${n.old}), aucune supprimée (${n.all} positions)`);
  await p.evaluate((ids) => window.__db.cards.bulkDelete(ids), fresh);
  await p.getByTestId('tab-today').tap();
  await p.getByRole('button', { name: 'Réglages' }).tap();
  await p.getByText('Sans limite').waitFor();
  assert(await p.getByText(/1 gaffe nouvelle et 1 position nouvelle de mon répertoire, puis les révisions.*déjà tentée en retard de plus de 30 jours est mise de côté/).count() === 1,
    'Réglages : la règle des nouvelles et de la mise de côté est écrite sous « Révision par jour »');
  await p.locator('label.radio', { hasText: /^\s*10\s*$/ }).tap();
  await p.getByTestId('back').tap();
  await p.getByTestId('tab-training').tap();
  assert(/^Révision10 cartes aujourd’hui/.test((await p.getByTestId('nav-revise').innerText()).replace(/\s+/g, '')) || /10 cartes aujourd’hui/.test(await p.getByTestId('nav-revise').innerText()), 'réglage : 10 par jour');

  // ---------- « Lis la menace » : 5 positions au plus, pas recomptées dans la Révision (plafond 10)
  const ids = await p.evaluate(async () => {
    const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const drill = (await window.__db.cards.filter((c) => c.kind === 'drill').toArray())[0];
    const out = [];
    for (let i = 0; i < 7; i++) { const { id, openingId, ...rest } = drill; out.push(await window.__db.cards.add({ ...rest, kind: 'threat', due: today, createdAt: Date.now() + i, attempts: [] })); }
    return out;
  });
  await p.getByTestId('tab-today').tap();
  await p.getByTestId('tab-training').tap();
  const thr = (await p.getByTestId('nav-threat').innerText()).replace(/\s+/g, ' ');
  const rev = (await p.getByTestId('nav-revise').innerText()).replace(/\s+/g, ' ');
  assert(/5 positions aujourd’hui/.test(thr) && /5 cartes aujourd’hui/.test(rev), `7 menaces dues : « Lis la menace » 5 positions, Révision 5 cartes (10 en tout, sans doublon) : ${thr} | ${rev}`);
  await p.getByTestId('tab-today').tap();
  await p.getByTestId('step-threat').waitFor();
  const stx = (await p.getByTestId('step-threat').innerText()) + ' | ' + (await p.getByTestId('step-revise').innerText());
  assert(/5 positions/.test(stx) && /5 cartes/.test(stx), 'séance du jour : 5 positions à lire, 5 cartes à réviser (' + stx.replace(/\s+/g, ' ') + ')');
  await p.evaluate((ids) => window.__db.cards.bulkDelete(ids), ids);

  // ---------- Jouer : couleur, comptée / non comptée, raccourcis
  await p.getByTestId('tab-jouer').tap();
  await p.getByRole('heading', { name: 'Jouer contre Maia' }).waitFor();
  assert(await p.getByRole('radio', { name: 'Partie comptée' }).getAttribute('aria-checked') === 'true', 'partie comptée par défaut');
  await p.getByRole('radio', { name: 'Partie non comptée' }).tap();
  assert(await p.getByRole('radio', { name: 'Partie non comptée' }).getAttribute('aria-checked') === 'true', 'interrupteur « Partie non comptée »');
  assert(await p.getByRole('button', { name: 'Lignes' }).count() >= 4 && await p.getByRole('button', { name: 'Partie à thème' }).count() >= 4, 'raccourcis lignes et partie à thème');
  assert(await p.locator('button.primary').count() === 1, 'une seule action principale');

  // ---------- Progrès
  await p.getByTestId('tab-progress').tap();
  await p.getByRole('heading', { name: 'Progrès' }).waitFor();
  for (const t of ['Objectif en détail', 'Statistiques et parties', 'Rapport pour Claude']) assert(await p.getByRole('button', { name: new RegExp(t) }).count() === 1, `Progrès : ${t}`);
  await p.getByRole('button', { name: /Objectif en détail/ }).tap();
  await p.getByTestId('goal-ne-rien-donner').waitFor().catch(() => {});
  assert(await p.locator('.goal-list li').count() === 3, 'objectif en détail : les 3 objectifs');
  await back('Progrès');
  // ---------- Rapid : profil sans donnée, import à l’écran, progression entre deux paliers et dernier palier.
  await p.getByTestId('tab-today').tap();
  const rapid = p.getByTestId('rapid-card');
  await rapid.getByRole('button', { name: 'Configurer l’import Chess.com' }).waitFor();
  assert(await rapid.getByTestId('rapid-rating').count() === 0 && await rapid.getByRole('listitem').count() === 6,
    'sans partie Rapid : invitation à importer, six paliers neutres et aucun classement de substitution');
  await rapid.getByRole('button', { name: 'Configurer l’import Chess.com' }).tap();
  await p.getByRole('heading', { name: 'Chess.com', exact: true }).waitFor();
  await back('Aujourd’hui');

  const latest = await p.evaluate(async () => {
    const now = Date.now();
    const game = (rating, date, timeClass) => ({
      source: 'chesscom', date, myColor: 'w',
      startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      uci: ['e2e4'], san: ['e4'], result: '0-1', score: 0, termination: 'Abandon',
      ext: { site: 'chess.com', timeClass, me: { name: 'Moi', rating }, opp: { name: 'Adversaire' } },
    });
    const [_, id] = await window.__db.games.bulkAdd([
      game(470, now - 35 * 86400000, 'rapid'),
      game(490, now - 2000, 'rapid'),
      game(1_900, now, 'blitz'),
    ], { allKeys: true });
    return { id, date: new Date(now - 2000).toISOString() };
  });
  await rapid.getByTestId('rapid-rating').filter({ hasText: /^490$/ }).waitFor();
  assert(await rapid.locator('time').getAttribute('datetime') === latest.date
    // P2-16 : l'évolution affiche l'âge réel de la partie de comparaison (ici 35 jours), plus « 30 jours » fixe.
    && (await rapid.getByTestId('rapid-change').innerText()).includes('+20 sur 35 jours')
    && (await rapid.getByTestId('rapid-next').innerText()).includes('10 points avant 500')
    && await rapid.getByRole('progressbar').count() === 0,
  'sous 500 : dernier Rapid (Blitz ignoré), date de la partie, +20 sur 35 jours (âge réel) et 10 points restants sans barre');
  assert((await rapid.locator('.up-next').innerText()).replace(/\s+/g, ' ').includes('500 prochain palier')
    && await rapid.locator('.reached, .rapid-dot svg').count() === 0, 'à 490 : 500 est le prochain palier, aucune coche');

  const updateRating = (rating) => p.evaluate(({ id, rating }) => window.__db.games.update(id, { 'ext.me.rating': rating }), { id: latest.id, rating });
  await updateRating(650);
  const bar = rapid.getByRole('progressbar');
  await bar.waitFor();
  assert(await bar.getAttribute('value') === '0.5'
    && (await rapid.getByTestId('rapid-next').innerText()).includes('150 points avant 800'),
  'entre 500 et 800 : barre à 0,5 et 150 points restants');
  assert((await rapid.locator('.reached').innerText()).replace(/\s+/g, ' ').includes('500 atteint')
    && await rapid.locator('.reached .rapid-dot svg').count() === 1
    && (await rapid.locator('.up-next').innerText()).replace(/\s+/g, ' ').includes('800 prochain palier')
    && await rapid.locator('.up-next .rapid-dot svg').count() === 0, 'à 650 : 500 coché, 800 prochain palier');

  await p.setViewportSize({ width: 1180, height: 820 });
  const heights = await p.locator('.today-overview > .today-panel').evaluateAll((panels) => panels.map((panel) => panel.getBoundingClientRect().height));
  assert(heights.length === 3 && heights[0] < heights[1] && heights[2] < heights[1], 'Aujourd’hui paysage : chaque carte garde sa hauteur de contenu');
  await p.setViewportSize({ width: 390, height: 844 });

  await updateRating(1_810);
  await rapid.getByTestId('rapid-next').filter({ hasText: 'Tous les paliers sont atteints.' }).waitFor();
  assert(await rapid.locator('.reached').count() === 6 && await bar.count() === 0,
    'au-dessus de 1 800 : six paliers atteints et aucune barre restante');
  assert(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
