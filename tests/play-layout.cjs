// Mesures de l’écran de partie prêt à jouer, avant tout défilement.
const { chromium, devices } = require('playwright');
const { Chess } = require('chess.js');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const START = new Chess().fen();
const assert = (ok, label) => { if (!ok) throw new Error('ÉCHEC: ' + label); console.log('ok -', label); };
const FORMATS = [
  ['iphone', devices['iPhone 13'], 390, 844],
  ['ipad', devices['iPad (gen 7)'], 820, 1180],
  ['paysage', devices['iPad (gen 7) landscape'], 1180, 820],
];

function sixtyMoves() {
  const chess = new Chess();
  chess.move('c4');
  let seed = 12;
  while (chess.history().length < 120) {
    const moves = chess.moves({ verbose: true });
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const offset = seed % moves.length;
    const candidates = [...moves.slice(offset), ...moves.slice(0, offset)];
    const next = candidates.find((move) => {
      chess.move(move);
      const continues = !chess.isGameOver();
      chess.undo();
      return continues;
    });
    if (!next) throw new Error('La partie d’essai s’est terminée trop tôt');
    chess.move(next);
  }
  return chess.history({ verbose: true }).map((move) => move.from + move.to + (move.promotion ?? ''));
}

const theme = {
  uci: ['d2d4', 'd7d5', 'b1c3', 'g8f6', 'c1f4'],
  myColor: 'b', openingId: 'london-def', unrated: true,
};
const CASES = [
  ['comptee', { uci: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], myColor: 'w' }],
  ['theme', theme],
  ['navigation', theme],
  ['60-coups', { uci: sixtyMoves(), myColor: 'w', openingId: 'english', unrated: true }],
];

