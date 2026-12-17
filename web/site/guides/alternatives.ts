import type { Guide } from './model';

export const ALTERNATIVE_GUIDES: Guide[] = [
  {
    slug: 'pastebin-alternative-for-multiple-files',
    title: 'A pastebin alternative for multiple files',
    description:
      'Share several code files with their folder structure, not one text block. Compare what a pastebin holds with a drop that keeps paths.',
    group: 'Alternatives',
    answer:
      'A pastebin usually holds one text block. When you need several files that belong together, with their folder paths, a drop is a better fit. Termlink keeps each file under its relative path and gives you a command or a Markdown file that brings the set back in one step.',
    sections: [
      {
        heading: 'Where a single paste falls short',
        body: [
          {
            p: 'A paste is good for one snippet, a log or a configuration block. Sharing a project as several pastes means one link per file, and the recipient has to recreate the folders by hand. Names collide, the order is lost and it is easy to miss a file.',
          },
          {
            p: 'When the files depend on each other, such as models/User.js importing ../config/db.js, the structure is part of the message. A drop keeps the paths so the layout survives the trip.',
          },
        ],
      },
      {
        heading: 'What to look for in any sharing tool',
        body: [
          {
            ul: [
              'Paths: does the tool keep folder structure, or only file names?',
              'Expiry: when is the content removed, and can you remove it yourself?',
              'Size and count limits: check them against the set you want to share.',
              'Account needs: can the recipient get the files without signing up?',
              'Text or binary: most pastebins are text only, so check before you try to send an image.',
            ],
          },
        ],
      },
      {
        heading: 'Sharing a small project',
        body: [
          {
            ol: [
              'Choose the files that matter, and remove anything with a secret in it.',
              'Create the drop, either by dropping the folder or by pasting each text file into the Paste tab with its path.',
              'Send the code or the PowerShell or shell command to the recipient.',
            ],
          },
          {
            p: 'For a single file, the paste tab is enough. Give the file the name you want it to have on the recipient machine, including any extension, because the name is what the file keeps.',
          },
        ],
      },
      {"heading": "Check what arrived", "body": [{"p": "After the recipient runs the pull, they should list the folder and compare it with the drop. A short listing is enough: the file names and folders should match what the sender described. Mismatches usually come from a file that was not added to the drop, or a path typed with the wrong case."}, {"code": "Get-ChildItem -Recurse .\\<code>-files", "label": "PowerShell"}, {"code": "ls -R ./<code>-files", "label": "macOS and Linux"}]},
      {"heading": "When one paste is enough", "body": [{"p": "A single paste is still the right tool for a snippet you want to show in a chat, a bug report or documentation. Use a drop when the recipient needs a set of files they can run or read locally, and when the layout matters."}]},
    ],
    withTermlink: [
      {
        p: 'Termlink keeps the path of each file, so a set of files and folders arrives in the same layout. Guest drops allow up to 20 files and 512 KB in total, with each file up to 1 MB. The drop is deleted after 24 hours, and anyone with the code can read it, so do not include secrets.',
      },
    ],
    faqs: [
      {
        q: 'Can I paste a single file as text?',
        a: 'Yes. Use the Paste text tab, enter the file name, and paste the content. The file is then part of the drop like any other.',
      },
      {
        q: 'Do recipients need an account?',
        a: 'No. They only need the code and a terminal, PowerShell or a POSIX shell. Accounts are optional and only for people who want to keep a list of their own drops.',
      },
      {
        q: 'How is this different from a git repository?',
        a: 'A git repository keeps history and is the right place for a project you work on for a long time. A drop is a snapshot that expires, which suits a quick handoff.',
      },
    ],
    related: ['github-gist-alternative-no-account', 'share-text-online-no-sign-up', 'send-multiple-files-to-chatgpt-or-claude'],
  },
  {
    slug: 'github-gist-alternative-no-account',
    title: 'A GitHub Gist alternative with no account',
    description:
      'Share code without a GitHub account. Compare a gist with a drop for quick handoffs, and keep long-term code in version control.',
    group: 'Alternatives',
    answer:
      'Creating a gist needs a GitHub account. If you want to share a quick snippet or a few files without signing up, a drop does that. It is not a replacement for version control, and it expires, so keep long-term code in git and use a drop for a handoff.',
    sections: [
      {
        heading: 'What a gist is good for',
        body: [
          {
            p: 'A gist is a small git repository that GitHub hosts. It has history, forks and comments, and it is easy to link from documentation. If you already use GitHub and want a permanent, public snippet, a gist is a good choice.',
          },
          {
            p: 'Gists are versioned and can be public or secret. A secret gist is not listed, but it is still reachable by anyone with its address, so the same rule applies: do not put secrets in it.',
          },
        ],
      },
      {
        heading: 'Where a drop fits better',
        body: [
          {
            ul: [
              'The recipient has no GitHub account and does not want one.',
              'You want the files in the recipient folder in one command, not a page to browse.',
              'The content is temporary and should disappear on its own.',
              'You are sharing with an AI agent that only needs one Markdown file.',
            ],
          },
        ],
      },
      {
        heading: 'Moving code between the two',
        body: [
          {
            p: 'If a drop turns into something you want to keep, put the files in a repository. Commit them, push them and link the repository. A drop does not replace history, so the git commit is the record of what changed.',
          },
          {
            p: 'In the other direction, a gist can be the source for a drop. Download the gist files with curl, then create the drop from the folder.',
          },
        ],
      },
      {"heading": "Move a snippet from a gist", "body": [{"p": "Many gists are a single file. Open the gist, choose the Raw button for the file, and save the text locally. Then create a drop from the saved file. This keeps the gist as the history and uses the drop only for the handoff."}, {"p": "If you have several gist files, save each one into one folder, using the file names GitHub shows. The folder then becomes one drop, and the paths in the drop match the names in the folder."}]},
      {"heading": "Choose by audience", "body": [{"p": "A gist suits a public audience that already uses GitHub. A drop suits a small group that does not. Ask who needs to read the code and how long they need it. If the answer is a few people for a day, a drop is enough. If the answer is anyone, for years, a repository or a gist is the better home."}, {"p": "Whichever you choose, check the content for secrets first. Both a gist and a drop can be read by anyone who has the address."}]},
    ],
    withTermlink: [
      {
        p: 'Termlink drops are created and pulled without an account. A guest drop holds up to 20 files and 512 KB, and it is deleted after 24 hours. The recipient runs a command, which writes the files into a folder named after the code. There is no version history, and that is intentional: a drop is a handoff, not a record.',
      },
    ],
    faqs: [
      {
        q: 'Can I edit a drop after I create it?',
        a: 'No. Create a new drop with the changed files. The old one keeps its contents until it expires or you delete it.',
      },
      {
        q: 'Is a drop public?',
        a: 'It is not listed anywhere, and its code is random. Anyone who has the code can read it, so treat it like a shared link.',
      },
      {
        q: 'Should I use a gist or a drop for a bug report?',
        a: 'Use a gist when the report belongs with your repository history, and a drop when you want to send the exact files to someone quickly and let them disappear afterwards.',
      },
    ],
    related: ['pastebin-alternative-for-multiple-files', 'share-text-online-no-sign-up', 'free-online-file-sharing-for-code'],
  },
  {
    slug: 'share-text-online-no-sign-up',
    title: 'Share text online with no sign-up',
    description:
      'Share a snippet, a config or a log without an account. Name the file, paste the text and send one command to the recipient.',
    group: 'Alternatives',
    answer:
      'Open the Paste text tab, type a file name with the right extension, paste the text and add it to the drop. Create the link, then share the code. The recipient gets the text as a file with that name, and nothing needs to be installed.',
    sections: [
      {
        heading: 'Choose a good file name',
        body: [
          {
            p: 'The file name decides how the recipient reads the content. Use the extension that matches the text, such as .json for JSON, .ps1 for a PowerShell script, .md for notes or .txt for plain text. A name like notes.md also tells an AI agent how to read it.',
          },
          {
            p: 'Names may contain letters, digits and the characters . _ + @ ( ) and -. They may not contain spaces, colons or slashes. A folder path is written with forward slashes, such as config/app.json.',
          },
        ],
      },
      {
        heading: 'Paste the text',
        body: [
          {
            ol: [
              'Choose Paste text in the tool.',
              'Enter the file name, for example config/app.json.',
              'Paste the text into the box. Check the line endings and any hidden characters from the source.',
              'Choose Add text, then Create link.',
            ],
          },
          {
            p: 'The text must be UTF-8. Text copied from a word processor can carry formatting or characters that a code file should not have. Paste it into a plain editor first if you see odd results.',
          },
        ],
      },
      {
        heading: 'Send it',
        body: [
          {
            p: 'Send the code and the command for the recipient’s shell. A recipient on Windows uses the PowerShell command, and a recipient on macOS or Linux uses the shell command. The file appears in the folder they run it in.',
          },
        ],
      },
      {"heading": "Check the text after upload", "body": [{"p": "After the drop is created, run the command on your own machine, or open the Markdown address, and compare the output with the original text. This catches a file name that was typed wrongly and any line that was cut off by the paste."}, {"code": "curl -sL {origin}/<code>/md | more", "label": "Check the drop"}, {"p": "If you find a mistake, create a new drop. Drops are not edited after creation."}]},
      {"heading": "Text that should not be shared", "body": [{"p": "Some text is never safe to paste into a shared drop, even for a short time. Passwords, access tokens, private keys, session cookies and connection strings with embedded credentials belong in a password manager or a secret store. Replace the value with a placeholder such as YOUR_TOKEN_HERE and tell the recipient where to put the real value."}]},
      {"heading": "Send the right command with the code", "body": [{"p": "A code on its own is not enough for someone who has never used Termlink. Send the code together with the one command that matches their system, and say in one line what the command will do. A recipient who reads that line knows what to expect, and is less likely to run something by copy and paste without thinking."}, {"p": "If you are unsure which system they use, send the PowerShell command for Windows and the shell command for macOS or Linux, and let them pick."}]},
    ],
    withTermlink: [
      {
        p: 'The file name you give becomes the path of the text in the drop. Guest drops allow up to 512 KB and 20 files, and each file must be at most 1 MB. Anything that contains a password, a token or a private key should stay out of the box, because anyone with the code can read it until the drop is deleted.',
      },
    ],
    faqs: [
      {
        q: 'Is there a length limit?',
        a: 'Yes. A guest drop holds 512 KB in total, and each file can be at most 1 MB. Long logs are often better trimmed to the relevant part.',
      },
      {
        q: 'Can I paste an image?',
        a: 'No. Termlink accepts UTF-8 text. Images and other binary files are rejected in the browser before upload.',
      },
      {
        q: 'What happens to the text after a day?',
        a: 'Guest drops are deleted 24 hours after they were created. Delete the drop earlier with the Delete now button if you no longer need it.',
      },
    ],
    related: ['pastebin-alternative-for-multiple-files', 'github-gist-alternative-no-account', 'ai-context-bundle-markdown'],
  },
  {
    slug: 'free-online-file-sharing-for-code',
    title: 'Free online file sharing for code',
    description:
      'Share source files online for free without an account. Learn the limits, the expiry and what not to upload before you send a link.',
    group: 'Alternatives',
    answer:
      'Termlink is free for code and text. Create a drop, share the code, and the recipient runs one command. Guest drops are free, need no sign-up, hold up to 512 KB in 20 files and are deleted after 24 hours. Use it for handoffs, not for storage.',
    sections: [
      {
        heading: 'What free means here',
        body: [
          {
            p: 'Free means you do not pay to create or pull a drop, and you do not need an account for a guest drop. Some public pages may show advertising. The upload tool does not. The service is provided as it is, without a guarantee of uptime, so do not rely on it as the only copy of anything.',
          },
        ],
      },
      {
        heading: 'Choose a sharing method by the job',
        body: [
          {
            table: {
              head: ['Job', 'Good fit'],
              rows: [
                ['Send a few files to a teammate now', 'A drop, with the PowerShell or shell command'],
                ['Give an AI agent project context', 'A drop, with the Markdown address'],
                ['Keep code for years with history', 'A git repository'],
                ['Share a large or binary file', 'A file transfer tool that supports binary'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Protect what you share',
        body: [
          {
            ul: [
              'Check the files for secrets before you create the drop. Remove keys, passwords and tokens.',
              'Send the code only to the people who need it, and delete the drop when they have it.',
              'Do not share another person’s private data without their permission, even when the files are free to copy.',
            ],
          },
        ],
      },
      {"heading": "Check a drop before you send it", "body": [{"p": "Before you send a code, look at what the drop holds. The Markdown address is the fastest way to see every file and path in one place. Run the command yourself, read the output and only then send the code."}, {"code": "curl -sL {origin}/<code>/md | more", "label": "Review the drop"}, {"p": "If something is missing or a file has the wrong name, create a new drop. Drops cannot be edited, so a corrected copy is always a new drop."}]},
      {"heading": "When another tool is the better choice", "body": [{"p": "A drop is for handoffs that happen within a day or two. If the files must be available for months, keep them in a repository, a shared drive your team already uses or a backup. If the files are large, binary or private in a way that should never leave a controlled system, use the tool your organization has approved."}, {"p": "The free tier is intentionally small. A guest drop holds up to 512 KB and 20 files, which covers a focused set of source files, a script or a bundle for an AI assistant. It does not cover a full project with assets."}]},
    ],
    withTermlink: [
      {
        p: 'A drop is created in the browser. The upload tool asks for a short security check the first time you use it, and then shows three commands: PowerShell, macOS and Linux, and Markdown for AI agents. Copy the one that fits the recipient, and keep the Delete now button in mind for when the handoff is finished.',
      },
      {
        p: 'Termlink keeps no ads inside the tool, does not require an account to use it, and removes expired drops with an hourly cleanup job.',
      },
    ],
    faqs: [
      {
        q: 'Is there a catch to the free tier?',
        a: 'The limits are the catch. Guest drops are small and short-lived by design. Signed-in accounts get longer lifetimes and larger drops, and they are still free.',
      },
      {
        q: 'Can I use it for work code?',
        a: 'You can, as long as your organization allows it and you follow its rules for sharing code. Check your employer’s policy before you share proprietary source.',
      },
      {
        q: 'Who can see my files?',
        a: 'Anyone who has the code. Termlink does not list drops publicly. Keep the code private and delete the drop when the handoff is done.',
      },
    ],
    related: ['share-text-online-no-sign-up', 'github-gist-alternative-no-account', 'share-files-to-powershell'],
  },
];
