// Bilan de fin de révision (P2-16) : chaque carte présentée compte une fois ; une carte passée après un essai raté compte
// « à retravailler » ; une carte passée sans essai apparaît à part.
import { describe, expect, it } from 'vitest';
import { skipOutcome, tallyOutcomes, tallyText, type CardOutcome } from './reviseTally';

const total = (t: { ok: number; ko: number; skipped: number }) => t.ok + t.ko + t.skipped;

describe('bilan de fin de révision', () => {
  it('séance sans carte passée : justes et à retravailler, sans mention « passée »', () => {
    const t = tallyOutcomes(['ok', 'ko', 'ok', 'ok', 'ko']);
    expect(t).toEqual({ ok: 3, ko: 2, skipped: 0, presented: 5 });
    expect(tallyText(t)).toBe('3 justes · 2 à retravailler');
  });
  it('carte passée sans essai : comptée à part (« 1 passée »)', () => {
    const t = tallyOutcomes(['ok', skipOutcome(false), 'ko']);
    expect(t).toEqual({ ok: 1, ko: 1, skipped: 1, presented: 3 });
    expect(tallyText(t)).toBe('1 juste · 1 à retravailler · 1 passée');
  });
  it('carte passée après un essai raté : comptée « à retravailler »', () => {
    const t = tallyOutcomes(['ok', skipOutcome(true)]);
    expect(t).toEqual({ ok: 1, ko: 1, skipped: 0, presented: 2 });
    expect(tallyText(t)).toBe('1 juste · 1 à retravailler');
  });
  it('toutes les cartes passées', () => {
    const t = tallyOutcomes([skipOutcome(false), skipOutcome(false), skipOutcome(true)]);
    expect(t).toEqual({ ok: 0, ko: 1, skipped: 2, presented: 3 });
    expect(tallyText(t)).toBe('0 juste · 1 à retravailler · 2 passées');
  });
  it('le 29/11 : 15 cartes présentées, dont une passée → le total fait 15', () => {
    const day: CardOutcome[] = [...Array(6).fill('ok'), ...Array(8).fill('ko'), 'skipped'];
    expect(tallyText(tallyOutcomes(day))).toBe('6 justes · 8 à retravailler · 1 passée');
  });
  it('le total est toujours égal au nombre de cartes présentées', () => {
    const kinds: CardOutcome[] = ['ok', 'ko', 'skipped', 'skipped-after-fail'];
    for (let n = 0; n < 40; n++) {
      const xs = Array.from({ length: n }, (_, i) => kinds[(i * 7 + n) % 4]);
      const t = tallyOutcomes(xs);
      expect(total(t)).toBe(t.presented);
      expect(t.presented).toBe(n);
    }
  });
});
