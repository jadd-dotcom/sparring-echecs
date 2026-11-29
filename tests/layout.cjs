// Mise en page : sur iPhone portrait, iPad portrait et iPad paysage, chaque écran avec un échiquier tient dans l'écran
// L'échiquier prend la place disponible et aucune rangée n'est coupée ou masquée. En portrait, les
// écrans dont le panneau serait trop court font défiler le document.
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const assert = (c, m) => { if (!c) throw new Error('ÉCHEC: ' + m); console.log('ok -', m); };
const DEVS = [
  ['iPhone portrait', devices['iPhone 13'], { width: 390, height: 844 }],
  ['iPad portrait', devices['iPad (gen 7)'], { width: 820, height: 1180 }],
  ['iPad paysage', devices['iPad (gen 7) landscape'], { width: 1180, height: 820 }],
];

(async () => {
  const b = await chromium.launch();
  const errors = [];
  for (const [dname, dev, viewport] of DEVS) {
    const ctx = await b.newContext({ ...dev, viewport, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/api.chess.com/**', (route) => route.abort());
    await p.goto(URL);
    await p.getByRole('heading', { name: 'Sparring Échecs' }).waitFor();
    // Une partie analysée (avec une gaffe) : revue, carte de révision, commentaire.
    const id = await p.evaluate(() => window.__db.games.add({
      source: 'app', date: Date.now(), myColor: 'w', startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      uci: ['e2e4', 'd7d5', 'd1g4', 'c8g4'], san: ['e4', 'd5', 'Qg4', 'Bxg4'], result: '0-1', score: 0, termination: 'Abandon',
      ratingBefore: 900, ratingAfter: 870, botElo: 950,
    }));
    await p.goto(URL + '#/review/' + id);
    await p.locator('table.classes').waitFor({ timeout: 180000 });
    await p.evaluate(() => window.__db.cards.filter((c) => c.kind !== 'drill').modify({ due: '2000-01-01' }));
    await p.evaluate((gameId) => window.__db.cards.add({
      kind: 'threat', gameId, source: 'app', myColor: 'w',
      fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2',
      prevFen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
      lastMoveUci: 'd7d5', threatUci: 'd5e4', threatSan: 'dxe4', threatLine: ['dxe4'],
      bestUci: 'e4d5', bestSan: 'exd5', playedUci: 'd1g4', playedSan: 'Qg4',
      wpBefore: 50, drop: 20, severity: 'mistake', step: 0, due: '2000-01-02', createdAt: Date.now(), attempts: [],
    }), id);
    // Maîtrise : niveaux 1a à 1d validés (le 1e, au clavier, est alors ouvert).
    await p.evaluate(async () => {
      const m = await window.__db.meta.get('boardProgress');
      const prog = m?.value ?? { levels: {}, chapters: {} };
      for (const id of ['1a', '1b', '1c', '1d']) prog.levels[id] = { passes: 3, attempts: 3, validated: true, best: 'test' };
      await window.__db.meta.put({ key: 'boardProgress', value: prog });
    });

    const pages = [
      ['leçon', '#/lesson/english', '.board-wrap', '.nav button'],
      ['leçon (bloc f7)', '#/lesson/g6-system/f7', '.board-wrap', '.nav button'],
      ['partie', '#/play', '.board-wrap', '.nav button, .side-col > .actions button'],
      ['revue', '#/review/' + id, '.board-wrap', '.nav button'],
      ['révision (erreur)', '#/revise', '.board-wrap', '[data-testid="instruction"], .side-col .row button'],
      ['menace', '#/revise?menace', '.board-wrap', '[data-testid="instruction"], .side-col .row button'],
      ['drill', '#/revise/english', '.board-wrap'],
      ['commentaire', '#/comment', '.board-wrap'],
      ['Mats (exercice)', '#/mates/kq/play', '.board-wrap', '.nav button'],
      ['Mats (leçon)', '#/mates/kq/lesson', '.board-wrap', '.nav button'],
      ['Maîtrise (cases)', '#/board/ex/1a/practice', '.tapboard'],
      ['Maîtrise (clavier)', '#/board/ex/1e/practice', '.tapboard'],
      ['répertoire', '#/repertoire/english', '.board-wrap'],
      ['jouer les lignes', '#/lines/london', '.board-wrap', '[data-testid="lines-prompt"]'],
      ['carrefours', '#/crossroads/london-def', '.board-wrap', '[data-testid="cross-choice"]'],
      ['pièges (leçon)', '#/traps/legal', '.board-wrap', '[data-testid="trap-defend"], [data-testid="trap-punish"]'],
      ['pièges (exercice)', '#/traps/legal/defend', '.board-wrap', '[data-testid="trap-prompt"], .side-col .row button'],
      ['examen', '#/exam/english', '.board-wrap', '.side-col h2'],
      ...(viewport.width >= 820 ? [
        ['explorer', '#/review/' + id, '.board-wrap', '.nav button'],
        ['rejouer de tête', '#/board/replay', '.board-wrap', '.side-col button'],
        ['partie à l’aveugle', '#/board/blind', '.board-wrap', '.board-col > .row button'],
        ['révision de mat', '#/revise', '.board-wrap', '.nav button'],
      ] : []),
    ];
    for (const [name, hash, sel, controls] of pages) {
      if (name === 'révision de mat') {
        await p.evaluate(async () => {
          await window.__db.cards.toCollection().modify({ due: '2099-01-01' });
          await window.__db.cards.add({
            kind: 'mate', mateLevel: 'kq', minMoves: 1, gameId: 0, source: 'app',
            fen: '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1', myColor: 'w',
            playedUci: '', playedSan: '', bestUci: '', bestSan: '', wpBefore: 50, drop: 0,
            severity: 'mistake', step: 0, due: '1900-01-01', createdAt: Date.now(), attempts: [],
          });
        });
      }
      await p.goto(URL + '#/stats'); await p.goto(URL + hash);
      if (name === 'explorer') await p.getByTestId('explore-btn').tap();
      if (name === 'rejouer de tête') await p.getByRole('button', { name: /Le mat du lion/ }).tap();
      if (name === 'partie à l’aveugle') await p.getByRole('button', { name: 'Commencer la partie' }).tap();
      await p.locator(sel).first().waitFor({ timeout: 60000 });
      if (controls) await p.locator(controls).first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main').scrollTop = 0; });
      const r = await p.evaluate(({ sel, controls }) => {
        const se = document.scrollingElement;
        const main = document.querySelector('main');
        const mainStyle = getComputedStyle(main);
        const shell = document.querySelector(sel);
        const board = shell.getBoundingClientRect();
        const fit = shell.parentElement.getBoundingClientRect();
        const sqs = [...shell.querySelectorAll('[data-square]')].map((e) => ({ e, r: e.getBoundingClientRect() }));
        const top = Math.min(...sqs.map((x) => x.r.top));
        const row = sqs.filter((x) => Math.abs(x.r.top - top) < 2);
        const covered = row.filter((x) => {
          const hit = document.elementFromPoint(x.r.left + x.r.width / 2, x.r.top + Math.min(6, x.r.height / 4));
          return !hit || !hit.closest(sel);
        }).length;
        const edgesCovered = [board.left + 1, board.right - 1].filter((x) =>
          !document.elementFromPoint(x, board.top + board.height / 2)?.closest(sel)).length;
        const panel = document.querySelector('.side-col, .board-ex > .prompt');
        const side = panel && getComputedStyle(panel).display === 'contents' ? document.querySelector('.game-history') : panel;
        const sr = side?.getBoundingClientRect();
        const scrollPanel = document.querySelector('.side-col, .board-responses');
        const pieces = [...document.querySelectorAll(sel + ' img.piece-img')];
        const piece = (pieces.find((img) => !['a8', 'h1'].includes(img.closest('[data-square]').dataset.square)) ?? pieces[0])
          ?.getBoundingClientRect().width ?? null;
        const controlsShown = controls ? [...document.querySelectorAll(controls)].map((el) => {
          const r = el.getBoundingClientRect();
          const ancestor = el.closest('.side-col');
          const clip = ancestor && /^(auto|scroll|hidden|clip)$/.test(getComputedStyle(ancestor).overflowY)
            ? ancestor.getBoundingClientRect() : null;
          const visible = r.top >= (clip?.top ?? 0) - .5 && r.bottom <= Math.min(clip?.bottom ?? innerHeight, innerHeight) + .5
            && r.left >= 0 && r.right <= innerWidth;
          return { text: el.getAttribute('aria-label') ?? el.textContent.trim(), visible };
        }) : [];
        return {
          over: se.scrollHeight - innerHeight, h: innerHeight, w: innerWidth,
          top: board.top, bottom: board.bottom, left: board.left, right: board.right, size: board.width,
          rowN: row.length, covered, edgesCovered, sideTop: sr ? Math.round(sr.top) : null, sideH: sr ? Math.round(sr.height) : null,
          cell: sqs[0]?.r.width, piece, controls: controlsShown,
          detailScroll: scrollPanel ? scrollPanel.scrollHeight - scrollPanel.clientHeight : null,
          panelHeight: scrollPanel?.clientHeight ?? null,
          panelOverflow: scrollPanel ? getComputedStyle(scrollPanel).overflowY : null,
          contentWidth: main.clientWidth - parseFloat(mainStyle.paddingLeft) - parseFloat(mainStyle.paddingRight),
          sideLeft: sr?.left, availableSize: Math.min(fit.width, fit.height),
          mainScroll: main.scrollHeight - main.clientHeight,
          pageScroll: innerWidth < innerHeight && !!document.querySelector('.game-play, .game-review, .explorer, .mate-review'),
          heightPriority: !!document.querySelector('.game-play, .game-review, .explorer, .blind-play, .mate-review'),
        };
      }, { sel, controls });
      console.log('mesure', JSON.stringify({ name, ...r }));
      assert((r.pageScroll || r.over <= 1) && r.top >= 0 && r.bottom <= r.h + 0.5 && r.left >= -0.5 && r.right <= r.w + 0.5 && r.rowN === 8 && r.covered === 0 && r.edgesCovered === 0
        && (r.sideTop === null || r.sideTop < r.h - 40),
        `${dname} · ${name} : tient dans l’écran (dépassement ${r.over} px), échiquier ${r.size} px entier (haut ${Math.round(r.top)}, bas ${Math.round(r.bottom)}/${r.h}), rangée du haut visible (${r.rowN - r.covered}/8)${r.sideTop !== null ? `, texte visible dès ${r.sideTop} px` : ''}`);
      if (sel === '.board-wrap') {
        const fillsContent = Math.abs(r.contentWidth - r.size) < 1 && (r.w < 800 || r.size / r.w >= .94);
        const fillsColumn = r.sideLeft >= r.right && Math.abs(r.size - r.availableSize) < 1;
        assert(r.w < r.h ? fillsContent : fillsColumn, `${dname} · ${name} : largeur du contenu en portrait, hauteur disponible en deux colonnes en paysage`);
        if (r.w > r.h && r.heightPriority) {
          assert(r.size >= r.h * .84, `${dname} · ${name} : plateau seul à gauche sur au moins 84 % de la hauteur`);
        }
        assert(r.mainScroll <= 1, `${dname} · ${name} : le conteneur principal ne défile pas`);
        if (r.w === 820 && r.detailScroll > 1 && /^(auto|scroll)$/.test(r.panelOverflow)) {
          assert(r.panelHeight >= 200, `${dname} · ${name} : panneau défilant d’au moins 200 px`);
        }
        const hidden = r.controls.filter((c) => !c.visible).map((c) => c.text);
        assert(hidden.length === 0, `${dname} · ${name} : commandes et consigne visibles ${hidden.join(', ')}`);
      } else if (r.w < r.h) {
        assert(r.size >= r.contentWidth - 1, `${dname} · ${name} : plateau tactile à la largeur du contenu`);
        assert(r.mainScroll <= 1, `${dname} · ${name} : seules les réponses défilent`);
      }
      if (['leçon', 'partie', 'revue', 'révision (erreur)'].includes(name)) {
        await p.screenshot({ path: `${OUT}/layout-${dname.replace(/ /g, '-')}-${name}.jpg`, type: 'jpeg', quality: 80 });
      }
    }
    await ctx.close();
  }
  assert(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
