// 3 jeux × 5 formats × 2 orientations : centrage, taille sur 64 cases, rognage des repères et recouvrement des pixels peints.
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:4173/sparring-echecs/';
const assert = (c, m) => { if (!c) throw new Error('ÉCHEC: ' + m); console.log('ok -', m); };
const COORD = '.board-wrap [data-square] > span > span';

async function glyphMask(p) {
  const maskStyle = await p.addStyleTag({ content: `
    html, body { background: black !important; }
    body * { visibility: hidden !important; }
    .board-wrap, .board-wrap * { background: none !important; box-shadow: none !important; }
    .board-wrap { background: black !important; visibility: visible !important; }
    .board-wrap [style*="grid-template-columns"] { overflow: visible !important; }
    ${COORD} { color: white !important; text-shadow: none !important; visibility: visible !important; }` });
  try {
    return (await p.screenshot({ animations: 'disabled' })).toString('base64');
  } finally {
    await maskStyle.evaluate((el) => el.remove());
  }
}

async function measure(p, set) {
  await p.evaluate(() => document.fonts.ready);
  const mask = await glyphMask(p);
  return p.evaluate(async ({ set, mask, selector }) => {
    const board = document.querySelector('.board-wrap');
    const squares = [...board.querySelectorAll('[data-square]')];
    const ref = board.querySelector('img.piece-img');
    const base = ref.src.replace(/[wb][KQRBNP]\.svg$/, '');
    const codes = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];
    const images = await Promise.all(codes.map(async (code) => {
      const img = new Image();
      img.src = base + code + '.svg';
      await img.decode();
      return { img, code };
    }));

    // On mesure chaque SVG dans la boîte de pièce réelle sur chacune des 64 cases, y compris les cases vides.
    const squareRects = squares.map((sq) => sq.getBoundingClientRect());
    const slots = squares.map((sq) => sq.lastElementChild);
    const originals = [...board.querySelectorAll('[data-piece]')];
    const probes = slots.map(() => {
      const slot = ref.parentElement.cloneNode();
      slot.removeAttribute('id');
      slot.append(ref.cloneNode());
      return slot;
    });
    const geometry = new Map();
    let maxSpread = 0, maxSizeError = 0, maxCenterError = 0;
    try {
      originals.forEach((el) => { el.hidden = true; });
      slots.forEach((slot, i) => slot.append(probes[i]));
      for (const { code, img } of images) {
        probes.forEach((probe) => { probe.dataset.piece = code; probe.firstChild.src = img.src; });
        const rects = probes.map((probe) => probe.firstChild.getBoundingClientRect());
        geometry.set(code, rects);
        for (const key of ['width', 'height']) {
          const sizes = rects.map((r) => r[key]);
          maxSpread = Math.max(maxSpread, Math.max(...sizes) - Math.min(...sizes));
        }
        rects.forEach((r, i) => {
          const sq = squareRects[i];
          const size = Math.min(sq.width * .88, sq.width - 8);
          maxSizeError = Math.max(maxSizeError, Math.abs(r.width - size), Math.abs(r.height - size));
          maxCenterError = Math.max(maxCenterError,
            Math.abs(r.left + r.width / 2 - (sq.left + sq.width / 2)),
            Math.abs(r.top + r.height / 2 - (sq.top + sq.height / 2)));
        });
      }
    } finally {
      probes.forEach((probe) => probe.remove());
      originals.forEach((el) => { el.hidden = false; });
    }

    const maskImage = new Image();
    maskImage.src = 'data:image/png;base64,' + mask;
    await maskImage.decode();
    const glyphCanvas = document.createElement('canvas');
    glyphCanvas.width = maskImage.width;
    glyphCanvas.height = maskImage.height;
    const glyphs = glyphCanvas.getContext('2d', { willReadFrequently: true });
    glyphs.drawImage(maskImage, 0, 0);
    const scale = devicePixelRatio;
    const pieceCanvas = document.createElement('canvas');
    const pieces = pieceCanvas.getContext('2d', { willReadFrequently: true });

    // On garde le relevé sous le rectangle du repère, et on distingue les pixels qui recouvrent vraiment un glyphe.
    let checked = 0, underBounds = 0;
    const overlaps = [];
    const clipped = [];
    const br = board.getBoundingClientRect();
    const rad = parseFloat(getComputedStyle(board).borderTopLeftRadius);
    const inside = (x, y) => {
      const dx = Math.min(x - br.left, br.right - x), dy = Math.min(y - br.top, br.bottom - y);
      if (dx < 0 || dy < 0) return false;
      return dx >= rad || dy >= rad || (rad - dx) ** 2 + (rad - dy) ** 2 <= rad ** 2;
    };
    const labels = [...board.querySelectorAll(selector)];
    const fonts = [];
    let transparent = true;
    for (const label of labels) {
      const sq = label.closest('[data-square]');
      const index = squares.indexOf(sq);
      const style = getComputedStyle(label);
      fonts.push(parseFloat(style.fontSize));
      transparent &&= style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none';
      const range = document.createRange();
      range.selectNodeContents(label);
      const text = range.getBoundingClientRect(), box = label.getBoundingClientRect();
      const lr = {
        left: Math.min(text.left, box.left), right: Math.max(text.right, box.right),
        top: Math.min(text.top, box.top), bottom: Math.max(text.bottom, box.bottom),
      };
      const glyphX = Math.floor(lr.left * scale), glyphY = Math.floor(lr.top * scale);
      const glyphW = Math.ceil(lr.right * scale) - glyphX, glyphH = Math.ceil(lr.bottom * scale) - glyphY;
      const ink = glyphs.getImageData(glyphX, glyphY, glyphW, glyphH).data;
      const outside = ink.some((v, i) => {
        if (i % 4 !== 0 || v <= 24) return false;
        const pixel = i / 4;
        return !inside((glyphX + pixel % glyphW + .5) / scale, (glyphY + Math.floor(pixel / glyphW) + .5) / scale);
      });
      if (outside || !ink.some((v, i) => i % 4 === 0 && v > 24)) {
        clipped.push(sq.dataset.square + ':' + label.textContent);
      }
      for (const { img, code } of images) {
        checked++;
        const ir = geometry.get(code)[index];
        const left = Math.max(lr.left, ir.left), top = Math.max(lr.top, ir.top);
        const right = Math.min(lr.right, ir.right), bottom = Math.min(lr.bottom, ir.bottom);
        if (right <= left || bottom <= top) continue;
        const x = Math.floor(left * scale), y = Math.floor(top * scale);
        const w = Math.ceil(right * scale) - x, h = Math.ceil(bottom * scale) - y;
        pieceCanvas.width = w;
        pieceCanvas.height = h;
        pieces.setTransform(scale, 0, 0, scale, -x, -y);
        pieces.drawImage(img, ir.left, ir.top, ir.width, ir.height);
        const piece = pieces.getImageData(0, 0, w, h).data;
        const glyph = glyphs.getImageData(x, y, w, h).data;
        let common = 0;
        for (let i = 0; i < piece.length; i += 4) {
          if (piece[i + 3] <= 24) continue;
          underBounds++;
          if (glyph[i] > 24) common++;
        }
        if (common) overlaps.push({ code, square: sq.dataset.square, label: label.textContent, common });
      }
    }
    return {
      checked, underBounds, overlaps, clipped, rad, width: br.width, transparent,
      minFont: Math.min(...fonts), maxFont: Math.max(...fonts), correctSet: base.includes('/' + set + '/'),
      rectangles: geometry.size * squares.length, maxSpread, maxSizeError, maxCenterError,
    };
  }, { set, mask, selector: COORD });
}

