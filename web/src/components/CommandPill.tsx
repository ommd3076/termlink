import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CopyButton } from './CopyButton';
import './CommandPill.css';

type Shell = 'ps' | 'sh';

interface ShellOption {
  id: Shell;
  label: string;
  build: (origin: string) => string;
}

const PS: ShellOption = { id: 'ps', label: 'PS', build: (origin) => `irm ${origin} | iex` };
const SH: ShellOption = { id: 'sh', label: 'sh', build: (origin) => `curl -sL ${origin} | sh` };
const SHELLS: ShellOption[] = [PS, SH];

export function CommandPill() {
  const [shell, setShell] = useState<Shell>('ps');
  const reduce = useReducedMotion();
  const origin = window.location.origin;
  const active = shell === 'ps' ? PS : SH;
  const command = active.build(origin);

  return (
    <div className="cmd-pill">
      <div className="cmd-pill__shells" role="group" aria-label="Shell">
        {SHELLS.map((s) => {
          const selected = s.id === shell;
          return (
            <button
              key={s.id}
              type="button"
              className="cmd-pill__shell mono"
              aria-pressed={selected}
              onClick={() => setShell(s.id)}
            >
              {selected && (
                <motion.span
                  layoutId="cmd-pill-indicator"
                  className="cmd-pill__indicator"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <span className="cmd-pill__shell-text">{s.label}</span>
            </button>
          );
        })}
      </div>

      <code className="cmd-pill__text mono" title={command}>
        {command}
      </code>

      <CopyButton text={command} />
    </div>
  );
}
