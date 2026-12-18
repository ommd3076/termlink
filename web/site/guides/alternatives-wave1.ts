import type { Guide } from './model';

export const ALTERNATIVES_WAVE1: Guide[] = [
  {
    slug: 'transfer-sh-alternative',
    title: 'Transfer.sh alternative for command-line uploads',
    description:
      'Compare command-line upload services with a code-based drop. Check retention, size limits and how the recipient gets the file, then pick a fit.',
    group: 'Alternatives',
    answer:
      'transfer.sh is one of several services that accept a file upload from curl and return a link. If you want a similar command-line habit for code and text, compare how long each service keeps files, what size it accepts and what the recipient must do. Termlink gives you a 7-digit code and a one-line pull command for code and text files.',
    sections: [
      {
        heading: 'What a curl upload service does',
        body: [
          {
            p: 'Upload services of this kind take a file over HTTP and return a URL. The sender runs one command, copies the link and the recipient downloads the file. That is convenient for a single file sent to someone who wants to download it by hand.',
          },
          {
            code: 'curl --upload-file ./notes.txt https://transfer.sh/notes.txt',
            label: 'Example upload with curl (check the service page for its current syntax)',
          },
          {
            p: 'The pattern works, but it leaves three questions open: how long the file stays, what happens to a folder of files, and whether the link is private. Those answers differ between services and can change, so read the current terms before you rely on one.',
          },
        ],
      },
      {
        heading: 'What to check in any upload service',
        body: [
          {
            table: {
              head: ['Question', 'What to look for', 'Why it matters'],
              rows: [
                ['Retention', 'How long the file stays, and whether you can delete it', 'Files that vanish too early break the handover'],
                ['Size limit', 'Largest file and total size per upload', 'A project folder can exceed a single-file limit'],
                ['Folder layout', 'Whether paths are kept or only names', 'Imports between files depend on the folder layout'],
                ['Account', 'Whether you or the recipient must sign up', 'Sign-up adds steps for people you do not know'],
                ['Content type', 'Whether text, binaries or both are accepted', 'Code and notes do not need a binary pipeline'],
                ['Recipient steps', 'Download by hand, or one command', 'Fewer steps mean fewer mistakes on another machine'],
              ],
            },
          },
          {
            p: 'Fill in the table for the services you are considering. Where the answer is not published, write varies and check the service directly rather than guessing.',
          },
        ],
      },
      {
        heading: 'Choose by the job, not the tool',
        body: [
          {
            ul: [
              'One large file for a stranger to download: a general file transfer service is usually the right fit.',
              'A few source files a teammate needs to run: a drop that keeps paths is easier to reproduce.',
              'Context for an AI coding agent: a single Markdown file with every file under a heading is often enough.',
              'A quick snippet in a chat or ticket: a paste with a short link is the simplest option.',
            ],
          },
        ],
      },
      {
        heading: 'Check the file before you send it',
        body: [
          {
            p: 'Whichever service you use, look at the file first. Remove tokens, passwords, private keys and connection strings. Then compute a hash so the recipient can confirm they received the same bytes.',
          },
          {
            code: 'sha256sum notes.txt',
            label: 'macOS and Linux',
          },
          {
            code: 'Get-FileHash .\\notes.txt -Algorithm SHA256',
            label: 'PowerShell',
          },
          {
            p: 'Send the hash through a different channel from the link. A matching hash confirms the copy is intact.',
          },
        ],
      },
      {
        heading: 'Limits to plan around',
        body: [
          {
            p: 'Before you choose an upload service, write down the largest single file and the largest folder you need to send. Then compare those numbers with the current limits on the service page. Numbers in old articles and forum threads go out of date, so check the service directly each time you rely on it.',
          },
          {
            p: 'Retention needs the same care. Decide how long the recipient needs the file, then confirm that the service keeps it at least that long. If the recipient might download after a weekend, a one-hour expiry will fail them. If the file is sensitive, choose the shortest window that still works.',
          },
          {
            ul: [
              'Write the largest file size you need to send and check it against the service limit.',
              'Write the number of files in the set, and check whether folders are kept.',
              'Write the day the recipient will download, and check the retention period.',
              'Write whether the link can be shared again by the recipient, and decide if that is acceptable.',
            ],
          },
          {
            p: 'Keep these answers in your notes. The next time you share something, you can repeat the check in a minute instead of starting from scratch.',
          },
        ],
      },
      {
        heading: 'A quick test before the real share',
        body: [
          {
            p: 'Send a small test file first, using the same command you plan to use for the real share. Ask the recipient to download it and confirm the name and content. This finds a wrong URL, a blocked network or a mistyped name while the stakes are low.',
          },
          {
            p: 'Repeat the test whenever you change tools or move to a new network. A command that worked last month can fail today if the service changed its rules or your network blocks it.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is built for code and text, not for general files. Drop a folder or paste text on the site and you get a 7-digit code. The recipient runs one command to pull everything into the current folder.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops accept up to 20 files and 512 KB in total, with each file up to 1 MB, and expire after 24 hours. Binary files are rejected, so keep images and archives on a file service.',
      },
    ],
    faqs: [
      {
        q: 'Is Termlink a direct replacement for curl --upload-file?',
        a: 'Not exactly. Termlink takes text content through the site or its JSON API and returns a code and commands. It does not give you a raw file URL for any file type, and it accepts only text.',
      },
      {
        q: 'Can I send a zip or an image with Termlink?',
        a: 'No. Termlink accepts only UTF-8 text files with no NUL bytes. Use a general file service for archives, images and other binary files.',
      },
      {
        q: 'How long does a guest drop stay available?',
        a: 'Guest drops expire 24 hours after they are created. After that the code no longer works, so tell the recipient to pull within that window.',
      },
    ],
    related: ['pastebin-alternative-for-multiple-files', 'free-online-file-sharing-for-code', 'termbin-alternative'],
    published: '2026-12-18',
    keywords: ['transfer.sh alternative', 'curl upload service', 'command line file upload'],
  },
  {
    slug: 'termbin-alternative',
    title: 'Termbin alternative for pasting text from a shell',
    description:
      'Find a termbin alternative for piping text from the terminal. Compare netcat paste services with a code drop that holds several files at once.',
    group: 'Alternatives',
    answer:
      'termbin is a netcat-based paste service: you pipe text into it and get a link back. It suits one snippet from the terminal. If you need several files with folders, or a command the recipient can run, a code-based drop is a closer fit. Termlink gives you a 7-digit code and a one-line pull command for code and text.',
    sections: [
      {
        heading: 'How piping text to a paste service works',
        body: [
          {
            p: 'Paste services that accept netcat or a plain TCP connection let you send standard input and receive a URL. That makes them handy in a script or after a command that produces useful output.',
          },
          {
            code: 'cat error.log | nc termbin.com 9999',
            label: 'Pipe a file to a netcat paste service (check the service page for current use)',
          },
          {
            p: 'The approach is quick, but it works for one stream of text at a time. You cannot send a folder, and the recipient gets a single block to read rather than files to run.',
          },
        ],
      },
      {
        heading: 'When one paste is enough',
        body: [
          {
            ul: [
              'A log excerpt for a bug report, with the sensitive lines removed.',
              'The output of a command you want to show in a chat.',
              'A short configuration block with no secrets in it.',
            ],
          },
          {
            p: 'Before you send any paste, check the text for tokens, passwords and personal data. A paste link is often public to anyone who has it.',
          },
        ],
      },
      {
        heading: 'When a single paste is not enough',
        body: [
          {
            p: 'Several files that import each other, a project with folders, or a set of configs that must land in the right place need more than one paste. A paste service returns one link per block, so the recipient has to rebuild the folder layout by hand.',
          },
          {
            table: {
              head: ['Need', 'Paste service', 'Code-based drop'],
              rows: [
                ['One snippet', 'Good fit', 'Works, but more than needed'],
                ['Several files', 'One link per file', 'One code for the set'],
                ['Folder layout', 'Lost unless you name files by hand', 'Paths are kept'],
                ['Recipient runs it', 'Copy and save manually', 'One command pulls the set'],
                ['Expiry', 'Check the service page', 'Stated on the drop page'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Check the paste before you share it',
        body: [
          {
            p: 'Scan the text for anything you would not post in a public chat. Look for keys that start with common prefixes, database URLs with passwords, and session cookies. Redact them before you send.',
          },
          {
            ol: [
              'Pipe only the lines you need, for example with grep or sed.',
              'Remove secrets and replace them with a placeholder.',
              'Send the link to one person, not to a public channel.',
            ],
          },
        ],
      },
      {
        heading: 'Make the paste safe before you send it',
        body: [
          {
            p: 'A paste link is only as private as the text inside it. Log output, configuration blocks and command history often contain tokens, internal hostnames and email addresses that you did not mean to publish. Read the text once from start to finish before you pipe it anywhere.',
          },
          {
            code: 'grep -v -iE "token|password|secret|apikey" app.log | head -n 200 | nc termbin.com 9999',
            label: 'Filter lines and keep the output short (macOS and Linux)',
          },
          {
            p: 'Filtering is a helper, not a guarantee. A filter can miss a secret written in an unusual format, so review the result before you send it. Trim the output to the lines that explain the problem. A short, focused paste is easier for the recipient to read and safer to share.',
          },
          {
            ul: [
              'Replace real values with placeholders such as <TOKEN> before sending.',
              'Send only the lines around the error, not the whole log.',
              'Check the service terms for how long pastes are kept.',
            ],
          },
        ],
      },
      {
        heading: 'Read the result before you share the link',
        body: [
          {
            p: 'Open the link yourself before you send it to anyone else. Check that the paste contains the lines you meant to share, and nothing more. Read the output of the command, not the command itself, because the output is what the recipient will see.',
          },
          {
            p: 'If the paste is for a bug report, add one sentence that explains the command and the version of the tool that produced the output. A reader can then judge the log without guessing the context.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink works from the browser or the API. Paste text into the Paste tab with a file name, or drop a folder. The result is a 7-digit code and commands for PowerShell and for macOS or Linux.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown file, for an AI agent or a quick read',
      },
      {
        p: 'Guest drops hold up to 20 files and 512 KB in total, and they expire after 24 hours. Do not put secrets in a drop, because anyone with the code can read it.',
      },
    ],
    faqs: [
      {
        q: 'Can I use Termlink from a pipe the way termbin works?',
        a: 'Termlink is designed around the drop page and its API rather than a raw netcat socket. Create the drop from the site or through the API, then share the code and commands.',
      },
      {
        q: 'Does a paste service keep my text private?',
        a: 'That depends on the service. Read its privacy and retention terms. Assume that anyone who has the link can read the text.',
      },
      {
        q: 'What is the difference between a paste and a drop?',
        a: 'A paste is one block of text with a link. A drop holds one or more named files, keeps their paths and gives the recipient commands that place them in a folder.',
      },
    ],
    related: ['transfer-sh-alternative', 'pastebin-vs-termlink', 'share-text-online-no-sign-up'],
    published: '2026-12-18',
    keywords: ['termbin alternative', 'paste from terminal', 'netcat paste service'],
  },
  {
    slug: '0x0-st-alternative',
    title: '0x0.st alternative for quick file uploads',
    description:
      'Compare 0x0.st style quick uploads with a code drop for code and text. See what each option keeps, expires and asks of the recipient.',
    group: 'Alternatives',
    answer:
      '0x0.st is a minimal service where you upload a file with curl and get a link back. It is good for a quick share of one file. For code and text that a teammate needs to run, a drop that keeps folder paths and gives a single pull command is usually more practical. Termlink returns a 7-digit code for that workflow.',
    sections: [
      {
        heading: 'What a minimal upload service is good at',
        body: [
          {
            p: 'A minimal upload service asks for very little. You send a file with curl, the service stores it and returns a URL. There is no sign-up and no page to design. That simplicity is the point.',
          },
          {
            code: 'curl -F "file=@notes.txt" https://0x0.st',
            label: 'Upload one file with curl (check the site for current syntax and limits)',
          },
          {
            p: 'Because the service is simple, its limits and retention matter more. Look at the service page for the current rules before you rely on it for anything you need later.',
          },
        ],
      },
      {
        heading: 'Where a single link falls short',
        body: [
          {
            p: 'One link works for one file. A small project has many files, and each file needs its own link. The recipient then downloads each file, saves it, and recreates the folders. Mistakes creep in when a file is missed or saved under the wrong name.',
          },
          {
            ul: [
              'Folders: a single upload has no notion of a directory tree.',
              'Order: the recipient must know which file goes where.',
              'Updates: a changed file needs a new link and a new message.',
              'Verification: nothing confirms that the set is complete.',
            ],
          },
        ],
      },
      {
        heading: 'A checklist for a quick share',
        body: [
          {
            ol: [
              'Decide whether the recipient needs one file or a set of files.',
              'Remove secrets from every file before sending.',
              'Choose an expiry that matches the job, and say it in the message.',
              'Send the link or code through the channel the recipient already uses.',
              'Ask the recipient to confirm the file names and sizes.',
            ],
          },
        ],
      },
      {
        heading: 'Make a set of files reproducible',
        body: [
          {
            p: 'For a set of code files, a listing is the fastest proof that the copy is complete. Ask the recipient to run a listing after the pull and compare it with what you sent.',
          },
          {
            code: 'find ./project -type f | sort',
            label: 'macOS and Linux',
          },
          {
            code: 'Get-ChildItem -Recurse -File .\\project | Select-Object FullName',
            label: 'PowerShell',
          },
        ],
      },
      {
        heading: 'Turn a quick upload into a repeatable share',
        body: [
          {
            p: 'A one-off upload is fine until the same share happens every week. Then the steps need to be written down, so anyone on the team can repeat them without remembering the details. A short script keeps the steps consistent and makes it obvious when a file was left out.',
          },
          {
            code: 'for f in src/*.js; do echo "== $f"; curl -s -F "file=@$f" https://0x0.st; echo; done',
            label: 'Upload several files one by one (macOS and Linux)',
          },
          {
            p: 'This loop produces one link per file, which is exactly the problem a set of files creates. The recipient must collect every link and rebuild the folder. For a set that has to run together, a drop that keeps the paths removes that work.',
          },
          {
            ol: [
              'Keep one list of files that belong in the share.',
              'Upload them with a script, or drop the folder in a drop when the set must stay together.',
              'Send the recipient one message with every link or the single code.',
              'Ask for a confirmation after the files arrive.',
            ],
          },
        ],
      },
      {
        heading: 'Name files so the recipient knows what they are',
        body: [
          {
            p: 'Upload links often hide the file name in a random path. When you send several files, put the name and a short purpose in the message next to each link. A reader who sees "config.json, the production settings template" knows what to look for and what to leave alone.',
          },
          {
            p: 'Use plain names without spaces or special characters. Names such as api-client.js and README.md survive every operating system and every script. Names with spaces or accented letters can break a command that the recipient runs later.',
          },
        ],
      },
      {
        heading: 'Keep a record of every link you shared',
        body: [
          {
            p: 'Write each link in a notes file next to the date and the purpose of the share. If the recipient later reports a problem, you can match the link to the exact file you uploaded and check whether it still exists. A simple list also helps you remember which links to remove when a project ends.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink keeps the relative path of each file, so a folder such as models/User.js arrives in the same place. The sender creates one drop, and the recipient runs one command.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops are limited to 20 files and 512 KB in total, and they expire after 24 hours. Termlink accepts text only, so use a file service for binary files.',
      },
    ],
    faqs: [
      {
        q: 'Is 0x0.st the same as Termlink?',
        a: 'No. 0x0.st is a general upload service for files. Termlink is a drop for code and text files, with folder paths and a pull command for PowerShell and for macOS or Linux.',
      },
      {
        q: 'How do I share a folder with a single upload?',
        a: 'You usually zip the folder first. A zip is binary, so the recipient must extract it by hand and the paths are not checked. A drop that keeps the paths is easier to reproduce.',
      },
      {
        q: 'Can an AI agent use a quick link?',
        a: 'It can if the agent can fetch the URL and the content is text. For a whole project, a single Markdown file gives the agent one page to read.',
      },
    ],
    related: ['transfer-sh-alternative', 'free-online-file-sharing-for-code', 'ai-agent-fetch-files-from-url'],
    published: '2026-12-18',
    keywords: ['0x0.st alternative', 'curl file upload', 'quick file share link'],
  },
  {
    slug: 'pastebin-vs-termlink',
    title: 'Pastebin vs Termlink for sharing code',
    description:
      'Pastebin or Termlink for sharing code? Compare single pastes with multi-file drops, pull commands, expiry and what each one suits.',
    group: 'Alternatives',
    answer:
      'Pastebin-style sites are built around one paste with a link, which suits a snippet you want to show in a chat. Termlink is built around a drop of one or more code or text files, with folder paths and a command that pulls the set. Choose by whether the recipient needs one block to read or a set of files to run.',
    sections: [
      {
        heading: 'How the two models differ',
        body: [
          {
            p: 'A paste holds a block of text. You give it a title, paste the content and share the link. Viewers see the text in a web page, and many pastes can be copied or downloaded as raw text.',
          },
          {
            p: 'A drop holds named files and their folder paths. The recipient does not read it in a web page first. They run a command that writes the files into a folder on their machine.',
          },
        ],
      },
      {
        heading: 'Side by side',
        body: [
          {
            table: {
              head: ['Feature', 'Typical paste site', 'Termlink drop'],
              rows: [
                ['Unit of sharing', 'One text block', 'One or more named files'],
                ['Folder paths', 'Not kept', 'Kept, for example models/User.js'],
                ['Recipient action', 'Read or copy the text', 'Run one command to write files'],
                ['Sign-up', 'Varies by site', 'Not required for guests'],
                ['Expiry', 'Check the service', 'Guest drops expire after 24 hours'],
                ['Content', 'Text', 'UTF-8 text only, no binary files'],
              ],
            },
          },
          {
            p: 'Entries that say varies or check the service are deliberate. Services change their policies, so confirm the details on the site you plan to use.',
          },
        ],
      },
      {
        heading: 'When a paste site is the right tool',
        body: [
          {
            ul: [
              'A snippet for a question on a forum or in a chat.',
              'A stack trace or log excerpt in a bug report.',
              'A short note that does not need a folder.',
            ],
          },
        ],
      },
      {
        heading: 'When a drop is the right tool',
        body: [
          {
            ul: [
              'A small project that another person must run on their machine.',
              'Files that import each other and must keep their relative paths.',
              'Context for an AI coding agent that should see several files at once.',
            ],
          },
          {
            p: 'In the second case, a paste per file means the recipient rebuilds the folders and can miss a file. A drop removes that step.',
          },
        ],
      },
      {
        heading: 'Keep one source of truth',
        body: [
          {
            p: 'Whether you use a paste or a drop, the copy you send is a snapshot. The original stays on your machine or in version control. When you change the code, the old link still shows the old text, so a stale paste can confuse a teammate for weeks.',
          },
          {
            p: 'Put the date and a short version label in the title, for example "parser fix 2026-12-18". Tell the recipient which code or link is current, and delete or let expire the older ones when you no longer need them.',
          },
          {
            ul: [
              'Title every share with the project name and the date.',
              'Keep the master copy in version control or in a folder you control.',
              'Send one current link, and tell people to ignore older ones.',
              'Remove secrets from the copy before it leaves your machine.',
            ],
          },
          {
            p: 'A short habit like this makes both tools safer. The recipient always knows which snapshot to run, and you always know what you shared.',
          },
        ],
      },
      {
        heading: 'Format code so it reads well',
        body: [
          {
            p: 'A paste viewer may show the text with or without highlighting, and a drop page shows each file with its name. Either way, keep the first line of each file short and clear, and add a comment at the top that names the file purpose when the file is not self-explanatory.',
          },
          {
            p: 'Use consistent line endings and indentation across the set. Mixed tabs and spaces are the most common cause of confusing diffs when a teammate copies the code into an editor.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Create a drop by dropping a folder or pasting each text file with its path. Termlink returns a 7-digit code and commands for each shell.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops accept up to 20 files and 512 KB in total, and they expire after 24 hours. Termlink does not need an account to create or pull a drop.',
      },
    ],
    faqs: [
      {
        q: 'Can Termlink show a single file in the browser like a paste?',
        a: 'Yes. Each drop has a page that shows its files and their contents. The pull commands are for putting the files into a folder on your machine.',
      },
      {
        q: 'Which is better for a code snippet?',
        a: 'For one snippet in a chat, a paste is simpler. For a snippet that is part of a project, a drop keeps it next to the files it belongs with.',
      },
      {
        q: 'Do pastes and drops both stay public?',
        a: 'Treat anything you post as visible to anyone who has the link. Termlink drops are reachable by their code, so do not put secrets in either.',
      },
    ],
    related: ['pastebin-alternative-for-multiple-files', 'gist-vs-termlink-for-quick-sharing', 'termbin-alternative'],
    published: '2026-12-18',
    keywords: ['pastebin vs', 'share code online', 'paste site comparison'],
  },
  {
    slug: 'gist-vs-termlink-for-quick-sharing',
    title: 'Gist vs Termlink for quick code sharing',
    description:
      'GitHub Gist or Termlink for a quick code share? Compare accounts, versioning, folder paths, expiry and the steps a recipient must take.',
    group: 'Alternatives',
    answer:
      'A GitHub Gist is a versioned snippet or small set of files attached to a GitHub account, and it suits code you want to keep under version control. Termlink is a no-account drop for a quick handover, with a code and a pull command that writes the files into a folder. Pick a gist for long-lived code and a drop for a short handover.',
    sections: [
      {
        heading: 'What a gist is for',
        body: [
          {
            p: 'A gist is a small repository hosted by GitHub. It can hold several files, keeps revisions, and can be public or secret. People use gists for reusable snippets, configuration examples and reproduction cases they want to refer to later.',
          },
          {
            p: 'You can create one from the GitHub CLI when you want to script it.',
          },
          {
            code: 'gh gist create notes.txt --desc "notes for review"',
            label: 'GitHub CLI (requires gh and a signed-in account)',
          },
        ],
      },
      {
        heading: 'Where a drop is quicker',
        body: [
          {
            p: 'A handover often needs no history and no account. You want the recipient to get the files in one step, then move on. A drop covers that case, and the code can be removed by its expiry instead of being kept forever.',
          },
          {
            table: {
              head: ['Need', 'Gist', 'Termlink drop'],
              rows: [
                ['Account', 'GitHub account for creating', 'Not needed for guests'],
                ['History', 'Revisions kept', 'Not a versioned store'],
                ['Folder paths', 'Flat file list in a gist', 'Paths kept, for example src/util.js'],
                ['Recipient step', 'Open page, copy each file', 'Run one command'],
                ['Lifetime', 'Until you delete it', 'Guest drops expire after 24 hours'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Pick by what happens next',
        body: [
          {
            ul: [
              'The code will be reviewed, revised and reused: use a gist or a repository.',
              'The code is a one-time handover to a colleague: use a drop.',
              'The code contains secrets: use neither, and rotate the secret if it leaked.',
            ],
          },
        ],
      },
      {
        heading: 'Share safely either way',
        body: [
          {
            p: 'A secret gist is still reachable by anyone with its link. Before sharing either, search the files for credentials.',
          },
          {
            code: 'grep -rniE "api[_-]?key|secret|password|token" ./project',
            label: 'macOS and Linux',
          },
        ],
      },
      {
        heading: 'Pull a drop into a folder safely',
        body: [
          {
            p: 'Any pull command writes files on your machine, so read what it writes before you run it on an important folder. Use an empty folder for a first test, and check the list of files afterwards. A new folder keeps the result easy to review and easy to remove.',
          },
          {
            code: 'mkdir termlink-test && cd termlink-test',
            label: 'Create an empty folder first (macOS and Linux)',
          },
          {
            code: 'New-Item -ItemType Directory -Path termlink-test; Set-Location termlink-test',
            label: 'Create an empty folder first (PowerShell)',
          },
          {
            p: 'Gists work the same way from the other side. Clone or download only the files you need, and keep a copy of the originals before you overwrite anything. Whichever tool you use, a separate folder for each handover keeps your own projects tidy.',
          },
        ],
      },
      {
        heading: 'Write a short note that travels with the code',
        body: [
          {
            p: 'A handover is easier when the code arrives with three facts: what the code does, how to run it, and what the recipient should expect to see. Put these in a README file in the drop. The README is one more text file, so it costs nothing and it is read before the rest.',
          },
          {
            p: 'Keep the note short. Five to ten lines usually cover the entry point, the required version of the language or tool, and the command that starts the program.',
          },
        ],
      },
      {
        heading: 'Know when to move the code to a repository',
        body: [
          {
            p: 'A drop or a gist is a good handover, but it is a poor home for code that changes every week. When the same files are shared three times in a month, move them into a repository. You get history, review and a single source of truth, and the handover then becomes a link to a branch or a tagged release.',
          },
        ],
      },
      {
        heading: 'Decide how long the handover should last',
        body: [
          {
            p: 'A handover has a natural life. Once the recipient has the code, the files have done their job, and keeping them around only adds clutter and risk. Decide before you share how long the recipient needs access, then remove or let expire the copy when that time is over. A gist you forget about keeps its content until you delete it, while a guest drop ends on its own schedule, which is one reason to match the tool to the length of the job.',
          },
          {
            p: 'Write the end date in the message, so the recipient knows to finish before it passes. A clear deadline prevents the common case where someone comes back a week later and finds the code gone.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink does not need a GitHub account. Create the drop, then send the code. The recipient runs the command for their shell.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops hold up to 20 files and 512 KB in total, and they expire after 24 hours. Termlink is not a version history, so keep your master copy in version control.',
      },
    ],
    faqs: [
      {
        q: 'Can I keep a gist private?',
        a: 'Gists can be secret, which hides them from search and listings, but anyone with the link can still open them. Treat a secret gist as shared with that link holder.',
      },
      {
        q: 'Does Termlink keep history?',
        a: 'No. A drop is a fixed set of files until it expires. Create a new drop when the code changes.',
      },
      {
        q: 'Which one works better with a whole project?',
        a: 'A repository is the right home for a whole project. For a snapshot you want a colleague to run once, a drop with folder paths is quicker.',
      },
    ],
    related: ['pastebin-vs-termlink', 'share-code-with-ai-without-uploading-zip', 'free-online-file-sharing-for-code'],
    published: '2026-12-18',
    keywords: ['gist alternative', 'github gist vs', 'quick code sharing'],
  },
  {
    slug: 'croc-vs-termlink',
    title: 'Croc vs Termlink for sending files',
    description:
      'Croc or Termlink? Compare a peer-to-peer file sender with a no-account code drop for text. See when each one fits and what the recipient needs.',
    group: 'Alternatives',
    answer:
      'croc is a command-line tool that sends files directly between two machines using a short code phrase, with relay support when a direct link is hard. Termlink stores text files in a drop and gives the recipient a command that writes them out. Use croc when both people are online and you want to send binary files; use a drop when the recipient should get code later.',
    sections: [
      {
        heading: 'How croc works',
        body: [
          {
            p: 'croc is an open-source tool for sending files between computers. The sender runs a command and gets a code phrase. The receiver runs croc with that phrase, and the transfer is encrypted end to end. Both sides run the tool, so both need to be ready at the same time.',
          },
          {
            code: 'croc send ./project',
            label: 'Sender (prints a code phrase)',
          },
          {
            code: 'croc <code-phrase>',
            label: 'Receiver (replace with the phrase the sender printed)',
          },
          {
            p: 'Check the project page for the install steps on your system and the current options.',
          },
        ],
      },
      {
        heading: 'Where croc and a drop differ',
        body: [
          {
            table: {
              head: ['Question', 'croc', 'Termlink drop'],
              rows: [
                ['Both people online at once', 'Yes, during the transfer', 'No, the drop waits'],
                ['File types', 'Any file', 'UTF-8 text only'],
                ['Install on recipient', 'Needs croc', 'Needs PowerShell or a shell'],
                ['Folders', 'Sends folders', 'Keeps paths for text files'],
                ['Sign-up', 'None needed', 'None needed for guests'],
              ],
            },
          },
          {
            p: 'Read the current documentation for croc before you rely on it, because its options and defaults can change between releases.',
          },
        ],
      },
      {
        heading: 'Choose by timing',
        body: [
          {
            ul: [
              'Live transfer, both at a keyboard: croc is a good fit.',
              'Send now, the recipient picks it up tomorrow: a drop is easier.',
              'Binary files such as images, archives or models: use croc or a file service.',
              'Text files for an AI tool or a teammate to run: a drop keeps the layout.',
            ],
          },
        ],
      },
      {
        heading: 'Share the code phrase safely',
        body: [
          {
            p: 'A code phrase is a short secret. Send it on a channel you trust and only once. Anyone who gets it while the transfer is open can try to receive the files, so do not paste it in a public thread.',
          },
        ],
      },
      {
        heading: 'Plan a transfer that both sides can finish',
        body: [
          {
            p: 'A live transfer succeeds only when both ends stay connected until the end. Choose a time when both people are at their machines, and agree on the folder name before you start. Ask the receiver to confirm the file count when the transfer finishes.',
          },
          {
            p: 'A text drop is easier to plan around, because the recipient can pull the files later. Put the code in your message together with the list of files, so the recipient knows what to expect when they run the command.',
          },
          {
            ul: [
              'Agree on the time and the folder name before starting a live transfer.',
              'Send the list of files with any drop code, so the recipient can check the result.',
              'Keep the transfer code or drop code private until the receiver is ready.',
              'Close or let expire anything you no longer need.',
            ],
          },
          {
            p: 'Whichever tool you choose, a short checklist before sending prevents most problems. Most failed handovers come from a missing file or a mistyped code, not from the tool itself.',
          },
        ],
      },
      {
        heading: 'Choose a folder layout that survives the trip',
        body: [
          {
            p: 'Relative paths are the part of a project most likely to break in transit. Use the same layout on both ends, and avoid absolute paths in the code. A file that imports ../config/db.js works only when the folder above it still exists in the same shape.',
          },
          {
            p: 'Before you send, list the folders and check that each import points to a file inside the set. A quick search for hard-coded paths such as C:\\ or /home/ finds most of the problems.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is for code and text. Paste the files into a drop and send the 7-digit code. The recipient does not need to be online at the same time as you.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops hold up to 20 files and 512 KB in total, and they expire after 24 hours. Binary files are rejected, so use croc or a file service for those.',
      },
    ],
    faqs: [
      {
        q: 'Is croc faster than a drop?',
        a: 'For large binary files between two online machines, a direct transfer tool is usually the better choice. For a few text files, a drop is quicker because the recipient runs one command later.',
      },
      {
        q: 'Do I need an account for croc?',
        a: 'croc does not require an account. Both people run the tool, and the code phrase links the two ends of the transfer.',
      },
      {
        q: 'Can I send a folder with Termlink?',
        a: 'Yes, if it holds text files within the limits. Drop the folder on the site and the paths are kept so the recipient gets the same layout.',
      },
    ],
    related: ['magic-wormhole-vs-termlink', 'scp-vs-termlink', 'usb-drive-alternative-for-lab-computers'],
    published: '2026-12-18',
    keywords: ['croc alternative', 'croc vs', 'send files peer to peer terminal'],
  },
];
