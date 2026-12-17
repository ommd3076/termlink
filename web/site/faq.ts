// Landing FAQ. Used for both the visible page and FAQPage JSON-LD, so the
// two always match.
export interface Faq {
  q: string;
  a: string;
}

export const LANDING_FAQS: Faq[] = [
  {
    q: 'Do I need an account?',
    a: 'No. Anyone can create a drop and anyone can pull one. Signed-in accounts use a passkey, with no password and no email, and they get longer lifetimes and a list of their own drops.',
  },
  {
    q: 'How long does a drop last?',
    a: 'A guest drop is deleted 24 hours after it is created. A signed-in drop lasts 7 days. An hourly cleanup job removes expired drops.',
  },
  {
    q: 'Can I share a folder with its structure?',
    a: 'Yes. Paths are kept, so a file at models/User.js arrives at the same relative place. Paths must be plain segments: no "..", no leading slash, no backslashes.',
  },
  {
    q: 'Can I share images, PDFs or other binary files?',
    a: 'No. Termlink accepts UTF-8 text only. Files that contain binary data or NUL bytes are rejected in the browser before upload and again on the server.',
  },
  {
    q: 'Does the pull command run my code?',
    a: 'No. The command downloads the text of the drop and writes it into your current folder. It does not run the files it downloads.',
  },
  {
    q: 'Will a pull overwrite my files?',
    a: 'Dynamic writes only go into a new folder named after the code, ./<code>-files/, and never touch files outside it. Markdown-only pulls write one <code>.md file.',
  },
  {
    q: 'Can an AI coding agent read a drop?',
    a: 'Yes. Run curl -sL with the drop address followed by /md. You get one Markdown file with every file in a fenced block, which works well as context for Claude Code, Codex, Cursor or a chat assistant.',
  },
  {
    q: 'Is a drop private?',
    a: 'A drop is not listed anywhere, and its code is random. Anyone who has the code can read the drop, though, so do not upload passwords, tokens or other secrets.',
  },
  {
    q: 'How do I report a drop?',
    a: 'Use the Report link on the drop page, or send a report to the abuse endpoint. We review reports and act within 24 hours. The abuse policy is on the legal pages.',
  },
  {
    q: 'Is Termlink free?',
    a: 'Yes. Creating and pulling drops costs nothing. Some public pages may show advertising. The upload tool never does.',
  },
];
