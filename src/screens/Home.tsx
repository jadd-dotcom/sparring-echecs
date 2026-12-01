// « Aujourd'hui » : niveau, objectif (carte compacte), « Ta séance du jour » en 5 étapes avec durée et coche, un seul
// gros bouton « Continuer : <étape suivante> » ; liens vers les erreurs à commenter et une partie libre. Réglages :
// roue dentée en haut. Quand rien n'est à revoir, on cherche discrètement de nouvelles cartes « Lis la menace ».
import { useEffect, useState } from 'react';
import { go } from '../router';
import { isOfflineReady, waitOfflineReady } from '../offline';
import { Check, CircleCheck, Clock, MessageCircleQuestion, Play, Download, Settings, Flame, Swords, TriangleAlert, Layers, ChevronRight } from '../icons';
import GoalCard from '../GoalCard';
import { loadToday, startStep, type TodayData } from '../sessionService';
import { fillThreatCards } from '../threatService';
import { reviseAllowanceLeft } from '../openings';
import type { StepState } from '../lib/dailyPlan';
import RapidProgressCard from './RapidProgressCard';

const STEP_ICON = {
  warmup: Flame,
  trap: Swords,
  threat: TriangleAlert,
  revise: Layers,
  game: Play,
};

/** Où mène chaque étape de la séance. */
function openStep(s: StepState, d: TodayData) {
  startStep(s.id);
  switch (s.id) {
    case 'warmup': go({ name: 'board', view: 'warmup' }); break;
    case 'trap': if (d.trapId) go({ name: 'traps', id: d.trapId, mode: 'defend' }); break;
    case 'threat': go({ name: 'revise', only: 'threat' }); break;
    case 'revise': go({ name: 'revise' }); break;
    case 'game': go({ name: 'play' }); break;
  }
}

export default function Home() {
  const [d, setD] = useState<TodayData | null>(null);
  const [offline, setOffline] = useState<string>(isOfflineReady() ? 'ready' : '');
  useEffect(() => {
    let alive = true;
    (async () => {
      const t = await loadToday();
      if (!alive) return;
      setD(t);
      // Rien à revoir et pas de partie en cours : nouvelles cartes « Lis la menace » (au plus 5 par jour).
      if (t.reviseLeft === 0 && !t.inProgress) {
        reviseAllowanceLeft().then((left) => (left > 0 ? fillThreatCards({ maxChecks: 8, maxNew: left }) : []))
          .then(async (made) => { if (made.length && alive) setD(await loadToday()); }).catch(() => {});
      }
      if (!isOfflineReady()) {
        const ok = await waitOfflineReady((b, tt) => alive && setOffline(`${Math.round((100 * b) / tt)} %`));
        if (alive) setOffline(ok ? 'ready' : '');
      }
    })();
    return () => { alive = false; };
  }, []);
  if (!d) return null;
  const doneN = d.steps.filter((s) => s.done).length;
  const totalMin = d.steps.filter((s) => !s.done).reduce((t, s) => t + s.minutes, 0);
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="home today">
      <header className="today-top">
        <div>
          <p className="today-brand">Sparring Échecs</p>
          <h1 className="sobre-title" aria-label="Aujourd’hui — Sparring Échecs">Aujourd’hui</h1>
          <p className="muted today-date">{date}</p>
        </div>
        <div className="today-tools">
          <span className="level-chip" data-testid="level-chip" title="Ton niveau estimé · Maia jouera à ce niveau">
            <span className="level-chip-label">Niveau interne</span>
            <span>{Math.round(d.rating)} · Maia {Math.round(d.bot)}</span>
          </span>
          <button className="icon-btn today-settings" aria-label="Réglages" onClick={() => go({ name: 'settings' })}><Settings aria-hidden /></button>
        </div>
      </header>

      <div className="today-overview">
        <section className="card flat today-panel today-next" aria-labelledby="today-next-title">
          <h2 id="today-next-title" className="today-panel-label">Prochaine étape</h2>
          {d.next ? <>
            <p className="today-next-name" data-testid="next-step-name">{d.next.label}</p>
            <p className="muted small">{d.next.detail}</p>
            <button className="primary main-action" data-testid="continue" aria-label={`Continuer : ${d.next.label}`} onClick={() => openStep(d.next!, d)}>
              Continuer <ChevronRight aria-hidden className="ico" />
            </button>
          </> : <p className="good-text" data-testid="session-done"><CircleCheck aria-hidden className="ico" /> Séance terminée : bravo ! Une partie libre, si tu veux.</p>}
        </section>
        <section className="card flat today-panel today-objective" aria-labelledby="today-objective-title">
          <h2 id="today-objective-title" className="today-panel-label">Objectif en cours</h2>
          <GoalCard compact />
        </section>
        <RapidProgressCard />
      </div>

      <section className="card flat today-panel session" data-testid="session">
        <h2>Ta séance du jour <span className="muted small">({doneN}/5{totalMin ? ` · encore ≈ ${totalMin} min` : ''})</span></h2>
        <ol className="session-steps">
          {d.steps.map((s) => {
            const Icon = STEP_ICON[s.id];
            return <li key={s.id} className={`session-step ${s.done ? 'done' : ''} ${d.next?.id === s.id ? 'next' : ''}`} data-testid={`step-${s.id}`} data-done={s.done}>
              <button className="step-btn" onClick={() => openStep(s, d)} disabled={s.done && (s.id === 'threat' || s.id === 'revise')}>
                <span className="step-check" aria-hidden><Icon />{s.done && <span className="step-completed"><Check /></span>}</span>
                {s.done && <span className="sr-only">Terminée. </span>}
                <span className="step-text"><b>{s.label}</b><span className="muted small">{s.detail}</span></span>
                <span className="step-min muted small"><Clock aria-hidden className="ico sm" />{s.minutes} min</span>
              </button>
            </li>;
          })}
        </ol>
      </section>

      <div className="today-links">
        {d.toComment > 0 && (
          <button className="link-row" data-testid="to-comment" onClick={() => go({ name: 'comment' })}>
            <MessageCircleQuestion aria-hidden className="ico" />{d.toComment} erreur{d.toComment > 1 ? 's' : ''} à commenter
          </button>
        )}
        {d.backupDue && (
          <button className="link-row muted" data-testid="backup-reminder" onClick={() => go({ name: 'settings' })}>
            <Download aria-hidden className="ico" />{d.backupDays === null ? 'Aucune sauvegarde de tes données' : `Dernière sauvegarde il y a ${d.backupDays} jours`} : exporter
          </button>
        )}
        <button className="link-row" data-testid="free-game" onClick={() => go({ name: 'jouer' })}><Play aria-hidden className="ico" />Partie libre</button>
      </div>
      <p className="muted small center-text">
        {offline === 'ready' ? <><CircleCheck aria-hidden className="ico sm" /> Disponible hors ligne</> : offline ? `Préparation du mode hors ligne… ${offline}` : ''}
      </p>
    </div>
  );
}
