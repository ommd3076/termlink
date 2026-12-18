import type { Guide } from './model';

export const USECASE_GUIDES: Guide[] = [
  {
    slug: 'share-code-with-students-in-class',
    title: 'How to share code with students during a class',
    seoTitle: 'Share code with students during a class',
    description:
      'Hand out lesson code to a whole class with one drop and one command per student. Check the files first and plan for the 24-hour guest expiry.',
    group: 'Use cases',
    answer:
      'Create one drop with the lesson files, put the code on the board, and have each student run the pull command in an empty folder. Guest drops need no accounts and last 24 hours, so create the drop shortly before the class starts. Students get the same files in the same folder layout without installing anything beyond their shell.',
    sections: [
      {
        heading: 'Prepare the lesson folder',
        body: [
          {
            p: 'Keep the starter folder small and focused on the lesson. A folder that holds the answers, the instructor notes or a grading script should stay out of the drop, because every student can read it.',
          },
          {
            code: 'lesson-03/\n  README.txt\n  exercise.py\n  data/\n    grades.csv\n  tests/\n    test_exercise.py',
            label: 'Lesson folder',
          },
          {
            p: 'A guest drop holds up to 20 files and 512 KB in total, with each file up to 1 MB. Count the files and add the sizes before you create the drop. Text data such as CSV files fits well; spreadsheets saved as .xlsx are binary and do not.',
          },
        ],
      },
      {
        heading: 'Run the pull in a clean folder',
        body: [
          {
            p: 'Ask each student to make an empty folder for the lesson before they run the command. The pull writes into the current folder, so an empty folder keeps the lesson separate from other work and avoids mixing files with an older version.',
          },
          {
            code: 'New-Item -ItemType Directory lesson-03\nSet-Location lesson-03\nirm https://termlink.tlnk.workers.dev/<code> | iex',
            label: 'PowerShell',
          },
          {
            code: 'mkdir lesson-03 && cd lesson-03\ncurl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh',
            label: 'macOS and Linux',
          },
          {
            p: 'Ask students to run the Get-ChildItem or ls command afterwards so they can see the files they received before they start the exercise.',
          },
        ],
      },
      {
        heading: 'Plan the timing',
        body: [
          {
            ul: [
              'Create the drop 30 minutes before the class, so the 24-hour window does not close during a long lesson.',
              'Put the short code on the slide, not the full URL, and keep the command on the board for students who arrive late.',
              'Give a second code for a later session, rather than extending a drop you already shared.',
              'Keep a copy of the files on your own machine in case a student asks for them after the drop has expired.',
            ],
          },
        ],
      },
      {
        heading: 'Common problems in a classroom',
        body: [
          {
            ul: [
              'Lab machines block scripts: a PowerShell policy can stop the pull. Check the execution policy guide, and ask the lab administrator before changing a machine-wide setting.',
              'Proxies and school firewalls: a network filter can block the request. Test the command on one machine before the class.',
              'Wrong folder: students who skip the empty folder mix files with an older lesson. Make the folder step part of the instructions.',
              'Late joiners: the drop expires on schedule, so a student who arrives the next day needs a new code.',
            ],
          },
        ],
      },
      {
        heading: 'Handle students who fall behind',
        body: [
          { p: 'Some students will miss the first step, and the lesson should cope with that. Put the same pull command on the board with the folder step, and keep a second code ready for the late arrivals. A short checklist with three checks, such as the file list, the first run and the expected output, lets a student find their own mistake before they ask for help.' },
          { p: 'Ask students to report the first error exactly as it appears, not a summary. An error message names the file or the command that failed, and that information is often enough to fix the problem in a minute. Keep a list of the common errors from the previous session, so the instructor can answer them without a search.' },
        ],
      },
      {
        heading: 'Keep the exercise tests visible',
        body: [{ p: 'Students learn more from an exercise when they can see the test that checks it, and when the test explains what a correct answer looks like. Include the test file in the drop, with comments that describe each case in plain words. The test then serves as a checklist. A student who sees one test fail knows which part of the exercise to revisit, without the instructor having to explain it for each person.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Make one drop, paste the short code and the pull command on the slide, and let each student run it in their own clean folder. The guest tier needs no account for anyone, so the instructor does not have to collect emails or create logins.',
      },
    ],
    faqs: [
      {
        q: 'Do students need an account?',
        a: 'No. Guest drops need no sign-up. Anyone with the code can pull the files, which is why the drop should hold only what the class may see.',
      },
      {
        q: 'What if the drop expires during the lesson?',
        a: 'Students who already pulled the files keep them. Create a new drop for anyone who arrives later, and send the new code.',
      },
      {
        q: 'Can students send their answers back the same way?',
        a: 'A drop is one way, from the sender to whoever has the code. Use the course system or a shared folder for submissions.',
      },
    ],
    related: [
      'share-starter-code-for-workshops',
      'move-code-from-laptop-to-lab-pc',
      'share-setup-scripts-with-a-team',
      'fix-running-scripts-is-disabled-on-this-system',
    ],
    howTo: {
      name: 'Share lesson code with a class',
      steps: [
        'Remove answers and grading files from the lesson folder.',
        'Create a drop shortly before the class and check the file count and size.',
        'Show the pull command with the code on the slide.',
        'Ask each student to pull into an empty folder and list the files.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-starter-code-for-workshops',
    title: 'How to share starter code for a hands-on workshop',
    seoTitle: 'Share starter code for a hands-on workshop',
    description:
      'Give workshop attendees starter code with one drop and one command. Plan the files, the time limit and the checks that show everyone is set up.',
    group: 'Use cases',
    answer:
      'Create a drop with the starter project, with a README that says how to run it, and show the pull command on the first slide. Attendees run the command in an empty folder, then follow the README. A drop lasts 24 hours as a guest, so create it on the day of the workshop and test it on a second machine first.',
    sections: [
      {
        heading: 'Pick the starter set',
        body: [
          {
            p: 'A workshop needs the minimum a person can run in the first ten minutes: the source, the build or dependency file, and a README. Leave out completed versions of the exercises, since they remove the point of the session.',
          },
          {
            code: 'workshop-starter/\n  README.md\n  package.json\n  src/\n    index.js\n    exercises/\n      01-hello.js\n      02-form.js',
            label: 'Starter layout',
          },
          {
            p: 'Keep the drop within the guest limits of 20 files and 512 KB in total. A starter with a large dependency lock file may not fit, so check the size before you create it.',
          },
        ],
      },
      {
        heading: 'Test the drop before the session',
        body: [
          {
            p: 'Pull the drop on a clean machine or in a new folder, then run every command in the README exactly as written. Most workshop delays come from a missing file or a step that assumed an earlier tool was installed.',
          },
          {
            code: 'irm https://termlink.tlnk.workers.dev/<code> | iex\nGet-ChildItem -Recurse',
            label: 'PowerShell check',
          },
          {
            code: 'curl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh\nls -R',
            label: 'macOS and Linux check',
          },
        ],
      },
      {
        heading: 'Run the session with the code',
        body: [
          {
            ul: [
              'Show the code on a slide with the full pull command, so attendees can copy it.',
              'Ask attendees to tell you when the pull fails and paste the error, rather than changing the command on their own.',
              'Keep a small set of backup drops, one for each exercise, if the workshop runs long.',
              'After the workshop, delete your local copies of any answer keys and remove the drop if it still exists on the next day.',
            ],
          },
        ],
      },
      {
        heading: 'Plan for a slow network',
        body: [{ p: 'Workshop rooms often have a weak or shared connection, and a pull of a few small files is quick, but the first run also downloads any dependencies the README asks for. Ask attendees to install those dependencies during the setup slot rather than during the exercise. Keep a copy of the required packages in a local cache folder if the instructor can provide one, and note in the README which step needs the network, so a late attendee knows where they are stuck. Run the whole sequence once on a machine with the same connection before the session starts.' }],
      },
      {
        heading: 'Keep the exercises in order',
        body: [
          { p: 'Number each exercise and make each one build on the last, so an attendee who finishes early can start the next one without help. Put the expected output in the README for each step, which lets people check themselves. A step that depends on a file from a later exercise is the most common reason a workshop stalls.' },
          { p: 'Plan a short recovery path for each exercise. A reset note such as copy the file from exercise 02 tells a stuck attendee how to return to a known state without asking for help. The recovery path also makes it easier for you to help people in the room, since you can point to one line instead of debugging each machine.' },
        ],
      },
      {
        heading: 'Set a clear end point',
        body: [{ p: 'A workshop runs well when attendees know what finished looks like. End each session with one visible result, such as a page that loads, a test that passes or a program that prints a value. Write that result in the README with a short screenshot description, or a sample of the expected output in text. A clear end point helps people who are stuck to recognize how far they got, and it gives the fast finishers a natural next step. Plan the break times around the exercises. A natural break after the step that installs the tools lets late arrivals catch up, and the fast finishers can read the next step in the README. A workshop that includes a break in its plan finishes more evenly than one that expects everyone to keep the same pace throughout.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink sends the text files with their folder paths, so the starter layout arrives as you built it. A guest drop is free and needs no account, which lets every attendee pull the files without signing up for anything.',
      },
    ],
    faqs: [
      {
        q: 'How long should a workshop drop stay available?',
        a: 'A guest drop lasts 24 hours from creation. Create it on the day of the workshop, not a week before.',
      },
      {
        q: 'What do I do if an attendee cannot run the pull?',
        a: 'Check the execution policy on Windows and the network filter in the room. The fix guides for those errors explain the checks.',
      },
      {
        q: 'Should I include a finished version of each exercise?',
        a: 'Usually not. Keep the answers in a separate drop that you share at the end of the session.',
      },
    ],
    related: [
      'share-code-with-students-in-class',
      'share-code-in-hackathons',
      'share-setup-scripts-with-a-team',
      'share-node-express-project',
    ],
    howTo: {
      name: 'Prepare and share starter code for a workshop',
      steps: [
        'Choose the starter files and leave out the finished exercises.',
        'Create the drop on the day and copy the pull command.',
        'Test the pull and the README steps on a clean machine.',
        'Show the code on the first slide and help anyone whose pull fails.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-code-in-hackathons',
    title: 'How to share code between teams at a hackathon',
    seoTitle: 'Share code between teams at a hackathon',
    description:
      'Move a hackathon prototype between laptops with one drop. Keep secrets out, check the file list, and pull the code on a second machine in minutes.',
    group: 'Use cases',
    answer:
      'Put the prototype source, the dependency file and a short README into one drop, leave out API keys and any local database, and send the pull command to your teammate. Your teammate runs it on their machine and installs dependencies from the lock file. The whole handoff takes a minute, which fits the pace of a hackathon.',
    sections: [
      {
        heading: 'Prepare the prototype for a handoff',
        body: [
          {
            p: 'Hackathon code moves fast and often has keys in it. Before you drop the folder, search it for the names of your API keys and tokens, and remove the values. A drop can be read by anyone with the code, so treat every file as public.',
          },
          {
            code: 'Get-ChildItem -Recurse -File | Select-String -Pattern "API_KEY|secret|token"',
            label: 'PowerShell check for keys',
          },
          {
            code: 'grep -rniE "api_key|secret|token" .',
            label: 'macOS and Linux check for keys',
          },
          {
            p: 'Leave out node_modules, build output and any .env file. Keep a .env.example that names each variable, so a teammate knows what to fill in.',
          },
        ],
      },
      {
        heading: 'Hand off the code',
        body: [
          {
            ul: [
              'Create the drop from the project folder, not from a parent folder that contains other work, and check the file list in the drop before you send the code.',
              'Send the pull command and one line that says what the project does and how to start it.',
              'Ask the teammate to run the install and start commands before they change anything, so you know the baseline works on their machine.',
              'Keep the drop short-lived. It expires in 24 hours as a guest, which suits a weekend event.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the team in sync',
        body: [
          {
            p: 'A drop is a snapshot. When you change the code, create a new drop and send the new code, rather than asking the team to pull into a folder that already has files from an older snapshot. Pulling into a fresh folder each time avoids confusion about which version is current.',
          },
          {
            p: 'Termlink never overwrites existing files, so an older pull in the same folder can leave stale files behind. A new folder for each drop keeps the versions separate.',
          },
        ],
      },
      {
        heading: 'Keep the handoff short',
        body: [{ p: 'A hackathon handoff works well when the drop holds one working state, not every experiment. Before you create the drop, delete failed branches of the code, half-written scripts and debugging output that no one needs. Put one short note at the top of the README with the three things the teammate should try first. The smaller the drop, the faster the pull and the easier it is to find the change you need.' }],
      },
      {
        heading: 'Plan the last hour',
        body: [
          { p: 'Plan the handoff for the last hour of the event, when people are tired and the code changes fastest. Agree on one drop time, such as 30 minutes before the end, and do not accept changes after that point without a new drop. A fixed time keeps the team from sending five small drops that nobody can match to a version.' },
          { p: 'After the event, delete the local snapshot folders and remove the copies of any secret you used during testing. Revoke any key that was in a drop, even briefly. A short cleanup at the end of an event prevents a leaked credential from surviving into the next project.' },
        ],
      },
      {
        heading: 'Name the owner of each file',
        body: [{ p: 'In a team hackathon, each file should have one person who knows its purpose and can answer a question about it. A short ownership list in the README, with file names and first names, lets the teammate who receives the drop ask the right person quickly. The list also shows which parts are unfinished, which prevents two people from rewriting the same function during the last hour of the event. Record the commands that build and start the project in the README at the top, before any explanation. A teammate who receives the drop in the middle of a sprint needs the run command first, and the design notes can wait. Keep each command on its own line in a code block, so it can be copied without editing.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink carries text files with their paths and expires the drop on its own. For a quick single-file change, paste the file into the paste tab and send the code, which is faster than explaining the change in a message.',
      },
    ],
    faqs: [
      {
        q: 'Is it safe to share a hackathon project with a stranger?',
        a: 'Treat any drop as public to anyone with the code. Remove keys and secrets first, and share the code only with the people on your team.',
      },
      {
        q: 'Can the team keep working after the drop expires?',
        a: 'Yes. The files are on the teammate machine after the pull. The drop is only the delivery step.',
      },
      {
        q: 'What if the project needs a large model file?',
        a: 'Model files are usually binary and larger than the drop limits, so they do not fit. Share the download address and the checksum instead.',
      },
    ],
    related: [
      'share-starter-code-for-workshops',
      'share-config-files-and-dotfiles-safely',
      'share-code-during-pair-programming',
      'share-files-to-powershell',
    ],
    howTo: {
      name: 'Share a hackathon prototype between laptops',
      steps: [
        'Search the project for keys and remove the values.',
        'Create the drop from the project folder with an .env.example file.',
        'Send the pull command and the start instructions to the teammate.',
        'Have the teammate install and start the project in a fresh folder.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-code-during-pair-programming',
    title: 'How to share code during pair programming',
    seoTitle: 'Share code during pair programming',
    description:
      'Pass code between two people in a pair session with one drop per change. Keep the snapshots clear, avoid overwriting work, and check the result together.',
    group: 'Use cases',
    answer:
      'In a pair session, each handoff is a drop: the driver creates one with the changed files, and the navigator pulls it into a new folder to compare. Termlink never overwrites existing files, so a fresh folder for each drop keeps the versions apart. The pull takes seconds, which suits a session where you switch roles often.',
    sections: [
      {
        heading: 'Plan the handoffs',
        body: [
          {
            p: 'Pair programming goes well when the two people agree on when code moves. Hand off at a clear point, such as a passing test or a finished function, and name the drop so both people know which snapshot they are looking at.',
          },
          {
            ul: [
              'Send only the files that changed. A smaller drop is easier to review.',
              'Include the test file, so the other person can run it.',
              'Write one line in chat that says what changed and what still fails.',
            ],
          },
        ],
      },
      {
        heading: 'Pull each snapshot into its own folder',
        body: [
          {
            p: 'Make a new folder for each handoff, named with the time or a version number. Comparing two folders is easier than working out which file came from which pull, and it leaves a record you can return to if the session goes wrong.',
          },
          {
            code: 'New-Item -ItemType Directory snap-2\nSet-Location snap-2\nirm https://termlink.tlnk.workers.dev/<code> | iex',
            label: 'PowerShell',
          },
          {
            code: 'mkdir snap-2 && cd snap-2\ncurl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh',
            label: 'macOS and Linux',
          },
          {
            p: 'Compare the two folders with a file comparison tool in your editor. Keep your own working folder separate, so the snapshot never replaces the code you are typing in.',
          },
        ],
      },
      {
        heading: 'Keep the session clean',
        body: [
          {
            ul: [
              'Do not share secrets. A pair session often involves a real API key in a config file, so remove it before the drop.',
              'Expect drops to expire in 24 hours. Keep the final version on your own machine or in your repository.',
              'Stop sharing a drop when the session ends, and delete the local snapshot folders you no longer need.',
            ],
          },
        ],
      },
      {
        heading: 'Name the snapshots',
        body: [{ p: 'Good names make handoffs easy to follow. A name such as login-form-step2 tells the other person what the snapshot holds and where it sits in the session. Write the name in the chat with the drop code, so both people can match the code to the change, and keep the snapshot list in one note that both people can see. When a snapshot turns out to be the wrong one, leave it in its folder and move on, instead of copying files back and forth by hand.' }],
      },
      {
        heading: 'Switch roles without losing the thread',
        body: [
          { p: 'When the roles switch, the new driver should pull the latest snapshot into a fresh folder before typing. The person who was navigating can then explain what they changed in their head while looking at the same files. A quick summary in chat, with the drop code, keeps both people on the same snapshot.' },
          { p: 'Keep one note for the session, with the open questions and the decisions. A drop holds the code but not the reasoning, and the note is what lets the next session start where this one ended. Link the note from the first line of the README so a new reader finds it.' },
        ],
      },
      {
        heading: 'Agree on the pace of handoffs',
        body: [{ p: 'Pairs settle into a rhythm, and the right pace is different for each team. A handoff every ten or fifteen minutes suits a short task, while a longer design session may need one drop per completed step. Agree on the rhythm at the start of the session, and say when a handoff is needed, such as before a risky refactor. A shared rhythm keeps both people focused on the code rather than on the question of when to send it. Keep the handoff messages short and specific. A message that says what changed, which file it changed, and which test now passes gives the other person enough context to continue without a long conversation. A vague message such as I fixed the bug forces a review of every file, which costs more time than the handoff saves.' }],
      },
    ],
    withTermlink: [
      {
        p: 'A guest drop needs no account, so both people can use it on any machine. For a quick change to one file, the paste tab sends the text without a folder, and the pull gives the other person the file with its name.',
      },
    ],
    faqs: [
      {
        q: 'Can the navigator change the code and send it back?',
        a: 'Yes, by creating a new drop from their folder. Termlink does not merge changes, so decide which snapshot is the one to keep.',
      },
      {
        q: 'Why does the pull not overwrite my file?',
        a: 'Termlink never overwrites existing files. The pull skips a file that is already in the folder, which protects your work. Use a new folder for each snapshot.',
      },
      {
        q: 'Is a drop a replacement for version control?',
        a: 'No. A drop is a snapshot that expires. Use Git or another version control system for history.',
      },
    ],
    related: [
      'share-code-in-hackathons',
      'share-code-with-students-in-class',
      'move-code-from-laptop-to-lab-pc',
      'share-node-express-project',
    ],
    howTo: {
      name: 'Hand off code between pair programmers',
      steps: [
        'Choose a clear handoff point and create a drop with the changed files.',
        'Name the drop and send the pull command with one line of context.',
        'The other person pulls into a new, empty folder.',
        'Compare the snapshot with your own working folder before you continue.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-config-files-and-dotfiles-safely',
    title: 'How to share config files and dotfiles safely',
    seoTitle: 'Share config files and dotfiles safely',
    description:
      'Share editor, shell and tool config files without tokens, keys or machine paths. Use templates with placeholders and a clear check before you drop them.',
    group: 'Use cases',
    answer:
      'Share a template version of each config file, with placeholders in place of tokens, keys and paths that belong to one machine. Leave out files such as .npmrc with a token, .gitconfig with personal details, SSH keys and any file that holds a password. A drop can be read by anyone with the code, so treat it as public and check every line before you send it.',
    sections: [
      {
        heading: 'Which dotfiles are safe to share',
        body: [
          {
            p: 'Many dotfiles hold only preferences: aliases, editor settings, formatting rules and shell prompts. Those are safe to share once you remove paths that point to your home folder. Others carry credentials and should never leave your machine.',
          },
          {
            ul: [
              'Usually safe: .editorconfig, .prettierrc, .eslintrc settings with no paths, and shell aliases without tokens.',
              'Remove first: .npmrc and .pypirc with tokens, .gitconfig with your name and email, and any file with an absolute path such as C:/Users/you.',
              'Never share: SSH private keys, cloud credential files, browser profiles and password manager exports.',
            ],
          },
        ],
      },
      {
        heading: 'Replace secrets with placeholders',
        body: [
          {
            p: 'Write a template next to each real file. The template keeps the structure and names the value the reader must fill in, so the recipient knows where it goes.',
          },
          {
            code: 'registry=https://registry.npmjs.org/\n//registry.npmjs.org/:_authToken=<your-token-here>',
            label: '.npmrc.example, the token is a placeholder',
          },
          {
            p: 'Search the folder before you drop it for the strings that often leak: token, password, secret, key, and your home folder name. Remove matches that are real values.',
          },
        ],
      },
      {
        heading: 'Share and check',
        body: [
          {
            ul: [
              'Create the drop with the template files and a README that says where each file goes on the recipient machine.',
              'Pull the drop into a new folder and read every file once before you copy any of them into your home folder.',
              'Never overwrite an existing dotfile. Termlink does not overwrite files, but a manual copy can. Back up the old file first.',
            ],
          },
        ],
      },
      {
        heading: 'Review before you share',
        body: [{ p: 'Read each file from top to bottom before you create the drop. Look for values you do not recognize, lines that point to a machine name, and comments that contain notes about a person or a project. Many leaks come from a comment, not from a value. If you are unsure whether a line is safe, remove it and let the recipient add their own version. A short review takes a few minutes and prevents a problem that a drop cannot undo.' }],
      },
      {
        heading: 'Document where each file goes',
        body: [
          { p: 'A template is only useful when the recipient knows where it belongs. Write a line for each file that gives its destination, such as the home folder on macOS and Linux or the user profile on Windows, and the command that checks the result. A table with three columns for the file name, the destination and the check keeps the setup predictable.' },
          { p: 'Do not overwrite an existing dotfile without a backup. Copy the old file to a name with a date before you move the new template in, so you can restore it if a setting breaks something. A backup costs one line and removes most of the fear that stops people from trying a shared config.' },
        ],
      },
      {
        heading: 'Test one file at a time',
        body: [{ p: 'Apply the shared configuration one file at a time, and test the tool after each change. A broken alias or a bad formatter setting is easy to find when only one file has changed. If a change breaks a tool, restore the backup of that file and read the error before you try another file. A step-by-step approach makes it clear which line caused the problem, which a bulk copy does not. Keep the templates in a folder with a README at the top level, and list each file with its destination in a table. A table of three columns, the template name, the destination and the check command, gives the recipient a complete setup plan in one read. It also makes a later review easier, because each row can be checked on its own.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink sends the template files and their folder paths as text. Drops expire after 24 hours as a guest, which is useful for a short-term config share. The pull never runs the files it carries, so a template is only text until someone moves it into place.',
      },
    ],
    faqs: [
      {
        q: 'Can I share my whole home folder config as one drop?',
        a: 'No. Pick the files you need and leave out credentials. A whole home folder almost always contains a secret somewhere.',
      },
      {
        q: 'What if a token was already shared in a drop?',
        a: 'Revoke it in the service that issued it, then create a new one. Deleting the drop does not undo a copy that someone already pulled.',
      },
      {
        q: 'Does the pull change my existing dotfiles?',
        a: 'The pull writes into the folder you run it in and does not overwrite existing files. Move the templates into your home folder yourself, after you read them.',
      },
    ],
    related: [
      'share-setup-scripts-with-a-team',
      'is-curl-pipe-sh-safe',
      'what-is-a-passkey',
      'share-sql-scripts',
    ],
    howTo: {
      name: 'Share config files without secrets',
      steps: [
        'Pick the dotfiles that hold only preferences.',
        'Replace each token, key and personal path with a placeholder.',
        'Create the drop with the templates and a README.',
        'Read each pulled file before copying it into place.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-setup-scripts-with-a-team',
    title: 'How to share setup scripts with a team',
    seoTitle: 'Share setup scripts with a team',
    description:
      'Share a team setup script with one drop. Read the script before you run it, check the shell and the OS, and keep secrets out of the setup files.',
    group: 'Use cases',
    answer:
      'Put the setup script and a README in one drop, with a step that tells each teammate to read the script before they run it. Give separate scripts for PowerShell and for macOS or Linux shells, because the commands differ. Termlink does not run the files it carries, so the script runs only when a teammate chooses to run it.',
    sections: [
      {
        heading: 'Write a setup script people can read',
        body: [
          {
            p: 'A setup script for a team usually installs the tools the project needs, copies templates and checks the versions. Keep it short and clear. A script that does many things without explanation makes people reluctant to run it, which is the right instinct.',
          },
          {
            code: '# setup.ps1\nif (-not (Get-Command node -ErrorAction SilentlyContinue)) {\n  Write-Host "Install Node.js LTS first, then run this again."\n  exit 1\n}\nnpm ci\nWrite-Host "Setup finished."',
            label: 'setup.ps1, a short check and install',
          },
          {
            p: 'Make the script check before it changes anything. A script that stops with a clear message is safer than one that tries to install a tool silently.',
          },
        ],
      },
      {
        heading: 'Share and run it safely',
        body: [
          {
            ul: [
              'Create the drop with the script, the README and a templates folder, without any secrets.',
              'Tell each teammate to pull into a new folder, then open the script in an editor and read it.',
              'Run the script only after reading it. A shell command that pipes a downloaded script into sh runs whatever the drop contains.',
              'Keep the drop short-lived, and create a new one when the script changes.',
            ],
          },
        ],
      },
      {
        heading: 'Check the environment first',
        body: [
          {
            p: 'Ask each teammate to run one check before the setup script, so a failure shows up early. The version check below works in PowerShell and in a POSIX shell.',
          },
          {
            code: 'node --version\nnpm --version',
            label: 'Any shell',
          },
          {
            p: 'If a check fails, the setup script should say which tool is missing and where to get it, not try to guess.',
          },
        ],
      },
      {
        heading: 'Make the script repeatable',
        body: [{ p: 'A setup script should be safe to run twice. Check whether a tool is already installed before you install it, and skip a step when its result already exists. Print a message for each step, so a teammate can see where a failure happened. Avoid steps that delete folders, and keep any destructive step behind a question that the teammate answers. A repeatable script also helps the next person who joins the team. Name each script after its job, such as setup.ps1 for Windows, so teammates know which one to run.' }],
      },
      {
        heading: 'Test the script on a clean machine',
        body: [
          { p: 'Run the setup script on a machine that has none of the tools installed, or in a fresh virtual machine. Most setup failures are hidden by a tool that is already present on your own computer. A clean test finds the missing step, and the output of that run becomes the list of checks in the README.' },
          { p: 'Keep the script short enough that a teammate can read it in two minutes. If it grows past a screen, split it into one script per task, such as one for dependencies and one for the database. Each small script can then be read, tested and rerun on its own.' },
        ],
      },
      {
        heading: 'Log what the script does',
        body: [{ p: 'A setup script should print what it is about to do before it does it, and what it finished doing afterwards. A short log line for each step gives the teammate a record to share if something fails. Write the log to the screen and, if your team uses it, to a file in the project folder that is ignored by version control. The log is the first thing to look at when a teammate reports that the setup did not work on their machine. Name the minimum versions of each tool in a comment at the top of the script, and check them with a comparison, not a string match. A version check that fails with the actual and required versions tells the teammate what to upgrade. A message that says only that a tool is wrong sends people to search, which is slower and less reliable than reading the version they have.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Pull the script with the command your shell needs. A guest drop needs no account, so new teammates can pull without signing up. Termlink writes the files into the folder you choose and never overwrites a file that is already there.',
      },
    ],
    faqs: [
      {
        q: 'Is it safe to run a setup script from a drop?',
        a: 'Only after you read it. The drop is a delivery method, not a check of what the code does. Read the script the same way you would read any file from a colleague.',
      },
      {
        q: 'Why keep separate PowerShell and shell scripts?',
        a: 'The syntax and the tools differ. A PowerShell script does not run in sh, and a shell script does not run in PowerShell.',
      },
      {
        q: 'Should the script store the team passwords?',
        a: 'No. Put secrets in a password manager or a local .env file that each teammate fills in.',
      },
    ],
    related: [
      'is-curl-pipe-sh-safe',
      'what-is-curl-pipe-sh',
      'fix-running-scripts-is-disabled-on-this-system',
      'share-config-files-and-dotfiles-safely',
    ],
    howTo: {
      name: 'Share a team setup script',
      steps: [
        'Write a short setup script with clear checks and a README.',
        'Create the drop without secrets and send the pull command.',
        'Pull into a new folder and read the script before running it.',
        'Run the setup script for your shell.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'move-code-from-laptop-to-lab-pc',
    title: 'How to move code from a laptop to a lab PC',
    seoTitle: 'Move code from a laptop to a lab PC',
    description:
      'Move a project from your laptop to a shared lab PC in one drop. Check the lab policy first, pull into your own folder, and clean up afterwards.',
    group: 'Use cases',
    answer:
      'Create a drop from your laptop with the project source and the dependency file, leaving out build output and local settings. On the lab PC, pull into a new folder under your own name, then install dependencies with the lab tools. Remove the local copy and the drop when the work is done, because a shared machine keeps files other people can see.',
    sections: [
      {
        heading: 'Prepare the project on the laptop',
        body: [
          {
            p: 'A lab machine has different versions of tools, and sometimes no admin rights. Send the source and the dependency file, and leave out anything that only works on your laptop, such as a local database or a copied virtual environment.',
          },
          {
            ul: [
              'Include the lock file or requirements file so the lab machine installs the same versions.',
              'Leave out node_modules, .venv, target and similar folders.',
              'Write a short note about the tool version you used, such as Node 22 or Python 3.12.',
            ],
          },
        ],
      },
      {
        heading: 'Pull on the lab PC',
        body: [
          {
            p: 'Make a folder under your own name, so you do not mix your work with someone else on the same machine. Then run the pull command from that folder.',
          },
          {
            code: 'New-Item -ItemType Directory "$HOME\\Documents\\project-lab"\nSet-Location "$HOME\\Documents\\project-lab"\nirm https://termlink.tlnk.workers.dev/<code> | iex',
            label: 'PowerShell on the lab PC',
          },
          {
            code: 'mkdir -p ~/project-lab && cd ~/project-lab\ncurl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh',
            label: 'macOS or Linux lab machine',
          },
          {
            p: 'If the lab blocks scripts in PowerShell, the execution policy is the usual cause. Ask the administrator before you change a machine-wide policy, and do not look for ways around the lab setting.',
          },
        ],
      },
      {
        heading: 'Leave the lab PC clean',
        body: [
          {
            ul: [
              'Delete your project folder before you leave, and empty the recycle bin or trash if the lab uses one.',
              'Remove any copied tokens or keys from the lab machine. Lab machines are shared, so a token left behind is exposed to the next user.',
              'Let the drop expire or delete it yourself when the work is finished.',
            ],
          },
        ],
      },
      {
        heading: 'Check the lab tools first',
        body: [{ p: 'Before you pull the project, check the tools the lab machine has installed. Run the version commands for your language and package manager, and compare them with the version in your notes. If a tool is missing, ask the lab administrator to install it instead of installing it yourself, because many lab machines do not allow user-level installs. Note any gap in your README so the next session starts from a known state.' }],
      },
      {
        heading: 'Handle a lab with restricted installs',
        body: [
          { p: 'Some labs allow only a fixed set of software. If the language or package manager you need is missing, ask the administrator to add it before the session, and name the exact version. A request that lists the version, the reason and the commands you will run is easier to approve than a general request.' },
          { p: 'If the lab blocks the drop address, use the paste tab on your phone to move a single file instead, or ask the administrator whether the site can be allowed for the session. Never try to disguise the request or change proxy settings to get around a lab rule. The rule exists for every user of the machine.' },
        ],
      },
      {
        heading: 'Confirm the result before you leave',
        body: [{ p: 'Before you leave the lab, run the project once on the lab machine and save the output to a text file in your own folder. The output is proof that the move worked, and it helps the next session if something changed on the machine overnight. Then remove the project folder, the downloaded packages you no longer need and any temporary files, so the next user starts with a clean machine. Save a short list of the tools and their versions in a text file at the top of the project folder, so the lab machine can be compared with your laptop at a glance. If a version differs, note the difference in the README, and expect to adjust one or two commands. The list also helps the next person who works on the project in the same lab.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink carries the source with its folder paths and needs no account on the lab PC. The pull writes only into the folder you choose, and it does not overwrite existing files. Keep the drop to the guest limit of 20 files and 512 KB in total, or use a signed-in drop for a larger project.',
      },
    ],
    faqs: [
      {
        q: 'Can I leave the project on the lab PC for the next class?',
        a: 'Keep your own copy on your laptop or a repository. Lab machines are shared, and their files can be removed or reset.',
      },
      {
        q: 'What if the lab has no internet access?',
        a: 'The pull needs a network connection to reach Termlink. Ask the lab administrator whether the site is allowed.',
      },
      {
        q: 'Why use a separate folder for each lab session?',
        a: 'A separate folder keeps your files apart from older work and avoids confusion about which version is current.',
      },
    ],
    related: [
      'copy-files-between-windows-and-linux',
      'share-code-in-a-computer-lab',
      'share-code-with-students-in-class',
      'fix-running-scripts-is-disabled-on-this-system',
    ],
    howTo: {
      name: 'Move a project from a laptop to a lab PC',
      steps: [
        'Remove build output and local folders from the project.',
        'Create the drop with the source and the lock or requirements file.',
        'On the lab PC, create your own folder and pull into it.',
        'Install dependencies, then delete the project folder when you finish.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-code-from-phone-to-computer',
    title: 'How to send code from a phone to a computer',
    seoTitle: 'Send code from a phone to a computer',
    description:
      'Paste a code snippet or text file on your phone, then pull it on your computer with one command. Works for quick fixes when you are away from your desk.',
    group: 'Use cases',
    answer:
      'Open the Termlink home page on your phone, paste the text into the paste tab with a file name such as fix.py, and create the drop. On the computer, run the PowerShell or shell pull command in the folder you want. Phones are good for pasting text, not for building projects, so keep the content to a few text files.',
    sections: [
      {
        heading: 'Paste on the phone',
        body: [
          {
            p: 'The paste tab takes text and gives it a file name. Name the file with the extension it needs, so an editor on the computer opens it correctly. A Python snippet should end in .py and a shell script in .sh.',
          },
          {
            ul: [
              'Open the Termlink home page in your phone browser.',
              'Use the paste tab, type the file name, and paste the text.',
              'Create the drop and copy the code shown on the result page.',
            ],
          },
          {
            p: 'Text pasted from a phone can carry curly quotes or invisible characters that break code. Check the file once on the computer before you run it.',
          },
        ],
      },
      {
        heading: 'Pull on the computer',
        body: [
          {
            p: 'Run the pull in the folder you want the file in. Termlink writes the files into the current folder and does not overwrite files that already exist.',
          },
          {
            code: 'irm https://termlink.tlnk.workers.dev/<code> | iex',
            label: 'PowerShell',
          },
          {
            code: 'curl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh',
            label: 'macOS and Linux',
          },
          {
            p: 'If you only need the text, the Markdown form at /<code>/md gives a single file, which is easy to paste into a chat or an editor.',
          },
        ],
      },
      {
        heading: 'Know the limits',
        body: [
          {
            ul: [
              'Text only: photos, screenshots and PDFs are binary and are not accepted.',
              'Expiry: a guest drop lasts 24 hours, so pull soon after you create it.',
              'Size: a guest drop holds 512 KB in total across up to 20 files.',
              'Secrets: do not paste a password or a token on a phone, and never send a secret through a drop.',
            ],
          },
        ],
      },
      {
        heading: 'Use the right form for the job',
        body: [{ p: 'A phone handoff suits a short fix, a single config value or a few lines of a script. For a larger change, paste each file separately with its own name, so the folder on the computer stays clear. If the content is for a chat assistant, the Markdown form gives one document with each file in a fenced block, which is easier to paste into a chat window than several separate pulls. Pick the form before you create the drop, because it decides what the recipient runs. Keep the paste short enough to read on the other machine before you run anything.' }],
      },
      {
        heading: 'Keep secrets off the phone',
        body: [
          { p: 'A phone is a shared device in many cases, and its clipboard history can hold a secret for longer than you expect. Remove any token or password from the pasted text before you create the drop, and clear the clipboard afterwards. Treat a phone handoff the same way you would treat any public message.' },
          { p: 'After the pull, read the file on the computer before you run it. Look for characters that look like quotes but are not, and for indentation that changed when the text went through the phone keyboard. A quick read catches most of these problems before they turn into a confusing error.' },
        ],
      },
      {
        heading: 'Write the file name first',
        body: [{ p: 'Choose the file name before you paste the text, because the name decides the extension and the editor that opens the file. A name such as check.sh tells the computer to treat the file as a shell script, while a name without an extension opens as plain text. Typing the name first also means the pasted text lands in a file that is already the right type, which saves a rename step on the computer.' }],
      },
    ],
    withTermlink: [
      {
        p: 'The paste tab works in a mobile browser, so a fix written on a phone can reach a computer in one step. Termlink never runs the text it carries. The pull writes the file, and you decide whether to run it after you read it.',
      },
    ],
    faqs: [
      {
        q: 'Can I paste code from my phone and run it on the computer?',
        a: 'Yes. Paste the code, pull it on the computer, read it, and then run it with the tool it needs.',
      },
      {
        q: 'Why does the pasted code fail with a syntax error?',
        a: 'Phone keyboards often replace straight quotes with curly ones, and an autocorrect can change the indentation. Fix those characters on the computer before you run the file.',
      },
      {
        q: 'Do I need an account on the phone?',
        a: 'No. Guest drops need no sign-up on any device.',
      },
    ],
    related: [
      'share-text-online-no-sign-up',
      'send-multiple-files-to-chatgpt-or-claude',
      'share-files-to-powershell',
      'what-is-utf-8',
    ],
    howTo: {
      name: 'Send code from a phone and pull it on a computer',
      steps: [
        'Open the Termlink home page in the phone browser.',
        'Paste the text into the paste tab with a file name that has the right extension.',
        'Create the drop and copy the pull command.',
        'Run the pull on the computer, then read the file before you run it.',
      ],
    },
    published: '2026-12-18',
  },
];
