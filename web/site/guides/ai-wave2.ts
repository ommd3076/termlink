import type { Guide } from './model';

export const AI_WAVE2: Guide[] = [
  {
    slug: 'give-chatgpt-a-whole-project',
    title: 'Give ChatGPT a whole project, step by step',
    description:
      'Give ChatGPT a whole code project in a few steps. Pull the files, bundle them as text, then attach a focused set with a clear task.',
    group: 'AI agents',
    answer:
      'To give ChatGPT a whole project, do not attach a zip and hope it reads well. Pull or gather the text files into one folder, bundle them into a single Markdown file with each file under its path, and attach that file with a clear task. If the project is too large for one message, split it by feature and ask focused questions about each part.',
    sections: [
      {
        heading: 'Why a zip is a weak attachment',
        body: [
          {
            p: 'A zip archive is opaque to a chat model until someone extracts it, and the model may not read every file inside. Paths can be lost, and binary files add noise. A text bundle with a heading for each file is easier for the model to follow, because each file starts with its name and its folder.',
          },
          {
            p: 'Before you attach anything, decide what the model needs to see. A project often contains generated folders, lock files and dependencies that add size without adding meaning. Leave them out, and say in your prompt what was left out so the model does not guess.',
          },
        ],
      },
      {
        heading: 'Gather the project as text',
        body: [
          {
            p: 'Start from a clean folder that holds only the source files you want the model to read. If you have a drop from a colleague, pull it into a new folder. Then list the files so you can confirm the set before you bundle it.',
          },
          {
            code: 'find ./project -type f -not -path "*/node_modules/*" -not -path "*/.git/*" | sort',
            label: 'macOS and Linux list, leaving out dependencies and git data',
          },
          {
            code: 'Get-ChildItem -Recurse -File .\\project | Where-Object { $_.FullName -notmatch "node_modules|\\.git" }',
            label: 'PowerShell list, leaving out dependencies and git data',
          },
          {
            p: 'Remove files that hold secrets. A project often has a local environment file or a configuration with a token, and both must stay out of any chat.',
          },
        ],
      },
      {
        heading: 'Bundle the files with their paths',
        body: [
          {
            p: 'A bundle is one Markdown file that lists every file under a heading with its path, then shows the content in a fenced block. The headings let the model refer to a file by name. Keep the order sensible: entry point first, then the modules it uses, then tests and configuration.',
          },
          {
            table: {
              head: ['Section of the bundle', 'What it holds', 'Why it helps'],
              rows: [
                ['Overview', 'One paragraph on what the project does', 'Gives the model the goal first'],
                ['File tree', 'The list of paths', 'Lets the model see structure at a glance'],
                ['Files', 'Each file under its path, in a code block', 'Keeps names and context together'],
                ['Task', 'The question or change you want', 'Focuses the answer'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Ask focused questions',
        body: [
          {
            p: 'Attach the bundle, then ask one question at a time. Start with an explanation of the entry point, then ask for a change in a single module. If the project is larger than the chat accepts, split the bundle by feature and keep each part to a few related files.',
          },
          {
            ul: [
              'Ask for an overview first, then for one module at a time.',
              'Name the file you want changed and the behavior you expect.',
              'Ask the model to say which files it relied on.',
              'Check every suggested change against the real code before you use it.',
            ],
          },
        ],
      },
      {
        heading: 'Check what the model says it read',
        body: [
          {
            p: 'When you attach a bundle, ask the model to list the files it used for each answer. If a file it names is missing from the bundle, or a file it should have used is absent, you have found a gap in the context. Chat models summarize, and a summary can invent a function or a file that does not exist, so confirm every name against the real project before you act on it.',
          },
          {
            p: 'For a long project, ask for a short map first: the main modules, what each one does and how they connect. Use that map to pick the next question, and attach only the files that question needs. This approach keeps each conversation small and the answers accountable to the code.',
          },
        ],
      },
      {
        heading: 'Choose what to leave out',
        body: [
          {
            p: 'Leaving files out is as important as including the right ones. Lock files, minified output, large data files, images and generated code rarely help an answer and can crowd out the code you care about. Write a short line in the overview that names what you left out and why, so the model does not assume that a missing file is a bug in the project.',
          },
          {
            p: 'Be careful with test fixtures and sample data. They can be useful for understanding behavior, but they can also contain real personal data. Replace real values with made-up ones before you attach them.',
          },
          {
            ul: [
              'Lock files and dependency folders: leave out.',
              'Generated and minified output: leave out.',
              'Test fixtures with real data: replace the values first.',
              'Images and binary assets: describe them in one line instead.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink can deliver the project as one Markdown file, so you do not need to build the bundle by hand. The sender drops the files, and you fetch the Markdown with one command. Guest drops accept 20 files and 512 KB in total, and they expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o project.md',
        label: 'Fetch the project as one Markdown file (macOS and Linux)',
      },
      {
        code: 'curl.exe -sL {origin}/<code>/md -o project.md',
        label: 'Fetch the project as one Markdown file (Windows, using curl.exe)',
      },
    ],
    faqs: [
      {
        q: 'What is the largest project I can give ChatGPT?',
        a: 'Limits depend on the model and the product you use, and they change over time. Check the current limits in the product you use, and split large projects into parts.',
      },
      {
        q: 'Why not just paste every file in the chat?',
        a: 'Pasting works for a few files, but the paths and boundaries get lost. A single bundle keeps each file labelled, which makes the answers easier to check.',
      },
      {
        q: 'Should I include tests?',
        a: 'Include the tests that cover the area you ask about. They show the expected behavior, which often answers questions faster than reading the code.',
      },
    ],
    related: ['give-claude-a-whole-project', 'send-multiple-files-to-chatgpt-or-claude', 'markdown-context-for-llms'],
    published: '2026-12-18',
    keywords: ['give chatgpt a project', 'chatgpt whole codebase', 'share project with chatgpt'],
  },
  {
    slug: 'give-claude-a-whole-project',
    title: 'Give Claude a whole project to read',
    description:
      'Give Claude a whole code project to read. Choose between a Claude Code folder and one Markdown bundle, then ask focused questions.',
    group: 'AI agents',
    answer:
      'There are two good ways to give Claude a whole project. In Claude Code, pull the files into a folder and start Claude there, so it reads the files directly. In a chat, bundle the text files into one Markdown document with a heading for each file and attach it with a clear task. Either way, keep secrets out and ask focused questions.',
    sections: [
      {
        heading: 'Choose the method by the tool',
        body: [
          {
            p: 'Claude Code works on a folder on your machine, so a folder of files is the natural input. A chat window works well with a single text document, because it is easier to attach and easier to read. Pick the method that matches the tool you are using rather than forcing one format into both.',
          },
          {
            table: {
              head: ['Tool', 'Suited input', 'Watch for'],
              rows: [
                ['Claude Code', 'The project folder', 'Starting it one level too high'],
                ['Claude chat', 'One Markdown bundle', 'Size limits in the product'],
                ['Claude with a file upload', 'Several text files', 'Missing paths in file names'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Set up the project folder',
        body: [
          {
            p: 'Pull the project into a clean folder. Remove generated output and dependency folders from the copy you give Claude, because they add size and rarely help the answer. Keep the folder structure exactly as it arrived, since paths matter for imports and for explaining behavior.',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'PowerShell pull command',
          },
          {
            code: 'curl -sL {origin}/<code>/sh | sh',
            label: 'macOS and Linux pull command',
          },
          {
            p: 'After the pull, start Claude Code inside the folder and ask it to list the project first. That confirms it sees the same files you pulled.',
          },
        ],
      },
      {
        heading: 'Build a bundle for a chat window',
        body: [
          {
            p: 'For a chat, a single Markdown bundle is the most reliable form. Each file gets a heading with its path, followed by its content in a fenced block with a language tag. Put a short overview at the top, and a task at the bottom, so the model knows what to do with the code.',
          },
          {
            ol: [
              'Write a two-line overview of what the project does.',
              'Add each text file under a heading with its path.',
              'Put the entry point first and the tests last.',
              'End with one specific question or change.',
            ],
          },
        ],
      },
      {
        heading: 'Ask for answers you can check',
        body: [
          {
            p: 'A good question names a file, a behavior and the result you expect. Ask Claude to point to the lines it relied on, and check those lines yourself. For changes, ask for a diff or a list of edits rather than a full rewrite, so the change is easy to review.',
          },
          {
            ul: [
              'Ask which files the answer depends on.',
              'Ask for a diff, not a complete file, for any change.',
              'Run the tests after every accepted change.',
              'Delete the local copy and the bundle once the task is finished.',
            ],
          },
        ],
      },
      {
        heading: 'Use a glossary for project terms',
        body: [
          {
            p: 'Projects often use names that only make sense inside the team, such as an internal module name, a shorthand for a service or a domain term. A short glossary at the top of the bundle saves repeated explanations and prevents the model from guessing what a name means. Keep it to ten or fifteen entries, each one a single sentence.',
          },
          {
            p: 'Update the glossary when the project changes. An outdated term is worse than no term, because the model will confidently follow the old meaning.',
          },
        ],
      },
      {
        heading: 'Ask for the answer in a format you can use',
        body: [
          {
            p: 'When you ask a question about a project, say what form the answer should take. A list of files and their roles is useful for orientation. A table comparing two functions helps a review. A proposed diff is the right form for a change. Naming the format at the start avoids long replies that you then have to reshape by hand.',
          },
          {
            p: 'Ask for the answer to include a short confidence note, so you know which claims the model is sure of and which it inferred. That note tells you where to look first when you check the answer.',
          },
          {
            ul: [
              'Orientation: a list of files with one line on each.',
              'Review: a table of risks with the file and line for each.',
              'Change: a diff, not a full rewritten file.',
              'Any answer: a note on what the model was unsure about.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink gives you the project as files or as one Markdown document. The sender drops the folder, and you pull it with one command for Claude Code, or fetch a single Markdown file for a chat. Guest drops accept up to 20 files and 512 KB in total and expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown document for a chat window',
      },
    ],
    faqs: [
      {
        q: 'Is it better to use Claude Code or a chat for a whole project?',
        a: 'Claude Code is better when the work involves many files and commands, because it reads the folder directly. A chat is fine for questions about a small or medium project.',
      },
      {
        q: 'Will Claude see the files in a Termlink drop automatically?',
        a: 'No. A drop is a place to fetch files from. You still need to pull them into a folder for Claude Code, or fetch the Markdown and attach it in the chat.',
      },
      {
        q: 'How do I keep secrets out?',
        a: 'Remove keys, tokens and connection strings from the files before you create the drop. Anything the model reads may be part of the conversation, so check every file first.',
      },
    ],
    related: ['share-files-with-claude-code', 'give-chatgpt-a-whole-project', 'ai-context-bundle-markdown'],
    published: '2026-12-18',
    keywords: ['give claude a project', 'claude whole codebase', 'share project with claude'],
  },
  {
    slug: 'what-is-llms-txt',
    title: 'What is llms.txt and does it matter?',
    description:
      'What is llms.txt? Learn what this proposed Markdown index for AI tools does, how it differs from robots.txt, and how to decide if you need one.',
    group: 'AI agents',
    answer:
      'llms.txt is a proposed plain-text file, written in Markdown, that sits at the root of a website and points language models to the most useful pages and documents. It was proposed as a convention in 2024 and is not a web standard that every crawler follows. It is a helpful index for documentation-heavy sites, and it does not replace robots.txt or a sitemap.',
    sections: [
      {
        heading: 'What the file contains',
        body: [
          {
            p: 'An llms.txt file starts with a title and a short summary, then lists sections of links with a one-line description for each. The idea is to give a model a compact map of the site, with links to a clean Markdown version of each page where one exists. A reader can see the structure without crawling every page.',
          },
          {
            code: '# Example Docs\n\n> Short summary of what the product does.\n\n## Guides\n- [Install](https://example.com/install.md): Setup steps\n- [API](https://example.com/api.md): Endpoints and examples',
            label: 'A minimal llms.txt layout',
          },
        ],
      },
      {
        heading: 'How it differs from other files',
        body: [
          {
            table: {
              head: ['File', 'Purpose', 'Who reads it'],
              rows: [
                ['robots.txt', 'Tells crawlers which paths they may visit', 'Search and other crawlers'],
                ['sitemap.xml', 'Lists the URLs you want indexed', 'Search engines'],
                ['llms.txt', 'Lists the most useful content for models', 'Tools and models that choose to use it'],
              ],
            },
          },
          {
            p: 'llms.txt does not control access. Use robots.txt to limit crawlers, and use a sitemap for search engines. Adoption of llms.txt varies, so do not assume every AI tool reads it.',
          },
        ],
      },
      {
        heading: 'Does your site need one',
        body: [
          {
            ul: [
              'Yes, if you publish documentation that people ask AI tools about often.',
              'Maybe, if you have a guides section that answers common questions.',
              'Not yet, if the site is a single landing page with no reference content.',
            ],
          },
          {
            p: 'The cost is small: one text file and a short list. The benefit depends on whether the tools you care about use it, so treat it as a useful habit rather than a promised result.',
          },
        ],
      },
      {
        heading: 'Keep it accurate',
        body: [
          {
            p: 'An index is only useful when its links work. Review the file when you add or remove pages, and keep the descriptions short and factual. A stale index that points to missing pages is worse than none, because it sends a model to the wrong place.',
          },
          {
            code: 'curl -sI https://example.com/llms.txt | head -n 1',
            label: 'Check that the file is served (macOS and Linux)',
          },
        ],
      },
      {
        heading: 'Write the descriptions for a model reader',
        body: [
          {
            p: 'Each link in an llms.txt file carries a short description, and that description is the part a model reads to decide whether to open the page. Write it as a plain statement of what the page contains, for example "setup steps for the command-line tool" rather than a slogan. Avoid marketing language, because it gives a model little to work with.',
          },
          {
            p: 'Group the links under headings that match the way people ask questions, such as setup, reference and troubleshooting. A model that scans the headings can then find the right section without reading the whole list.',
          },
          {
            ul: [
              'Use plain descriptions that say what the page holds.',
              'Group links by the questions people ask.',
              'Link to the Markdown version of a page when one exists.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the file in step with the site',
        body: [
          {
            p: 'An index goes stale when pages move, get renamed or are removed. Treat the llms.txt file as part of the release process. When a page changes its address or its purpose, update the matching line. When a page is removed, remove its line the same day, so the index never points to a dead end.',
          },
          {
            p: 'A simple check can run in the same pipeline as your other tests. It fetches each link in the file and reports any that do not return a success status. Catching a broken link before a release is much cheaper than explaining it later to a reader who followed it.',
          },
          {
            ul: [
              'Update the file in the same change that moves or renames a page.',
              'Remove lines for pages that no longer exist.',
              'Run a link check before each release.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink publishes a Markdown endpoint for each drop, so a tool or an agent can fetch one document with a single request. That is the same idea llms.txt uses for sites: a plain Markdown page a model can read directly.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'Fetch one drop as a Markdown document',
      },
    ],
    faqs: [
      {
        q: 'Who created llms.txt?',
        a: 'The convention was proposed in 2024 by Jeremy Howard, and the proposal is published at llmstxt.org. Read the proposal for its current wording.',
      },
      {
        q: 'Does llms.txt improve search rankings?',
        a: 'Do not rely on it for rankings. Search engines have their own guidance. llms.txt is an index for AI tools, and its effect depends on whether those tools use it.',
      },
      {
        q: 'Where does the file go?',
        a: 'Place it at the root of the domain, so it is served at /llms.txt. Keep it plain text in Markdown format.',
      },
    ],
    related: ['markdown-context-for-llms', 'ai-agent-fetch-files-from-url', 'share-code-with-ai-without-uploading-zip'],
    published: '2026-12-18',
    keywords: ['what is llms.txt', 'llms.txt explained', 'llms.txt vs robots.txt'],
  },
  {
    slug: 'markdown-context-for-llms',
    title: 'Markdown context files for LLMs',
    description:
      'Write Markdown context files that help an LLM understand your code. Use headings, file paths and fenced blocks, and keep each file focused.',
    group: 'AI agents',
    answer:
      'A Markdown context file gives a language model a clear, labelled view of your project. Use a heading for each file with its path, put the content in a fenced code block with a language tag, and add a short overview at the top. Markdown works well because models read it easily, and it keeps the file boundaries obvious.',
    sections: [
      {
        heading: 'Structure the document',
        body: [
          {
            p: 'A good context file has three parts: an overview, a file index and the files themselves. The overview explains the goal in a few sentences. The index lists every path so the model knows the shape of the project. The files follow in a fixed order, with each one under its own heading.',
          },
          {
            code: '# Project context\n\nOverview: a small API that stores notes.\n\n## Files\n- src/server.js\n- src/db.js\n\n## src/server.js\n\n```js\n// file content here\n```',
            label: 'Skeleton of a context file',
          },
        ],
      },
      {
        heading: 'Use fenced blocks correctly',
        body: [
          {
            p: 'Put each file inside a fenced block with a language tag, such as js, py or json. The tag helps the model read the syntax, and the fence marks where the file starts and ends. If a file contains triple backticks, use a longer fence so the block does not close early.',
          },
          {
            ul: [
              'Use the language tag that matches the file type.',
              'Keep one file per block, so boundaries stay clear.',
              'Use a longer fence if the content contains triple backticks.',
              'Do not edit the file content while bundling it.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the context focused',
        body: [
          {
            p: 'More context is not always better. A file that is irrelevant to the question adds noise and can lead the model to the wrong answer. Build the context for a task: the entry point, the files it imports, and the tests for the behavior you care about. Rebuild it for each new task.',
          },
          {
            table: {
              head: ['Context item', 'Include?', 'Reason'],
              rows: [
                ['Entry point', 'Yes', 'Shows how the program starts'],
                ['Direct imports', 'Yes, for the task', 'Explains the dependencies'],
                ['Generated output', 'No', 'Large and rarely useful'],
                ['Secrets and keys', 'Never', 'Must not leave your machine'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Refresh and check the bundle',
        body: [
          {
            p: 'A context file goes stale as the code changes. Rebuild it after each important change, and check that the paths in the index match the headings. A small mismatch can confuse a model that uses the index to find files.',
          },
        ],
      },
      {
        heading: 'Avoid common formatting problems',
        body: [
          {
            p: 'A few formatting habits make context files much easier to use. Keep one heading level for each file, so the structure does not nest in confusing ways. Do not add commentary inside the code blocks, because it can be read as part of the file. Remove trailing whitespace and normalize line endings so the content matches what the file contains on disk.',
          },
          {
            p: 'Check that the bundle opens cleanly in a Markdown viewer. A broken fence shows up as a large block of text, and fixing it early saves confusion later.',
          },
          {
            ul: [
              'One heading level for each file.',
              'No commentary inside code blocks.',
              'Consistent line endings across all files.',
            ],
          },
        ],
      },
      {
        heading: 'Include a table of contents for large bundles',
        body: [
          {
            p: 'A large bundle benefits from a table of contents near the top. List each file as a link to its heading, so a reader can jump to the file they need. A model also uses the list to find the right file quickly, and a person checking the answer can confirm it against the list in seconds.',
          },
          {
            p: 'Generate the table of contents from the same list of files that builds the bundle. A hand-written list drifts out of step with the content, and a mismatch is confusing even when it is small.',
          },
          {
            ul: [
              'Generate the list from the same source as the bundle.',
              'Link each entry to its file heading.',
              'Regenerate the list whenever a file is added or removed.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink can produce a Markdown document for any drop, with each file under its path. The sender creates the drop once, and anyone with the code can fetch the Markdown with one command. Guest drops accept 20 files and 512 KB in total, and they expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o context.md',
        label: 'Fetch the context file (macOS and Linux)',
      },
    ],
    faqs: [
      {
        q: 'Should I use .md or .txt for context files?',
        a: 'Markdown is the better choice when the file contains headings and code blocks. It keeps the structure visible, and most tools handle it well.',
      },
      {
        q: 'How long can a context file be?',
        a: 'The limit depends on the model and product. Keep the file to the task, and split very large projects into parts instead of relying on one file.',
      },
      {
        q: 'Can I automate the bundle?',
        a: 'Yes. A short script can list the files, wrap each one in a heading and a fence, and write the result to one file. Run it again whenever the code changes.',
      },
    ],
    related: ['ai-context-bundle-markdown', 'what-is-llms-txt', 'give-claude-a-whole-project'],
    published: '2026-12-18',
    keywords: ['markdown context for llm', 'llm context file', 'markdown bundle for ai'],
  },
  {
    slug: 'share-code-with-ai-without-uploading-zip',
    title: 'Share code with AI without uploading a zip',
    description:
      'Share code with an AI tool without uploading a zip. Use text files with paths, strip secrets, and fetch the set in one pull or Markdown file.',
    group: 'AI agents',
    answer:
      'You can share code with an AI tool without uploading a zip by sending its text files individually or as one Markdown document with each file under its path. Zip archives hide the structure, can include binaries and are harder for a model to read. Strip secrets, keep the paths, and use a text-based method that the tool can read directly.',
    sections: [
      {
        heading: 'Why a zip is awkward for an AI',
        body: [
          {
            p: 'A zip file is a container. Many AI tools do not open it, and those that do may read only part of it. Even when an archive is opened, the model sees the file names but may miss the folder context, and any binary file in the archive adds noise without adding meaning.',
          },
          {
            p: 'Extracting the archive first solves most of these problems. What you want to send is the set of text files, with their paths intact.',
          },
        ],
      },
      {
        heading: 'Pick a text-based method',
        body: [
          {
            table: {
              head: ['Method', 'Good for', 'Watch for'],
              rows: [
                ['Individual files', 'Small projects, a few files', 'Keep track of paths'],
                ['One Markdown bundle', 'A chat window', 'Size limits in the tool'],
                ['Agent with a folder', 'Coding agents that edit files', 'Keep secrets out of the folder'],
                ['Pulled drop', 'Sharing between machines', 'Expiry of the code'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Remove what does not belong',
        body: [
          {
            p: 'Before you share, strip secrets and generated output. Check for environment files, private keys, database dumps and build folders. A quick search for common secret names catches many leaks, but it does not replace reading the file list yourself.',
          },
          {
            code: 'grep -rniE "api[_-]?key|secret|password|token" ./project --exclude-dir=node_modules',
            label: 'Search for likely secrets (macOS and Linux)',
          },
          {
            ul: [
              'Remove .env files and private keys.',
              'Remove database dumps and logs that contain user data.',
              'Remove build output and dependency folders.',
            ],
          },
        ],
      },
      {
        heading: 'Share the text set',
        body: [
          {
            p: 'Once the set is clean, share it in the form the tool reads most easily. For a folder-based agent, pull the files into a project folder. For a chat window, bundle them into one Markdown document. Either way the paths are preserved, so the model can refer to each file correctly.',
          },
          {
            ol: [
              'Clean the project and confirm the file list.',
              'Choose a folder or a single document, based on the tool.',
              'Share the set and tell the recipient which file is the entry point.',
              'Delete the local copy after the task is done.',
            ],
          },
        ],
      },
      {
        heading: 'Tell the tool what the set is',
        body: [
          {
            p: 'A short description helps any tool use a set of files well. Say which file starts the program, which folder holds the tests, and which files are generated and should be ignored. Without this, a model may treat a generated file as the source of truth, or try to edit a file that is rebuilt on every run.',
          },
          {
            p: 'Keep the description with the set, as a plain text file at the top. It travels with the code, and it stays useful when someone else picks up the task later.',
          },
        ],
      },
      {
        heading: 'Check the set before you share it',
        body: [
          {
            p: 'Before sharing, read the complete list of files once. Look for anything you did not intend to include, such as a local configuration, a copy of a file with a backup suffix, or a folder you forgot was there. A short review of the list catches more problems than any automated search, because it shows the set as the recipient will see it.',
          },
          {
            p: 'Compare the count and the names with what you expect. If a file you need is missing, add it deliberately. If a file you do not recognize is present, find out why before it leaves your machine.',
          },
          {
            ol: [
              'Print the list of files.',
              'Mark anything that should not be shared.',
              'Remove those files and print the list again.',
              'Share only after the second list matches what you expect.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink takes a set of text files with their paths and gives back a code. The AI tool or the person using it pulls the files into a folder, or fetches one Markdown document. Guest drops accept up to 20 files and 512 KB in total, and expire after 24 hours. Binary files are rejected.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'One Markdown document in place of a zip',
      },
    ],
    faqs: [
      {
        q: 'Is it safe to share code with an AI tool?',
        a: 'Only share what you are allowed to share, and remove secrets first. Read the tool privacy terms for how it handles the content you send.',
      },
      {
        q: 'What if my project has images or fonts?',
        a: 'Leave binary assets out of the text set. Describe them in the overview if they matter to the question.',
      },
      {
        q: 'Can I use this with any AI tool?',
        a: 'Yes, as long as the tool can read text from a folder or from an attached document. Check which input the tool accepts.',
      },
    ],
    related: ['give-chatgpt-a-whole-project', 'markdown-context-for-llms', 'share-files-with-claude-code'],
    published: '2026-12-18',
    keywords: ['share code with ai', 'ai without zip', 'send code to ai tool'],
  },
  {
    slug: 'ai-agent-fetch-files-from-url',
    title: 'Let an AI agent fetch files from a URL',
    description:
      'Let an AI agent fetch project files from a URL. Use a single Markdown endpoint or a pull command, and check what the agent receives.',
    group: 'AI agents',
    answer:
      'An AI agent can fetch project files from a URL when the URL returns text it can read, such as one Markdown document. Give the agent a single endpoint, check that it returns the expected content, and tell it which file is the entry point. Termlink provides a Markdown endpoint for each drop, so the agent can fetch the set with one request.',
    sections: [
      {
        heading: 'What an agent needs from a URL',
        body: [
          {
            p: 'An agent that fetches a URL needs three things: a stable address, a text response and enough content to answer the question. A page that needs a login, returns a binary file or spreads the content across many requests is harder for the agent to use. A single text document is usually the most reliable target.',
          },
          {
            table: {
              head: ['Requirement', 'Good', 'Poor'],
              rows: [
                ['Response type', 'Plain text or Markdown', 'Binary archive'],
                ['Access', 'Open with the code in the URL', 'Requires a login'],
                ['Size', 'Fits in the context the tool uses', 'Far larger than the task'],
                ['Stability', 'The same content for the same code', 'Changes on each request'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Test the fetch yourself first',
        body: [
          {
            p: 'Before you give the URL to an agent, fetch it yourself and read the response. Check the first lines, confirm the file list is complete and look for secrets. This takes a minute and prevents an agent from working on the wrong or incomplete content.',
          },
          {
            code: 'curl -sL {origin}/<code>/md | head -n 40',
            label: 'Preview the first lines of the document (macOS and Linux)',
          },
          {
            code: 'curl.exe -sL {origin}/<code>/md | Select-Object -First 40',
            label: 'Preview the first lines (PowerShell; curl.exe is the real curl)',
          },
        ],
      },
      {
        heading: 'Give the agent clear instructions',
        body: [
          {
            p: 'State the URL, the expected content and the task in one message. Tell the agent that the document holds several files with paths in their headings, and name the entry point. Ask it to report which files it used, so you can check the answer against the source.',
          },
          {
            ul: [
              'Give the full URL, and say it returns text only.',
              'Name the entry point and the question.',
              'Ask the agent to list the files it relied on.',
              'Ask it to say when the content does not contain what it needs.',
            ],
          },
        ],
      },
      {
        heading: 'Limit what the agent can reach',
        body: [
          {
            p: 'Only give an agent URLs you trust, and remember that anyone with the code can read the content. Do not paste a URL that contains a secret into a public chat. For sensitive work, keep the files local and let the agent read the folder directly.',
          },
        ],
      },
      {
        heading: 'Decide when the agent should stop',
        body: [
          {
            p: 'An agent that fetches content can keep going long after it has the answer. Tell it when to stop: after reading the entry point and the files it names, or after a fixed number of steps. Ask it to report what it could not find instead of guessing. A clear stopping rule keeps the cost of the task predictable and prevents the agent from wandering through files that do not bear on the question.',
          },
          {
            p: 'Check the agent output against the fetched document. If it cites a file or a line that is not in the document, the answer is unreliable, and you should ask again with a narrower question.',
          },
        ],
      },
      {
        heading: 'Keep a record of what the agent fetched',
        body: [
          {
            p: 'When an agent fetches content for a task, record the URL and the time it was fetched. Drops expire, and a document that was correct yesterday may be gone today. A short record lets you say which version of the content an answer was based on, and it helps you reproduce the answer later if the question comes up again.',
          },
          {
            p: 'If the agent saved the fetched content to a file, keep that file with the task notes. It is the strongest evidence for what the agent read.',
          },
          {
            ul: [
              'Record the URL and the fetch time.',
              'Keep the fetched document with the task notes.',
              'Note the expiry date of the drop.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Each Termlink drop has a Markdown endpoint, so an agent can fetch every text file in the drop with one request. The drop expires after its lifetime, so fetch it before the code stops working. Guest drops accept 20 files and 512 KB in total, and they expire after 24 hours.',
      },
      {
        code: 'curl -sL {origin}/<code>/md',
        label: 'The URL to give an agent',
      },
    ],
    faqs: [
      {
        q: 'Does the agent need to sign in to Termlink?',
        a: 'No. Guest drops are read with the code, and the Markdown endpoint needs no account.',
      },
      {
        q: 'Can an agent fetch a binary file from a drop?',
        a: 'No. Termlink accepts only text files, so binary content is not part of a drop.',
      },
      {
        q: 'What happens after the drop expires?',
        a: 'The code stops working, and the agent gets no content. Ask the sender to create a new drop, and fetch it again.',
      },
    ],
    related: ['what-is-llms-txt', 'share-code-with-ai-without-uploading-zip', 'markdown-context-for-llms'],
    published: '2026-12-18',
    keywords: ['ai agent fetch url', 'agent fetch files', 'llm fetch files from url'],
  },
];
