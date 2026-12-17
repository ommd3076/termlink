import { useMemo, useRef, useState, type KeyboardEvent, type UIEvent } from 'react';
import { sanitizeFilename } from '../../../../worker/src/sanitize';
import { INGEST_LIMITS } from './ingest';
import './FileEditor.css';

export interface FileEditorProps {
  /** Header name. For markdown this is the served `<slug>.md`. */
  name: string;
  renamable: boolean;
  /** Lowercased names of other files, used to block rename collisions. */
  takenNames: string[];
  initialText: string;
  onCommit: (text: string) => void;
  onRename: (name: string) => void;
  onDone: () => void;
}

const TAB = '  ';

/** Inline mono editor for one text file, or for the markdown body. */
export function FileEditor({ name, renamable, takenNames, initialText, onCommit, onRename, onDone }: FileEditorProps) {
  const [text, setText] = useState(initialText);
  const [line, setLine] = useState(1);
  const [nameDraft, setNameDraft] = useState(name);
  const [nameError, setNameError] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLPreElement>(null);

  const lineCount = useMemo(() => text.split('\n').length, [text]);
  const numbers = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => String(i + 1)).join('\n'),
    [lineCount],
  );
  const byteLength = useMemo(() => new TextEncoder().encode(text).length, [text]);
  const overLimit = byteLength > INGEST_LIMITS.maxFileBytes;

  const update = (next: string) => {
    setText(next);
    onCommit(next);
  };

  const caretLine = (el: HTMLTextAreaElement) => {
    setLine(el.value.slice(0, el.selectionStart).split('\n').length);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = el.value.slice(0, start) + TAB + el.value.slice(end);
    update(next);
    window.requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + TAB.length;
    });
  };

  const onScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
  };

  const commitName = () => {
    if (!renamable) return;
    if (nameDraft === name) {
      setNameError(null);
      return;
    }
    const checked = sanitizeFilename(nameDraft);
    if (!checked.ok) {
      setNameError(checked.error);
      return;
    }
    if (takenNames.includes(checked.name.toLowerCase())) {
      setNameError(`${checked.name} already exists in this drop`);
      return;
    }
    setNameError(null);
    onRename(checked.name);
    setNameDraft(checked.name);
  };

  const onNameKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitName();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setNameDraft(name);
      setNameError(null);
    }
  };

  return (
    <section className="fileed" aria-label={`Editing ${name}`}>
      <header className="fileed__head">
        {renamable ? (
          <input
            type="text"
            className="mono fileed__name-input"
            value={nameDraft}
            aria-label="File name"
            aria-invalid={nameError !== null}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={onNameKey}
          />
        ) : (
          <span className="mono fileed__name">{name}</span>
        )}
        <button type="button" className="btn-secondary fileed__done" onClick={onDone}>
          Done
        </button>
      </header>
      {nameError && (
        <p className="studio__hint fileed__error" role="alert">
          {nameError}
        </p>
      )}

      <div className="fileed__body">
        <pre ref={gutterRef} className="mono fileed__gutter" aria-hidden="true">
          {numbers}
        </pre>
        <textarea
          ref={areaRef}
          className="mono fileed__text"
          value={text}
          wrap="off"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label={`Contents of ${name}`}
          onChange={(e) => {
            update(e.target.value);
            caretLine(e.target);
          }}
          onKeyDown={onKeyDown}
          onScroll={onScroll}
          onSelect={(e) => caretLine(e.currentTarget)}
          onClick={(e) => caretLine(e.currentTarget)}
          onKeyUp={(e) => caretLine(e.currentTarget)}
        />
      </div>

      <footer className="fileed__foot">
        <span>
          Ln {line} · {byteLength.toLocaleString('en-US')} bytes
        </span>
        {overLimit && <span className="fileed__warn">Over the 1 MiB per-file limit; saving will fail.</span>}
      </footer>
    </section>
  );
}
