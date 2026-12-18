import type { Guide } from './model';

export const AI_WAVE1: Guide[] = [
  {
    slug: 'share-files-with-claude-code',
    title: 'Share files with Claude Code',
    description:
      'Give Claude Code the files it needs from another machine. Pull a drop into a folder, check the list, then start the session in that project.',
    group: 'AI agents',
    answer:
      'Claude Code reads the files in the folder where you start it, so the simplest way to share code with it is to put the files in a folder on your machine first. Pull the files from a drop into an empty folder, check the listing, then run claude from inside that folder. Termlink writes the files in place with one command, and no upload to the model is needed beyond what you ask Claude Code to read.',
    sections: [
      {
        heading: 'How Claude Code finds files',
        body: [
          {
            p: 'Claude Code works in a project directory. When you start it from a folder, it can read the files in that folder and below it, and it asks before it changes files or runs commands that need your approval. Starting it in the wrong folder is the most common reason it cannot see the code you expect.',
          },
          {
            p: 'Install it with the official steps on the Anthropic site. The npm package name below is the one used in the Anthropic documentation at the time of writing, so confirm it there before you run it.',
          },
          {
            code: 'npm install -g @anthropic-ai/claude-code',
            label: 'Install (requires Node.js)',
          },
        ],
      },
      {
        heading: 'Pull the files into a clean folder',
        body: [
          {
            p: 'Use a new folder for each shared project. This keeps the code from mixing with your own work, and it makes it obvious what Claude Code is allowed to read. Run the pull command for your shell inside that folder, then list what arrived.',
          },
          {
            code: 'mkdir shared-project && cd shared-project',
            label: 'macOS and Linux',
          },
          {
            code: 'New-Item -ItemType Directory shared-project; Set-Location shared-project',
            label: 'PowerShell',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'PowerShell pull command',
          },
          {
            p: 'After the pull, list the folder. If the owner enabled file mode, the real files are in a subfolder named after the code. If the owner shared Markdown only, you get one Markdown file with every file under its path.',
          },
        ],
      },
      {
        heading: 'Start Claude Code in the right place',
        body: [
          {
            p: 'Once the files are in place, start Claude Code from the project folder. Ask it to list the files first, so you can check that it sees the same set you pulled. A short first prompt works well: name the entry point and ask what the program does.',
          },
          {
            table: {
              head: ['Step', 'What to check', 'Why it matters'],
              rows: [
                ['Folder', 'You are inside the pulled folder', 'Claude Code reads the working directory'],
                ['Listing', 'The file names match the drop', 'A missed file causes confusing answers'],
                ['Entry point', 'You name the main file', 'It gives the model a clear starting point'],
                ['Secrets', 'No keys or passwords in the files', 'Anything the model reads may end up in its context'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Keep the shared code safe',
        body: [
          {
            ul: [
              'Remove credentials, tokens and private keys before you create the drop.',
              'Pull into a folder you can delete when the task is finished.',
              'Review the commands Claude Code proposes before you approve them.',
              'Delete the local folder when you no longer need the code.',
            ],
          },
          {
            p: 'Claude Code is a useful reader and editor, but the code it sees is only as safe as the folder you gave it. Treat the shared files as you would any code you send to a colleague.',
          },
        ],
      },
      {
        heading: 'Plan a session around one question at a time',
        body: [
          {
            p: 'A coding session goes better when you decide what you want before you start. Choose one question or one small change, and give Claude Code the files for that question. When the answer is clear, move to the next question in the same session, or start a fresh session for an unrelated task. Long sessions with many unrelated files tend to produce vague answers, because the context fills with material that does not bear on the current question.',
          },
          {
            p: 'Ask for a plan before any change. A plan lists the files to touch, the reason for each change and the test that will show it works. Read the plan, correct it, and only then ask Claude Code to make the edits. This keeps you in control of the change and gives you a checklist to verify afterwards.',
          },
          {
            ul: [
              'Start with a question about how the code works, not a request to rewrite it.',
              'Ask for a written plan before any file is changed.',
              'Review each edit and run the project tests after accepting it.',
              'Start a new session when the task changes.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink gives Claude Code a clean set of files without an account or a zip step. Drop the folder on the site and send the 7-digit code. Guest drops hold up to 20 files and 512 KB in total, and expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux pull command',
      },
    ],
    faqs: [
      {
        q: 'Does Claude Code need the files to be uploaded to Anthropic?',
        a: 'Claude Code works on the files in your local project folder. Whatever it reads may be sent to the model as part of your session, so do not put secrets in the folder. Read the current Claude Code documentation for how data is handled.',
      },
      {
        q: 'Can I give Claude Code a whole project at once?',
        a: 'You can pull a whole project into the folder. For large projects, name the files that matter, because a focused task gets better answers than a request to read everything.',
      },
      {
        q: 'What if Claude Code cannot see my files?',
        a: 'Check that you started it inside the pulled folder, and list the folder to confirm the files are there. Starting it one level up is the usual cause.',
      },
    ],
    related: ['share-files-with-openai-codex-cli', 'give-claude-a-whole-project', 'share-files-with-ai-coding-agents'],
    published: '2026-12-18',
    keywords: ['share files with claude code', 'claude code project files', 'give claude code code'],
  },
  {
    slug: 'share-files-with-openai-codex-cli',
    title: 'Share files with OpenAI Codex CLI',
    description:
      'Give OpenAI Codex CLI a project from another machine. Pull the files into a folder, check the listing, then start Codex in that folder.',
    group: 'AI agents',
    answer:
      'OpenAI Codex CLI runs in a terminal and works on the code in the directory where you start it. To share code with it, pull the files into an empty folder on your machine, check the listing, then run codex from that folder. Termlink writes the files in place, so Codex sees the same layout the sender had.',
    sections: [
      {
        heading: 'Install and start Codex in a folder',
        body: [
          {
            p: 'Codex CLI is a command-line agent from OpenAI. Install it with the steps in the official documentation. The npm package below was the published name at the time of writing, so confirm it on the OpenAI site before you install.',
          },
          {
            code: 'npm install -g @openai/codex',
            label: 'Install (requires Node.js)',
          },
          {
            p: 'After installation, change into the project folder and run codex. It will read the files in the folder, propose changes and ask you before it applies them, depending on the approval mode you choose.',
          },
        ],
      },
      {
        heading: 'Bring the files in cleanly',
        body: [
          {
            p: 'A clean folder makes Codex more reliable. Create a new directory for each shared project, pull the files into it, and confirm that the layout matches what the sender described. A stray copy from an old version in the same folder can make the agent answer about the wrong code.',
          },
          {
            ol: [
              'Create a new empty folder for the project.',
              'Run the pull command for your shell inside it.',
              'List the folder and compare the names with the sender note.',
              'Start codex from that folder.',
            ],
          },
          {
            code: 'ls -R .',
            label: 'macOS and Linux listing',
          },
          {
            code: 'Get-ChildItem -Recurse .',
            label: 'PowerShell listing',
          },
        ],
      },
      {
        heading: 'Give Codex a clear first task',
        body: [
          {
            p: 'Agents work well with a specific goal. Name the entry point, say what you want to learn or change, and say how you will check the result. A task such as "read the entry file and list the functions it calls" is easier to verify than "look at everything".',
          },
          {
            table: {
              head: ['Goal', 'Good first prompt', 'Check afterwards'],
              rows: [
                ['Understand', 'Explain the entry file', 'Compare the answer with the code'],
                ['Find a bug', 'Run the tests and list failures', 'Re-run the tests yourself'],
                ['Change code', 'Make one small change and show the diff', 'Review the diff before you accept it'],
                ['Review', 'List risky spots without editing', 'Decide what to fix by hand'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Handle secrets and approvals',
        body: [
          {
            p: 'An agent that can run commands can also read every file in the folder. Keep credentials out of the shared project, and check which approval mode the agent is in before you let it run commands. When a command looks unfamiliar, stop and read it.',
          },
          {
            ul: [
              'Strip keys, tokens and connection strings from the files first.',
              'Keep the approval mode on the cautious setting for a shared project you did not write.',
              'Read every proposed command before you approve it.',
              'Delete the working folder when the task is done.',
            ],
          },
        ],
      },
      {
        heading: 'Read the output before you trust it',
        body: [
          {
            p: 'An agent can produce a confident answer that is wrong, especially about code it has read only in part. Treat every claim as a hypothesis until you have checked it. Open the file the agent cites, find the line, and confirm the behavior. For a change, run the tests, then read the diff in full. A short review habit catches most mistakes before they reach a shared branch.',
          },
          {
            code: 'git diff --stat',
            label: 'Summarize the changed files before reading the full diff',
          },
          {
            p: 'If the agent suggests a command you do not understand, do not run it. Ask the agent to explain what the command does, and to name the files it will touch. Only approve commands whose effect you can describe in one sentence.',
          },
        ],
      },
      {
        heading: 'Keep the working folder under control',
        body: [
          {
            p: 'Codex works inside the folder you start it in, so the folder itself is a boundary worth managing. Keep the shared project in its own directory, apart from your personal files and any repository you care about. When the task is finished, review what changed, copy anything you want to keep, and delete the folder. A separate folder means an agent cannot wander into unrelated work, and it makes cleanup a single step.',
          },
          {
            p: 'If the project depends on tools installed on your machine, note the versions in a short file at the top of the folder. Agents make better suggestions when they know which language version, package manager and test runner the project expects, and the note saves a round of questions.',
          },
          {
            ul: [
              'Use a separate directory for each shared project.',
              'Record the tool versions the project expects in a short note.',
              'Copy out anything you want to keep before deleting the folder.',
              'Do not point the agent at your home folder or a system directory.',
            ],
          },
          {
            p: 'These habits cost a minute at the start of a task and save much more time when something goes wrong at the end.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is a simple way to hand a project to Codex. The sender drops the folder, the 7-digit code goes to you, and one command writes the files into the folder you choose.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell pull command',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown file for a quick read',
      },
      {
        p: 'Guest drops accept up to 20 files and 512 KB in total, and they expire after 24 hours. Termlink accepts only text files.',
      },
    ],
    faqs: [
      {
        q: 'Do I need to be signed in to Codex to use shared files?',
        a: 'Codex needs its own setup and account, described in its documentation. The shared files do not change that setup. Termlink needs no account for the pull.',
      },
      {
        q: 'Can Codex read a zip file I send?',
        a: 'Agents generally read files in the folder, not inside an archive you have not extracted. Unpack the archive first, or use a drop of text files.',
      },
      {
        q: 'Is it safe to run codex on code from a stranger?',
        a: 'Be careful. Read the code before you let an agent run it, keep approvals on the cautious setting, and run unfamiliar code in an isolated environment.',
      },
    ],
    related: ['share-files-with-claude-code', 'share-files-with-gemini-cli', 'share-files-with-aider'],
    published: '2026-12-18',
    keywords: ['openai codex cli files', 'share code with codex', 'codex cli project'],
  },
  {
    slug: 'share-files-with-cursor',
    title: 'Share files with Cursor for project context',
    description:
      'Get project files into Cursor from another machine. Pull them into a folder, open it as a workspace, then add the right files to the chat context.',
    group: 'AI agents',
    answer:
      'Cursor is an AI code editor built on VS Code, and it uses the open workspace and the files you add to the chat as context. To share a project with it, pull the files into a folder on your machine, open that folder as the workspace, then add the files that matter to the chat. Termlink delivers the files with a single command.',
    sections: [
      {
        heading: 'Open the folder as the workspace',
        body: [
          {
            p: 'Cursor works well when the project is open as a workspace, because the file tree, search and the indexed code all come from that folder. Pull the files into an empty folder first, then use the File menu or the command line to open it. A workspace with the right layout gives the chat a true picture of the project.',
          },
          {
            code: 'cursor shared-project',
            label: 'Open a folder from the terminal (if the cursor command is installed)',
          },
          {
            p: 'If the command is not installed, open Cursor and choose the folder from the file dialog. The shell command is optional.',
          },
        ],
      },
      {
        heading: 'Pull the files on the right machine',
        body: [
          {
            p: 'Run the pull command in the folder that will become the workspace. On Windows, use PowerShell. On macOS or Linux, use a terminal. Then list the folder so the project tree is clear before you open it in the editor.',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'PowerShell pull command',
          },
          {
            code: 'curl -sL {origin}/<code>/sh | sh',
            label: 'macOS and Linux pull command',
          },
        ],
      },
      {
        heading: 'Add files to the chat deliberately',
        body: [
          {
            p: 'Cursor lets you add files and folders to the chat context from the editor. Start with the entry point, its direct imports and the test file that covers it. Adding the whole project at once can dilute the answer, so widen the set only when a question needs it.',
          },
          {
            table: {
              head: ['Question type', 'Files to add', 'Why'],
              rows: [
                ['Explain behavior', 'Entry file and direct imports', 'Small set, clear path'],
                ['Fix a failing test', 'Test file and the code it covers', 'Shows expected and actual behavior'],
                ['Refactor a module', 'The module and its callers', 'Prevents breaking a caller'],
                ['Plan a feature', 'Config and the closest existing feature', 'Matches project patterns'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Review edits before accepting them',
        body: [
          {
            p: 'An editor agent can propose multi-file changes. Read each diff before you accept it, and run the project tests after each accepted change. A change that looks correct in one file can break a caller in another, and the tests are the quickest way to see it.',
          },
          {
            ul: [
              'Accept changes in small batches.',
              'Run the tests after each batch.',
              'Revert any change you cannot explain.',
              'Remove the working folder when you finish with the shared code.',
            ],
          },
        ],
      },
      {
        heading: 'Use the project rules and notes',
        body: [
          {
            p: 'An editor agent works from the rules it is given as well as the code. If the project has conventions, such as a naming pattern, a test framework or a folder for generated code, write them into a short notes file at the root of the project. The agent reads that file as part of the context, so the answers follow the same conventions as the rest of the project.',
          },
          {
            p: 'Keep the notes short and specific. A list of five rules works better than a page of general advice, and each rule should name a file or a command the agent can check.',
          },
          {
            ul: [
              'Name the test command the project uses.',
              'Name the folders that hold generated code, so they are not edited by hand.',
              'Name the style rules that matter most to reviewers.',
            ],
          },
        ],
      },
      {
        heading: 'Work in small steps you can check',
        body: [
          {
            p: 'Editor agents can change many files at once, which is convenient and risky in equal measure. Ask for one change at a time, and check each change in the editor before you ask for the next. When a change touches a shared interface, run the tests immediately, because a broken caller often shows up only in a test. Small steps keep the history readable and make a mistake easy to undo.',
          },
          {
            p: 'Keep a clean state to return to. Commit the shared snapshot to a local repository before the first change, so you can compare any later state with the original.',
          },
          {
            code: 'git add -A && git commit -m "Shared snapshot"',
            label: 'Record the snapshot before the first change (macOS and Linux)',
          },
          {
            p: 'The commit is local and private to your machine. It is a simple safety net that costs nothing and gives you a point to return to.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink gives Cursor a clean folder to open. The sender drops the project, and you pull it into a new folder that becomes the workspace. Guest drops hold up to 20 files and 512 KB in total and expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown file to paste into the chat if you prefer',
      },
    ],
    faqs: [
      {
        q: 'Can Cursor read a zip archive directly?',
        a: 'Not in the way it reads a folder. Extract the archive into a folder, then open the folder as the workspace.',
      },
      {
        q: 'Should I add the whole project to the chat?',
        a: 'Usually not. Add the files the question needs. A focused context gives clearer answers and keeps the model from mixing unrelated code.',
      },
      {
        q: 'Do I need Cursor to use Termlink?',
        a: 'No. Termlink works with any editor. The pull command only writes files into a folder on your machine.',
      },
    ],
    related: ['share-files-with-github-copilot-chat', 'share-files-with-claude-code', 'share-files-with-aider'],
    published: '2026-12-18',
    keywords: ['share files with cursor', 'cursor project context', 'cursor workspace files'],
  },
  {
    slug: 'share-files-with-github-copilot-chat',
    title: 'Share files with GitHub Copilot Chat',
    description:
      'Bring shared code into GitHub Copilot Chat in VS Code. Pull the files, open the folder, and attach the right files to the chat.',
    group: 'AI agents',
    answer:
      'GitHub Copilot Chat runs inside VS Code and answers questions about the files you attach or the workspace you have open. To use shared code, pull the files into a folder, open that folder in VS Code, then attach the files that matter with the chat context tools. Termlink writes the files in place, so Copilot sees the same layout the sender had.',
    sections: [
      {
        heading: 'Open the pulled folder in VS Code',
        body: [
          {
            p: 'Copilot Chat uses the workspace you open, so put the shared files in an empty folder and open that folder in VS Code before you start a chat. A clean workspace means the answers refer to the project you were given and not to an older copy on your machine.',
          },
          {
            code: 'code shared-project',
            label: 'Open a folder from the terminal (if the code command is installed)',
          },
          {
            p: 'You can also choose File, Open Folder in VS Code. Either way, check the Explorer panel to confirm the files are listed.',
          },
        ],
      },
      {
        heading: 'Pull the files with one command',
        body: [
          {
            p: 'Run the pull command for your shell inside the folder. The command writes the files it receives, and it does not overwrite files in the root of the folder. Afterwards, open the entry file so it is ready to attach.',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'PowerShell pull command',
          },
          {
            code: 'curl -sL {origin}/<code>/sh | sh',
            label: 'macOS and Linux pull command',
          },
        ],
      },
      {
        heading: 'Attach the right files to the chat',
        body: [
          {
            p: 'Copilot Chat accepts files as context, and it can use the open workspace when you ask a question about the project. Attach the files that the question depends on rather than the whole tree. The chat answers better when the context is focused.',
          },
          {
            ul: [
              'Attach the entry file for questions about what the program does.',
              'Attach the failing test and its target for questions about a bug.',
              'Attach the configuration file for questions about setup.',
              'Use the workspace context for questions that span several folders.',
            ],
          },
          {
            p: 'Check the answer against the code. An assistant can misread a function that is defined in a file you did not attach, so confirm any claim that matters.',
          },
        ],
      },
      {
        heading: 'Keep the workspace tidy',
        body: [
          {
            p: 'A shared workspace should hold only what the chat needs. Remove the folder after you finish, and do not paste secrets into the chat. Chat history may keep text that you sent, so treat it as a record of the conversation.',
          },
        ],
      },
      {
        heading: 'Ask about one file at a time',
        body: [
          {
            p: 'Chat answers are easiest to check when they are about one file. Open the file, select the function you care about and ask about that selection. Copilot can then base its answer on the code in front of it, and you can compare the explanation with the lines directly. Broad questions about a whole folder tend to produce general answers that are hard to verify.',
          },
          {
            p: 'When a suggestion touches several files, ask for the list of files first. Review the list, then ask for the change one file at a time. This keeps each step small enough to test.',
          },
          {
            ol: [
              'Select the code you want to discuss.',
              'Ask a specific question about that selection.',
              'Check the answer against the lines in the editor.',
              'Ask for the change file by file, and test after each one.',
            ],
          },
        ],
      },
      {
        heading: 'Separate explanation from change',
        body: [
          {
            p: 'It helps to keep two kinds of question apart. A question that asks how something works should get an answer you can verify against the code, and it should not change any file. A question that asks for a change should name the file and the behavior you want. Mixing the two in one message often produces an edit when you wanted an explanation, or an explanation when you wanted a fix.',
          },
          {
            p: 'Start with explanation questions until you understand the code, then move to change requests. By the time you ask for an edit, you will know which lines matter and can judge the suggestion quickly.',
          },
          {
            ul: [
              'Explanation: "What does this function return, and when?"',
              'Change: "Update this function so it returns an empty list when the input is missing."',
              'Review: "List the risks in this diff, without editing anything."',
            ],
          },
          {
            p: 'Clear wording like this makes the answer easier to check, and it keeps the editor in the state you expect.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is a quick way to put a project into VS Code without an account. The sender drops the folder, you pull it with the code, and Copilot Chat sees the files in your workspace. Guest drops accept 20 files and 512 KB in total and expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown file to attach as a single context file',
      },
    ],
    faqs: [
      {
        q: 'Do I need a GitHub account to use Copilot Chat with a Termlink drop?',
        a: 'Copilot needs its own account and subscription, as described in GitHub documentation. Termlink needs no account, and the pull only writes files to your machine.',
      },
      {
        q: 'Why does Copilot answer about the wrong code?',
        a: 'Often the workspace is an old folder, or the files were attached from another copy. Open the correct folder and attach the files again.',
      },
      {
        q: 'Can I attach a folder instead of single files?',
        a: 'Check the current Copilot Chat options in VS Code, because the attachment choices can change between releases. Attaching the specific files is always the most reliable.',
      },
    ],
    related: ['share-files-with-cursor', 'share-files-with-claude-code', 'markdown-context-for-llms'],
    published: '2026-12-18',
    keywords: ['copilot chat share files', 'github copilot project files', 'vs code copilot context'],
  },
  {
    slug: 'share-files-with-gemini-cli',
    title: 'Share files with Gemini CLI in your terminal',
    description:
      'Share a code project with Gemini CLI. Pull the files into a folder, start Gemini in that folder, and reference the files you need.',
    group: 'AI agents',
    answer:
      'Gemini CLI is a terminal agent from Google that works on files in the folder where you start it. To share a project with it, pull the files into an empty folder on your machine, check the listing, then run gemini from that folder. Termlink writes the files in place, so the agent starts from the same layout the sender used.',
    sections: [
      {
        heading: 'Install Gemini CLI',
        body: [
          {
            p: 'Gemini CLI is a command-line tool with its own installation steps and sign-in options. The npm package name below was the one published at the time of writing, so confirm it in the official documentation before you install it.',
          },
          {
            code: 'npm install -g @google/gemini-cli',
            label: 'Install (requires Node.js)',
          },
          {
            p: 'After installation, sign in as the documentation describes, then change into your project folder before you start the tool.',
          },
        ],
      },
      {
        heading: 'Pull the project into a fresh folder',
        body: [
          {
            p: 'Start with a new folder so the agent cannot mix the shared code with another project. The pull command writes the files into the current folder, so change into the new folder first.',
          },
          {
            code: 'mkdir shared-project && cd shared-project',
            label: 'macOS and Linux',
          },
          {
            code: 'New-Item -ItemType Directory shared-project; Set-Location shared-project',
            label: 'PowerShell',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'PowerShell pull command',
          },
          {
            p: 'List the files to confirm the set is complete. If you expected a folder and it is missing, ask the sender to check the drop before you start the agent.',
          },
        ],
      },
      {
        heading: 'Reference files in your prompt',
        body: [
          {
            p: 'Gemini CLI accepts file references in a prompt, so you can point the agent at the files that matter. Name the entry point and the question. Keep the reference list short, because a focused prompt gives a clearer answer.',
          },
          {
            table: {
              head: ['Task', 'What to reference', 'What to ask'],
              rows: [
                ['Explain', 'Entry file', 'What the program does, step by step'],
                ['Debug', 'Failing file and its test', 'Why the test fails, with the cause'],
                ['Document', 'Public module file', 'A short usage example'],
                ['Review', 'Changed files only', 'Risks, without editing anything'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Protect secrets and review changes',
        body: [
          {
            p: 'An agent that reads a folder can read every secret in it. Remove credentials before you pull the project, and keep the working folder separate from your real repository. Read every change the agent proposes, and run the tests yourself before you accept it.',
          },
          {
            ul: [
              'Remove keys, tokens and passwords from the shared files.',
              'Pull the project into a folder you can delete.',
              'Review each proposed change before accepting it.',
              'Run the tests yourself as a final check.',
            ],
          },
        ],
      },
      {
        heading: 'Check the context the agent actually used',
        body: [
          {
            p: 'Agents do not always use every file you point them at. A reference may be too large, a path may be misspelled, or the agent may skip a file it considers less relevant. Ask the agent to list the files it read before it answers, and compare that list with the set you intended. A missing file is a common reason for a wrong answer, and the list makes the gap visible.',
          },
          {
            p: 'If an answer depends on a file the agent did not read, add that file explicitly and ask the question again. Repeating a question with better context is usually faster than debugging a long reply.',
          },
        ],
      },
      {
        heading: 'Use a project note for standing instructions',
        body: [
          {
            p: 'Agents read standing instructions from a note in the project folder, so you do not have to repeat the same rules in every prompt. Write the rules you always want followed: the test command, the style conventions, the folders that must not be edited, and the way the agent should report its findings. The note is plain text, and it travels with the files when you share the project.',
          },
          {
            p: 'Keep the note short. A handful of specific rules is easier to follow than a long essay, and each rule should be something the agent can check against the code.',
          },
          {
            ul: [
              'Name the command that runs the tests.',
              'Name the folders that hold generated output.',
              'Say how to report uncertainty, for example by listing unknowns.',
            ],
          },
          {
            p: 'A note like this turns a one-off prompt into a repeatable process, which matters when the same project is shared more than once.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink keeps the paths of the files you share, so Gemini CLI sees the same folder structure the sender had. Guest drops accept up to 20 files and 512 KB in total and expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux pull command',
      },
    ],
    faqs: [
      {
        q: 'Does Gemini CLI need an account to read shared files?',
        a: 'Gemini CLI has its own sign-in and usage terms, described in its documentation. The shared files do not change those terms. Termlink needs no account for the pull.',
      },
      {
        q: 'Can I give Gemini CLI a single Markdown file instead?',
        a: 'Yes. The Markdown endpoint returns one file with every text file under its path. It is useful for a quick read or when you only need context.',
      },
      {
        q: 'Where should I start the agent?',
        a: 'Start it in the folder that holds the pulled files, not in your home folder. Starting it in the wrong place is the usual reason it cannot see the code.',
      },
    ],
    related: ['share-files-with-openai-codex-cli', 'share-files-with-aider', 'markdown-context-for-llms'],
    published: '2026-12-18',
    keywords: ['gemini cli share files', 'gemini cli project', 'share code with gemini'],
  },
  {
    slug: 'share-files-with-aider',
    title: 'Share files with Aider for code edits',
    description:
      'Use shared files with Aider, the terminal pair programmer. Pull the code into a folder, add the files to the session, and review each change.',
    group: 'AI agents',
    answer:
      'Aider is an open-source terminal tool that edits code in a git repository and can work with the files you add to a session. To use shared code with it, pull the files into a folder, initialize a git repository there if you want Aider to commit its changes, then start aider with the files you need. Termlink writes the files in place with one command.',
    sections: [
      {
        heading: 'Install Aider and start a session',
        body: [
          {
            p: 'Aider is a Python tool, so it is usually installed with pip. Check the project documentation for the current install steps and the supported Python version before you install.',
          },
          {
            code: 'pip install aider-chat',
            label: 'Install (requires Python and pip)',
          },
          {
            p: 'Start Aider with the files it should edit. Files you name on the command line are added to the chat, and you can add more during the session with a command.',
          },
          {
            code: 'aider src/app.py tests/test_app.py',
            label: 'Start a session with two files',
          },
        ],
      },
      {
        heading: 'Create a clean working copy',
        body: [
          {
            p: 'Aider works well inside a git repository, because each change can be committed and reverted. Pull the shared files into a new folder and create a repository there. The first commit then records exactly what you received, which gives you a clear point to return to.',
          },
          {
            code: 'git init && git add . && git commit -m "Shared snapshot"',
            label: 'macOS and Linux, after the pull',
          },
          {
            code: 'git init; git add .; git commit -m "Shared snapshot"',
            label: 'PowerShell, after the pull',
          },
          {
            p: 'The commit needs a configured git identity on your machine. Set one if git asks for it, then run the commands above.',
          },
        ],
      },
      {
        heading: 'Add files on purpose',
        body: [
          {
            p: 'Aider sends the files in the session to the model, so add only what a task needs. A wide set slows the session and makes edits less focused. Add one module and its test, make the change, then add the next file only when the work requires it.',
          },
          {
            ul: [
              'Name the files on the command line that the first task needs.',
              'Use the add command inside the session for files you discover later.',
              'Drop a file from the session when it is no longer relevant.',
              'Read the diff after each change before you move on.',
            ],
          },
        ],
      },
      {
        heading: 'Undo what you do not want',
        body: [
          {
            p: 'Because Aider commits its changes, you can revert a change you do not like. The shared snapshot commit is your safe point. Keep the working folder separate from any real repository, and delete it when the task is done.',
          },
          {
            code: 'git log --oneline',
            label: 'List the commits, including the snapshot',
          },
        ],
      },
      {
        heading: 'Choose a model and an editing style on purpose',
        body: [
          {
            p: 'Aider can work with several language models, and it has settings for how it edits files. Pick the model and the editing style before a session, and keep them the same across a related set of tasks. Switching models mid-task makes it hard to tell which change came from which model, and the commit history becomes harder to read.',
          },
          {
            p: 'Read the current Aider documentation for the list of supported models and the option names, because they change between releases. A short note in your project records which settings you used.',
          },
          {
            ul: [
              'Record the model and editing settings at the top of your session notes.',
              'Keep one task per session where you can.',
              'Use the commit history to review what each model changed.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the session notes with the project',
        body: [
          {
            p: 'Aider sessions produce a history of commits, and that history is most useful when you can connect each commit to the reason behind it. Keep a short notes file in the project that records the task, the files involved and the outcome of each session. Write it while the context is fresh, because a day later the reason for a change is often lost.',
          },
          {
            p: 'Use the same notes file for every session on the project. A reader can then see the progress over time, and a new person joining the task can catch up in a few minutes.',
          },
          {
            ol: [
              'Write the task and the files you added before the session.',
              'Note any decision the model made that you changed.',
              'Record the outcome and the tests that passed.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink gives Aider a clean folder with the files at their paths. The sender drops the project, you pull it, and the git commit records the snapshot. Guest drops hold up to 20 files and 512 KB in total and expire after 24 hours.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell pull command',
      },
    ],
    faqs: [
      {
        q: 'Do I need git to use Aider with shared files?',
        a: 'Aider is designed around git, and it is much safer with one. Without a repository you lose the easy undo that commits provide, so create one for any shared project.',
      },
      {
        q: 'Which files should I add first?',
        a: 'Start with the file the task changes and its test. Add callers or config only when the change needs them.',
      },
      {
        q: 'Can Aider run the shared code?',
        a: 'Aider can run commands you approve, but read the code first. Run unfamiliar code in an isolated environment.',
      },
    ],
    related: ['share-files-with-openai-codex-cli', 'share-files-with-gemini-cli', 'share-files-with-cursor'],
    published: '2026-12-18',
    keywords: ['aider share files', 'aider project files', 'share code with aider'],
  },
];
