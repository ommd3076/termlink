import { CopyButton } from '../CopyButton';
import type { DropCommands as Commands } from '../../lib/dropCommands';
import './DropCommands.css';

interface DropCommandsProps {
  commands: Commands;
}

const ROWS: { key: keyof Commands; label: string }[] = [
  { key: 'powershell', label: 'PowerShell' },
  { key: 'posix', label: 'macOS and Linux' },
  { key: 'markdown', label: 'Markdown for AI' },
];

/** The three ways to take a drop. Each row is one command with its own copy button. */
export function DropCommands({ commands }: DropCommandsProps) {
  return (
    <section className="dc" aria-labelledby="dc-title">
      <h2 id="dc-title" className="section-title">
        Get these files
      </h2>
      <ul className="dc__list">
        {ROWS.map((row) => (
          <li key={row.key} className="dc__row">
            <span className="dc__label">{row.label}</span>
            <code className="dc__cmd mono">{commands[row.key]}</code>
            <CopyButton label={`Copy ${row.label} command`} text={commands[row.key]} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