async function snapshot(page) {
  return page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect();
    function visible(el, r) {
      let top = 0, bottom = innerHeight;
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        if (getComputedStyle(parent).display === 'contents') continue;
        if (/^(auto|scroll|hidden|clip)$/.test(getComputedStyle(parent).overflowY)) {
          const clip = rect(parent);
          top = Math.max(top, clip.top);
          bottom = Math.min(bottom, clip.bottom);
        }
      }
      return r.height > 0 && r.top >= top - .5 && r.bottom <= bottom + .5
        && r.left >= -.5 && r.right <= innerWidth + .5;
    }
    function rows(selector) {
      return [...document.querySelectorAll(selector)].map((el) => {
        const r = rect(el);
        return { x: r.x, y: r.y, w: r.width, h: r.height, visible: visible(el, r) };
      }).filter((r) => r.h > 0);
    }
    const history = document.querySelector('.moves');
    const board = document.querySelector('.board-wrap');
    const active = history.querySelector('.active');
    return {
      retour: rows('.topbar button'),
      contexte: rows('.theme-line'),
      maia: rows('.game-heading .player-line'),
      dernierCoup: rows('.game-heading .last-move'),
      navigation: rows('.nav-banner'),
      plateau: rows('.board-wrap'),
      joueur: rows('.game-player, .board-col > .player-line:last-child'),
      trait: rows('.game-player > .muted, .board-col > .player-line:last-child > .muted'),
      coups: rows('.moves'),
      fleches: rows('.movenav button'),
      actions: rows('.actions button'),
      titreAssistance: rows('.assist > p'),
      assistance: rows('.assist > .row button'),
      noteAnnulation: rows('.side-col > p'),
      retours: rows('.game-feedback .notice'),
      scrollPage: document.scrollingElement.scrollHeight - innerHeight,
      scrollInterne: [...document.querySelectorAll('.app *')].filter((el) =>
        /^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight - el.clientHeight > 1)
        .map((el) => ({ classe: el.className, hauteur: el.clientHeight })),
      coupsTotal: history.querySelectorAll('.mv').length,
      minCible: Math.min(...[...history.querySelectorAll('.mv')].map((el) => Math.min(rect(el).width, rect(el).height))),
      decalageCoup: active ? Math.abs((rect(active).left + rect(active).right - rect(history).left - rect(history).right) / 2) : null,
      cotePiece: rect(board.querySelector('.piece-img')).width,
    };
  });
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const [device, settings, width, height] of FORMATS) {
      const context = await browser.newContext({ ...settings, viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route('**/api.chess.com/**', (route) => route.abort());
      await page.goto(URL);
      await page.getByTestId('session').waitFor();
      for (const [name, position] of CASES) {
        await page.goto(URL + '#/jouer');
        await page.evaluate(({ position, START }) => window.__db.meta.put({
          key: 'current', value: { startFen: START, rating: 900, botElo: 950, maiaMs: [], startedAt: Date.now(), ...position },
        }), { position, START });
        await page.goto(URL + '#/play');
        await page.getByText('à toi de jouer', { exact: true }).waitFor({ timeout: 120000 });
        await page.evaluate(() => document.fonts.ready);
        if (name === 'navigation') {
          await page.getByRole('button', { name: 'Coup précédent' }).tap();
          await page.getByText(/Tu revois le coup/).waitFor();
        }
        await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main').scrollTop = 0; });
        const m = await snapshot(page);
        console.log('mesure', JSON.stringify({ device, name, ...m }));
        const nav = m.fleches;
        const board = m.plateau[0];
        const isPortrait = width < height;
        const visible = (rows) => rows.length > 0 && rows.every((row) => row.visible);
        const oneRow = (rows) => rows.every((row) => Math.abs(row.y - rows[0].y) < 1);
        assert(visible(m.plateau) && (isPortrait ? board.w === width - 32 : board.w >= height * .84), `${device} · ${name} · plateau entier et à la taille attendue`);
        assert(m.coupsTotal === position.uci.length && m.minCible >= 44, `${device} · ${name} · tous les coups et leurs cibles`);
        assert(m.scrollInterne.every((pane) => pane.hauteur >= 200), `${device} · ${name} · aucune petite zone à défilement vertical`);
        assert(nav.length === 4 && visible(nav) && visible(m.maia) && visible(m.joueur), `${device} · ${name} · joueurs et flèches visibles`);
        assert(visible(m.actions) && oneRow(m.actions) && (!position.unrated || (visible(m.assistance) && oneRow(m.assistance))),
          `${device} · ${name} · une rangée visible pour les actions et une pour l’assistance`);
        assert(oneRow(m.contexte), `${device} · ${name} · thème et statut sur une rangée`);
        assert(name === 'navigation' ? visible(m.navigation) : visible(m.trait), `${device} · ${name} · indication de la position ou du trait`);
        if (isPortrait) {
          assert(Math.abs(nav[0].y - m.coups[0].y) < 4 && m.decalageCoup < 1, `${device} · ${name} · flèches sur la ligne et coup courant centré`);
        } else {
          const rightRows = [m.contexte[0], m.maia[0], m.coups[0], nav[0], m.joueur[0], m.assistance[0], m.actions[0]].filter(Boolean);
          const ordered = rightRows.every((row, i) => row.x >= board.x + board.w && (i === 0 || row.y >= rightRows[i - 1].y));
          assert(m.coups[0].h >= 200 && ordered && m.scrollPage <= 1
            && m.scrollInterne.every((pane) => pane.classe.includes('game-moves')),
          `${device} · ${name} · plateau seul à gauche, rangées ordonnées et seule la liste peut défiler`);
        }
        if ((device === 'ipad' && name !== 'navigation') || (device !== 'ipad' && name === 'theme')) {
          await page.screenshot({ path: `${OUT}/${device}-${name}.jpg`, type: 'jpeg', quality: 80 });
        }
        if (name === 'theme') {
          await page.getByTestId('threat-btn').tap();
          await page.getByTestId('threat-text').waitFor();
          const withAid = await snapshot(page);
          const result = await page.getByTestId('threat-text').boundingBox();
          assert(result.y >= withAid.assistance[0].y + withAid.assistance[0].h
            && (isPortrait ? result.y >= board.y + board.h : result.x >= board.x + board.w)
            && oneRow(withAid.assistance) && visible(withAid.assistance) && visible(withAid.actions)
            && withAid.scrollInterne.every((pane) => pane.hauteur >= 200 && pane.classe.includes('game-moves')),
          `${device} · le résultat de l’aide laisse le plateau et les boutons dégagés`);
          if (device === 'ipad') {
            await page.getByRole('button', { name: /Proposer nulle/ }).tap();
            await page.getByRole('status').filter({ hasText: 'Maia refuse : trop tôt dans la partie.' }).waitFor();
            const withNotice = await snapshot(page);
            const notice = withNotice.retours[0];
            assert(visible(withNotice.retours) && notice.x >= m.retour[0].x + m.retour[0].w
              && notice.y + notice.h <= board.y
              && ['plateau', 'actions', 'assistance'].every((key) => JSON.stringify(withNotice[key]) === JSON.stringify(withAid[key])),
            'iPad portrait · refus de nulle visible à côté du retour, plateau et commandes à la même place');
          }
        }
        if (isPortrait && name === '60-coups') {
          await page.locator('.moves .mv').nth(59).tap();
          const reviewed = await snapshot(page);
          assert(reviewed.decalageCoup < 1 && reviewed.coupsTotal === 120, `${device} · un coup ancien reste touchable et se centre`);
        }
      }
      await context.close();
    }
    assert(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
