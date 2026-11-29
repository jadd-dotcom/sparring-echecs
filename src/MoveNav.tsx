// Navigation dans les coups (lecture seule) : début, précédent, suivant, position actuelle (clignote quand l'adversaire a joué).
import { fig } from './lib/notation';
import type { MoveNavState } from './useMoveNav';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from './icons';

export function NavBar({ nav, label = 'Maia a joué' }: { nav: MoveNavState; label?: string }) {
  return (
    <div className="nav row movenav">
      <button aria-label="Début" onClick={() => nav.goTo(0)}><ChevronsLeft aria-hidden /></button>
      <button aria-label="Coup précédent" onClick={() => nav.goTo(nav.at - 1)}><ChevronLeft aria-hidden /></button>
      <button aria-label="Coup suivant" onClick={() => nav.goTo(nav.at + 1)}><ChevronRight aria-hidden /></button>
      <button aria-label="Position actuelle" className={nav.pending ? 'blink primary' : ''} onClick={nav.toLive}>
        <ChevronsRight aria-hidden />{nav.pending ? ` ${label}` : ''}
      </button>
    </div>
  );
}

/** Bandeau au-dessus de l'échiquier pendant la navigation. */
export function NavBanner({ nav }: { nav: MoveNavState }) {
  if (nav.live) return null;
  const n = nav.at;
  return (
    <div className="nav-banner" role="status">
      {n === 0 ? 'Tu revois la position de départ' : `Tu revois le coup ${Math.ceil(n / 2)}${n % 2 ? '' : '…'}`} — touche <ChevronsRight aria-hidden className="ico sm" /> pour revenir
    </div>
  );
}

/** Liste des coups cliquable (un bouton par demi-coup). */
export function MoveList({ san, at, onPick, firstPly = 0, aroundCurrent = false }: {
  san: string[]; at: number; onPick: (n: number) => void; firstPly?: number; aroundCurrent?: boolean;
}) {
  const className = aroundCurrent ? 'moves card game-moves' : 'moves card';
  if (!san.length) return <div className={className}><span className="muted">Aucun coup joué</span></div>;
  const moves = san.map((s, i) => {
    const ply = firstPly + i;
    return (
      <button key={i} className={`mv ${i + 1 === at ? 'active' : ''}`} aria-current={aroundCurrent && i + 1 === at ? 'true' : undefined} onClick={() => onPick(i + 1)}>
        {ply % 2 === 0 ? `${ply / 2 + 1}.` : i === 0 ? `${Math.floor(ply / 2) + 1}…` : ''}{fig(s)}
      </button>
    );
  });
  return (
    <div className={`${className} grid`}>
      {aroundCurrent ? (
        <>
          {at > 0 && <div key={`past-${at}`} className="moves-past"><div>{moves.slice(0, at - 1)}</div></div>}
          {moves[at - 1]}
          <div key={`future-${at}`} className="moves-future"><div>{moves.slice(at)}</div></div>
        </>
      ) : moves}
    </div>
  );
}
