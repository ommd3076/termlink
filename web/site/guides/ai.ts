import type { Guide } from './model';

export const AI_GUIDES: Guide[] = [
  {
    slug: 'share-files-with-ai-coding-agents',
    title: 'How to share files with an AI coding agent',
    description:
      'Give Claude Code, Codex or Cursor a set of code files in one command. Create a drop, then let the agent fetch it with curl.',
    group: 'AI agents',
    answer:
      'Put the files in a drop, then have the agent run curl -sL against the drop address with /md at the end. The agent receives every file in one Markdown document. Drops are free, need no account, and are deleted after 24 hours.',
    sections: [
      {
        heading: 'Why agents struggle with multi-file context',
        body: [
          {
            p: 'A coding agent works best when it can see the files that matter: the module, its tests, the config and the error log. Pasting them one by one into a chat is slow, and it is easy to forget one. Copying a whole project folder is worse, because most of it is noise and the agent spends its context on files that do not matter.',
          },
          {
            p: 'A drop solves the transport problem. You choose the handful of files, create the drop, and the agent gets exactly that set. The files keep their paths, so the agent can tell models/User.js from routes/User.js, and the drop is removed on its own after a day.',
          },
        ],
      },
      {
        heading: 'Steps',
        body: [
          {
            ol: [
              'Select only the files the agent needs. Include the failing test, the code it exercises and any config that changes behavior.',
              'Open {origin} and drop the files, or pick the folder that holds them. Check the list for the right paths.',
              'Choose Create link. Copy the Markdown command from the result. It has this shape:',
            ],
          },
          { code: 'curl -sL {origin}/<code>/md' },
          {
            p: 'Paste the command into the agent with a clear instruction, for example: run this command and use the output as context for the bug. Coding agents that can run shell commands will fetch the drop and read it. On Windows, use curl.exe in PowerShell, because curl there can be an alias for a different cmdlet.',
          },
        ],
      },
      {
        heading: 'Check the result before you rely on it',
        body: [
          {
            p: 'Run the command yourself once and look at the top of the output. You should see your file names and their contents, each in its own fenced block. If something is missing, the drop was not created with every file, and you should create a new one.',
          },
          { code: 'curl -sL {origin}/<code>/md | more' },
          {
            p: 'Keep the drop small. Guest drops allow 512 KB in total and 20 files. A large context window does not make a bigger drop a better one, because the agent needs the relevant code, not everything.',
          },
        ],
      },
      {
        heading: 'Safety notes',
        body: [
          {
            ul: [
              'Do not upload secrets. Remove API keys, passwords, tokens and .env files before you create the drop.',
              'Anyone with the code can read the drop, so treat the code like a link you have shared.',
              'Only let an agent run commands you have reviewed. Many agents ask for permission before they run a shell command, and you should read the command before you approve it.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'A Termlink drop has a Markdown address. It is the same drop as the PowerShell and shell pulls, so one upload serves a teammate and an agent. The Markdown output is one file, which makes it easy to keep as a single context document in a repository, a notes folder or a chat.',
      },
    ],
    faqs: [
      {
        q: 'Do I need to install anything for the agent?',
        a: 'No. curl is included with recent Windows, macOS and Linux systems, and the agent only needs the ability to run it. Nothing is installed on the drop side.',
      },
      {
        q: 'Can the agent edit the files and send them back?',
        a: 'Not through Termlink. A drop is read-only from the recipient side. Save the agent output in your project yourself, and create a new drop when you want to share the changed files.',
      },
      {
        q: 'How long does the link work?',
        a: 'A guest drop is deleted 24 hours after it was created. Make a new drop when you need the files again after that.',
      },
    ],
    related: ['ai-context-bundle-markdown', 'send-multiple-files-to-chatgpt-or-claude', 'curl-file-sharing-from-terminal'],
  },
  {
    slug: 'send-multiple-files-to-chatgpt-or-claude',
    title: 'How to send multiple files to ChatGPT or Claude',
    description:
      'Send a set of code files to a chat assistant. Use one Markdown file from a drop, or copy the files you need into the chat.',
    group: 'AI agents',
    answer:
      'Create a drop with the files, then download its Markdown file with curl and attach that one file to the chat. This keeps every file and its path in one upload, instead of many separate attachments.',
    sections: [
      {
        heading: 'Why one file is easier than many',
        body: [
          {
            p: 'Chat assistants accept attachments, but each upload is a separate item. When you attach twelve source files, the assistant may read some of them with less care than others, and the conversation gets hard to follow. One Markdown file with every file fenced and labelled by path is simpler to attach and easier for the model to navigate.',
          },
          {
            p: 'The limits of each assistant differ, and they change over time. Check the current attachment rules for the service you use before you rely on a particular file size or count.',
          },
        ],
      },
      {
        heading: 'Method one: download the Markdown file',
        body: [
          {
            ol: [
              'Create a drop with the files you want to share. Pick only the relevant ones.',
              'On your computer, download the Markdown file to a local folder with curl.',
            ],
          },
          { code: 'curl -sL {origin}/<code>/md -o context.md' },
          {
            ol: [
              'Attach context.md to the chat, then ask your question. Say which file the problem is in, so the answer points at the right part.',
            ],
          },
        ],
      },
      {
        heading: 'Method two: copy the parts you need',
        body: [
          {
            p: 'If you only need one or two files, open the drop in a browser and copy the text of each file. Paste it into the chat inside a fenced code block, and write the file path above it. This is more manual, but it lets you trim a long file down to the function that matters.',
          },
          {
            p: 'Whichever method you use, remove secrets first. Chat services store conversations, so a token that reaches the chat should be treated as exposed and rotated.',
          },
        ],
      },
      {
        heading: 'Good questions to ask with the files',
        body: [
          {
            ul: [
              'Say what you expected to happen and what happened instead, with the exact error text.',
              'Name the files that are involved, and say which one you think is the cause.',
              'Ask for a specific change, such as a diff or a single function, rather than a rewrite of the whole project.',
            ],
          },
        ],
      },
      {"heading": "Keep the context short", "body": [{"p": "A long attachment does not make the answer better. Send the files that the question depends on, and remove generated output, lock files and copies of the same code. If the conversation gets long, start a new one with a shorter bundle and a summary of what you already found."}, {"p": "When you paste code into a chat, keep the path above each block. The reader can then refer to the file by name in the answer, and you can check that the answer is talking about the right file."}]},
    ],
    withTermlink: [
      {
        p: 'A drop keeps the paths of the files you share, so the Markdown file shows models/User.js and not just User.js. Guest drops allow up to 512 KB and 20 files, which is enough for a focused question. Larger sets are better split into two drops, each about one part of the problem.',
      },
    ],
    faqs: [
      {
        q: 'Can I paste the drop link into ChatGPT or Claude directly?',
        a: 'A chat assistant may not be able to open links on its own, and it cannot always run curl. Downloading the Markdown file and attaching it is the reliable route.',
      },
      {
        q: 'Are binary files like images supported?',
        a: 'No. Termlink accepts UTF-8 text files only. Export screenshots and images separately if the assistant needs them.',
      },
      {
        q: 'Is the Markdown file safe to attach?',
        a: 'It contains exactly the text you uploaded. Check it for secrets before you attach it, because the chat service may keep the conversation.',
      },
    ],
    related: ['share-files-with-ai-coding-agents', 'ai-context-bundle-markdown', 'pastebin-alternative-for-multiple-files'],
  },
  {
    slug: 'ai-context-bundle-markdown',
    title: 'Bundle code files into one Markdown context file',
    description:
      'Turn a set of code files into one Markdown document with every file fenced and labelled. Use it as context for an AI assistant.',
    group: 'AI agents',
    answer:
      'A context bundle is one Markdown file that holds several source files, each under its path and inside a fenced block. Create a drop, then download the Markdown output with curl. The bundle is the file you hand to the assistant.',
    sections: [
      {
        heading: 'What a good context bundle contains',
        body: [
          {
            p: 'A bundle should answer three questions for the reader: what is the project, which files are involved, and what is the problem. Include the entry point, the modules the problem touches and the tests that show the expected behavior. Leave out generated files, lock files and vendored code, because they add size and rarely help.',
          },
          {
            p: 'Keep the paths exact. A reader can only follow a reference such as services/billing/invoice.ts if the path in the bundle matches the path in the project.',
          },
        ],
      },
      {
        heading: 'Build the bundle',
        body: [
          {
            ol: [
              'Choose the files. A folder pick keeps the structure, and a file pick lets you choose individual files.',
              'Create the drop and note the code it returns.',
              'Download the Markdown output into a local file.',
            ],
          },
          { code: 'curl -sL {origin}/<code>/md -o bundle.md' },
          {
            p: 'Open bundle.md once in an editor and check the first screen. The title and each path should appear in order, and each file should sit inside a fenced block. Fenced blocks let the reader see where a file starts and ends, even when the file contains its own headings.',
          },
        ],
      },
      {
        heading: 'Keep the bundle useful',
        body: [
          {
            ul: [
              'Write one short note at the top of the bundle that says what you want from the reader.',
              'Remove files that are not needed for the question. A smaller bundle gets a more focused answer.',
              'Re-create the bundle after you change a file. An old bundle keeps the old code.',
            ],
          },
          {
            p: 'A bundle is only as current as the drop it came from. When the code changes, make a new drop and a new bundle. Older drops are removed automatically, so the bundle you saved last week may not be available as a link any more.',
          },
        ],
      },
      {
        heading: 'Check for secrets',
        body: [
          {
            p: 'Search the bundle before you share it. Look for words such as key, token, secret, password and the prefixes of common API keys. Replace real values with placeholders. A bundle that holds a live credential should be treated as a leak, and the credential should be rotated.',
          },
        ],
      },
      {"heading": "Refresh the bundle in a script", "body": [{"p": "If you rebuild the bundle often, put the download in a small script so that each run gets the current drop. The script stops on the first failure, so you never keep an empty or partial bundle by accident."}, {"code": "set -e\ncurl -fsSL {origin}/<code>/md -o bundle.md\nwc -l bundle.md", "label": "Refresh the bundle"}]},
    ],
    withTermlink: [
      {
        p: 'Termlink produces the bundle for you. Every drop has a Markdown address, and that address returns one document with every file in the drop. The output keeps the file paths, so a bundle built from a folder is as navigable as the folder itself.',
      },
    ],
    faqs: [
      {
        q: 'Why Markdown and not a zip file?',
        a: 'Markdown is text, so an assistant or a person can read the contents directly without unpacking anything. A zip file is binary, and most chat tools cannot read it.',
      },
      {
        q: 'Can I make a bundle from files on my own computer without uploading?',
        a: 'Yes. Concatenate the files with a short script and fence each one by hand. Termlink is useful when you want a link that others, or an agent, can fetch.',
      },
      {
        q: 'What is the size limit for a bundle?',
        a: 'The bundle is limited by the drop it comes from. Guest drops allow 512 KB in total and up to 20 files.',
      },
    ],
    related: ['share-files-with-ai-coding-agents', 'send-multiple-files-to-chatgpt-or-claude', 'share-text-online-no-sign-up'],
  },
];
