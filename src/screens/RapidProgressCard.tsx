import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { RAPID_MILESTONES, type RapidSummary } from '../lib/rapidRating';
import { loadRapidSummary } from '../rapidRatingService';
import { go } from '../router';
import { Check } from '../icons';

const number = new Intl.NumberFormat('fr-FR');
const signed = new Intl.NumberFormat('fr-FR', { signDisplay: 'exceptZero' });
const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

function RapidMilestones({ reached = [], next = null }: { reached?: number[]; next?: number | null }) {
  return (
    <div className="rapid-milestones">
      <p className="muted small">Paliers Rapid</p>
      <ol>
        {RAPID_MILESTONES.map((value) => {
          const achieved = reached.includes(value);
          return (
            <li key={value} className={achieved ? 'reached' : value === next ? 'up-next' : undefined}>
              <span className="rapid-dot" aria-hidden>{achieved && <Check />}</span>
              <span>
                {number.format(value)}
                {achieved && <span className="sr-only"> atteint</span>}
                {value === next && <span className="sr-only"> prochain palier</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RapidResult({ summary }: { summary: Extract<RapidSummary, { status: 'ok' }> }) {
  const { latest, milestones, change30d } = summary;
  const { previous, next, progress, pointsToNext, reached } = milestones;

  return (
    <>
      <div className="rapid-result">
        <strong className="rapid-rating" data-testid="rapid-rating">{number.format(latest.rating)}</strong>
        <div className="muted small">
          Chess.com Rapid
          <br />
          <time dateTime={new Date(latest.date).toISOString()}>{date.format(latest.date)}</time>
        </div>
      </div>
      {change30d && (
        <p className="rapid-change small" data-testid="rapid-change">
          <b>{signed.format(change30d.delta)}</b> sur {change30d.days} jours
        </p>
      )}
      <RapidMilestones reached={reached} next={next} />
      {progress !== null && previous !== null && next !== null && (
        <progress className="rapid-bar" value={progress} max={1}
          aria-label={`Progression de ${number.format(previous)} à ${number.format(next)}`} />
      )}
      <p className="muted small rapid-next" data-testid="rapid-next">
        {next === null ? 'Tous les paliers sont atteints.' : pointsToNext !== null && <>
          Encore <b>{number.format(pointsToNext)} point{pointsToNext === 1 ? '' : 's'}</b> avant {number.format(next)}.
        </>}
      </p>
    </>
  );
}

export default function RapidProgressCard() {
  const [summary, setSummary] = useState<RapidSummary | 'error' | null>(null);
  useEffect(() => {
    const subscription = liveQuery(() => loadRapidSummary()).subscribe({
      next: setSummary,
      error: () => setSummary('error'),
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <section className="card flat today-panel today-rapid" aria-labelledby="today-rapid-title" data-testid="rapid-card">
      <h2 id="today-rapid-title">Ma progression</h2>
      {summary === null ? <p className="muted small" role="status">Chargement du classement Rapid…</p>
        : summary === 'error' ? <p className="muted small" role="status">Le classement Rapid est indisponible.</p>
          : summary.status === 'none' ? <>
            <p className="muted">Importe tes parties Chess.com depuis Réglages pour voir ton classement Rapid.</p>
            <RapidMilestones />
            <button className="small rapid-import" onClick={() => go({ name: 'settings' })}>Configurer l’import Chess.com</button>
          </> : <RapidResult summary={summary} />}
    </section>
  );
}
