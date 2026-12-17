import { useTelemetry } from '../../lib/TelemetryContext';
import { countWord, lastPullLabel } from '../../lib/activity';
import { AnimatedNumber } from '../AnimatedNumber';
import './StatsLine.css';

/** One line of activity figures: drops, pulls, files stored, last pull. */
export function StatsLine() {
  const { data } = useTelemetry();

  if (!data) {
    return (
      <div className="stats stats--loading" aria-busy="true" aria-label="Loading activity">
        <span className="stats__bar" aria-hidden="true" />
      </div>
    );
  }

  const { active_drops, total_pulls, files_stored } = data.kpis;

  return (
    <p className="stats">
      <Figure
        n={active_drops}
        word={countWord(active_drops, 'drop', 'drops')}
      />
      <Figure n={total_pulls} word={countWord(total_pulls, 'pull', 'pulls')} />
      <Figure n={files_stored} word={countWord(files_stored, 'file stored', 'files stored')} />
      <span className="stats__item">
        <span className="stats__word">last pull</span>
        <span className="stats__value">{lastPullLabel(data.recent)}</span>
      </span>
    </p>
  );
}

interface FigureProps {
  n: number;
  word: string;
}

function Figure({ n, word }: FigureProps) {
  return (
    <span className="stats__item">
      <span className="stats__n">
        <AnimatedNumber value={n} />
      </span>
      <span className="stats__word">{word}</span>
      <span className="stats__sep" aria-hidden="true">
        ·
      </span>
    </span>
  );
}