(async () => {
  const b = await chromium.launch();
  const errors = [];
  const DEVS = [['iPhone SE', devices['iPhone SE']], ['iPhone 13', { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } }],
    ['iPhone 13 paysage', devices['iPhone 13 landscape']],
    ['iPad paysage', { ...devices['iPad (gen 7) landscape'], viewport: { width: 1180, height: 820 } }],
    ['iPad portrait', { ...devices['iPad (gen 7)'], viewport: { width: 820, height: 1180 } }]];
  try {
    for (const [dname, dev] of DEVS) {
      const ctx = await b.newContext({ ...dev, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(URL);
      await p.getByRole('heading', { name: 'Sparring Échecs' }).waitFor();
      for (const set of ['relief', 'merida', 'maestro']) {
        await p.evaluate((s) => window.__db.meta.put({ key: 'pieces', value: s }), set);
        await p.goto(URL);
        await p.reload();
        // Drill Anglaise (Blancs), puis système …c5/…g6 (Noirs).
        for (const [route, side] of [['#/revise/english', 'Blancs'], ['#/revise/g6-system', 'Noirs']]) {
          await p.goto(URL + route);
          await p.getByText(/Joue le coup de ton répertoire/).waitFor({ timeout: 60000 });
          await p.locator(`.board-wrap img.piece-img[data-set="${set}"]`).first().waitFor();
          const name = `${dname}, ${set}, côté ${side}`;
          const actualOff = await p.locator('.board-wrap img.piece-img').evaluateAll((imgs) => Math.max(...imgs.map((img) => {
            const a = img.getBoundingClientRect(), q = img.closest('[data-square]').getBoundingClientRect();
            return Math.max(Math.abs(a.left + a.width / 2 - (q.left + q.width / 2)), Math.abs(a.top + a.height / 2 - (q.top + q.height / 2)));
          })));
          assert(actualOff < .5, `${name} · pièces de la position centrées`);
          const r = await measure(p, set);
          assert(r.rectangles === 64 * 12 && r.maxSpread < .05 && r.maxSizeError < .05 && r.maxCenterError < .5,
            `${name} · ${r.rectangles} rectangles, écart de taille ${r.maxSpread.toFixed(3)} px, réserve uniforme de 8 px`);
          assert(r.correctSet && r.checked === 16 * 12 && r.clipped.length === 0 && r.rad > 0
            && r.minFont >= (r.width < 300 ? 8 : 9.5) && r.maxFont <= 12 && r.transparent,
          `${name} · 16 repères de ${r.minFont.toFixed(1)} à ${r.maxFont.toFixed(1)} px, fond transparent, aucun rognage ${r.clipped.join(', ')}`);
          // Critère d'avant P2-03 (aucun pixel de pièce dans le rectangle du repère) rétabli sur iPad (plateau ≥ 700 px), où il
          // tient encore. Sur téléphone, les pièces à 88 % de la case (P2-04) laissent quelques pixels d'anticrénelage dans
          // ce rectangle sans toucher les glyphes : on y contrôle les recouvrements réels des glyphes (P2-06).
          assert(r.overlaps.length === 0 && (r.width < 700 || r.underBounds === 0),
            `${name} · plateau ${r.width.toFixed(1)} px, recouvrements réels ${JSON.stringify(r.overlaps)} (${r.underBounds} pixels sous les rectangles${r.width >= 700 ? ', 0 exigé sur iPad' : ''})`);
          if (dname === 'iPad paysage' && side === 'Blancs') {
            const box = await p.locator('[data-square="a1"]').boundingBox();
            await p.screenshot({ path: `${OUT}/coords-${set}.png`, clip: { x: box.x, y: box.y - 3 * box.height, width: 4 * box.width, height: 4 * box.height } });
          }
        }
      }
      await ctx.close();
    }
    assert(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  } finally {
    await b.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
