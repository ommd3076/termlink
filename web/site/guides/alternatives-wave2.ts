import type { Guide } from './model';

export const ALTERNATIVES_WAVE2: Guide[] = [
  {
    slug: 'magic-wormhole-vs-termlink',
    title: 'Magic Wormhole vs Termlink for code files',
    description:
      'Magic Wormhole or Termlink? Compare a live encrypted transfer with a code drop for text. Learn when each one suits a handover between two people.',
    group: 'Alternatives',
    answer:
      'Magic Wormhole sends files between two computers that are both online, using a short code and an encrypted channel. Termlink holds text files in a drop for a set time, so the recipient can pull them later with one command. Use Wormhole for a live handover of any file type, and a drop when the recipient will fetch the code in their own time.',
    sections: [
      {
        heading: 'How Magic Wormhole works',
        body: [
          {
            p: 'Magic Wormhole is a command-line tool from the Python ecosystem. The sender runs a send command, gets a numeric code and a word phrase, and shares them. The receiver types the code and the transfer starts. The connection is end to end encrypted, and both sides must be connected during the transfer.',
          },
          {
            code: 'wormhole send ./models',
            label: 'Sender (prints a code)',
          },
          {
            code: 'wormhole receive',
            label: 'Receiver (asks for the code)',
          },
          {
            p: 'Read the project documentation for the install steps on your system, because the exact package name and options can change.',
          },
        ],
      },
      {
        heading: 'Where the two tools differ',
        body: [
          {
            table: {
              head: ['Question', 'Magic Wormhole', 'Termlink drop'],
              rows: [
                ['Timing', 'Both online during the transfer', 'Recipient pulls any time before expiry'],
                ['File types', 'Any file', 'UTF-8 text only'],
                ['Recipient tool', 'Wormhole installed', 'PowerShell or a shell'],
                ['Folder layout', 'Sent as a transfer', 'Paths kept for each text file'],
                ['Account', 'None needed', 'None needed for guests'],
                ['Expiry', 'Ends with the session', 'Guest drops expire after 24 hours'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Choose by the handover',
        body: [
          {
            ul: [
              'Two people working side by side who want a fast transfer: Wormhole.',
              'A teammate who will run the code this afternoon: a drop.',
              'A large image or archive: Wormhole or a file service.',
              'A few source files with imports between them: a drop.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the code phrase private',
        body: [
          {
            p: 'A Wormhole code is a secret until it is used. Send it through a channel only the receiver reads. The same rule applies to a drop code: anyone with it can pull the files until they expire, so give it to the intended person only.',
          },
          {
            ol: [
              'Create the transfer or the drop only when the receiver is ready.',
              'Send the code on a private channel.',
              'Confirm receipt with a short message, then delete any local copies you no longer need.',
            ],
          },
        ],
      },
      {
        heading: 'Check the transfer on both ends',
        body: [
          {
            p: 'Both tools work well when the receiver confirms the result. Ask for the file count and one small check, such as the first line of the main file, so you know the copy matches what you sent. A short check is quicker than a long debugging session later.',
          },
          {
            code: 'Get-ChildItem -Recurse -File .\\models | Measure-Object | Select-Object Count',
            label: 'Count the files on the receiving end (PowerShell)',
          },
          {
            code: 'find ./models -type f | wc -l',
            label: 'Count the files on the receiving end (macOS and Linux)',
          },
          {
            p: 'Compare the count with the number you sent. A mismatch means a file was skipped, renamed or placed in a different folder, and it is faster to check now than after the code is run.',
          },
        ],
      },
      {
        heading: 'Share the code phrase only when needed',
        body: [
          {
            p: 'A live code phrase is useful only while the receiver is waiting. Send it when the receiver is ready, not the night before. For a drop, the code can stay valid for the whole expiry window, so send it only to the people who need it and remove copies from your notes afterwards.',
          },
          {
            p: 'If you are not sure whether the code reached the right person, do not wait for them to fail. Tell them the file count and the approximate size, and ask them to confirm receipt when they are done.',
          },
        ],
      },
      {
        heading: 'Test with a small set first',
        body: [
          {
            p: 'Before a large handover, send a folder with two or three files and confirm it arrives as expected. This shows whether the receiver has the tool installed, whether the network allows the connection, and whether the paths look right. Then send the full set with the same steps.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is designed for text that a teammate or an AI agent needs to read or run. Paste the files, copy the code and the commands, and the recipient pulls them when it suits them.',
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
        p: 'Guest drops accept 20 files and 512 KB in total, and they expire after 24 hours. For binary files, use a live transfer tool.',
      },
    ],
    faqs: [
      {
        q: 'Is Magic Wormhole end to end encrypted?',
        a: 'Magic Wormhole is designed to encrypt the transfer end to end using the shared code. Read its documentation for the details of how that works before you rely on it for sensitive data.',
      },
      {
        q: 'Can the recipient get the files after I log off?',
        a: 'With a live tool, usually not, because the transfer needs both ends at once. With a Termlink drop, the recipient can pull the files until the drop expires.',
      },
      {
        q: 'Which tool works for a folder of code?',
        a: 'Either can. Wormhole sends the folder as a transfer. A drop keeps the paths of each text file and writes them into a folder with one command.',
      },
    ],
    related: ['croc-vs-termlink', 'scp-vs-termlink', 'send-files-to-a-remote-server-over-ssh'],
    published: '2026-12-18',
    keywords: ['magic wormhole alternative', 'wormhole vs', 'send files between computers terminal'],
  },
  {
    slug: 'scp-vs-termlink',
    title: 'scp vs Termlink for sharing code',
    description:
      'scp or Termlink for code? Compare copying over SSH with a code drop. See which fits a server you control and which fits a handover to a friend.',
    group: 'Alternatives',
    answer:
      'scp copies files over SSH to a machine you can log in to, so it suits moving code to your own server or a colleague who has access. Termlink needs no login and no shared server: you create a drop, send the code, and the recipient pulls the files into a folder. Use scp when you control both ends, and a drop when you do not.',
    sections: [
      {
        heading: 'What scp needs',
        body: [
          {
            p: 'scp is part of the OpenSSH toolset on most systems. It works only when the sender can reach the destination over SSH, and the sender has a login or key for that machine. It is a strong choice for moving files between machines you manage.',
          },
          {
            code: 'scp -r ./project user@server.example.com:/home/user/',
            label: 'Copy a folder to a server you can log in to',
          },
          {
            p: 'Replace user and the host with your own values. Use an SSH key rather than a password where you can.',
          },
        ],
      },
      {
        heading: 'What a drop needs',
        body: [
          {
            p: 'A drop needs only a browser or a terminal and an internet connection. The recipient needs no login to your machine and no key exchange. They run one command, and the files land in a folder named after the code.',
          },
          {
            table: {
              head: ['Need', 'scp over SSH', 'Termlink drop'],
              rows: [
                ['Login to destination', 'Required', 'Not required'],
                ['Keys or passwords', 'SSH keys or passwords', 'None'],
                ['Folder structure', 'Kept by copy', 'Kept for text files'],
                ['Binary files', 'Yes', 'No, text only'],
                ['Expiry', 'You manage it', 'Guest drops expire after 24 hours'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Pick by who controls the machine',
        body: [
          {
            ul: [
              'You own the server and want a deploy copy: scp or rsync.',
              'A colleague needs your code on their laptop and has no access to your server: a drop.',
              'A teaching setup where students pull a starter project: a drop.',
            ],
          },
        ],
      },
      {
        heading: 'Protect the files either way',
        body: [
          {
            p: 'Whether you copy over SSH or share a code, remove secrets first. Keys in a server copy are as sensitive as keys in a drop.',
          },
        ],
      },
      {
        heading: 'Check permissions after a copy',
        body: [
          {
            p: 'A copy from Windows can leave the execute bit off, and the mode on the destination is not always what you expect. After you copy a script to a server, check its permissions and set them explicitly if the script must run.',
          },
          {
            code: 'ssh user@server.example.com "ls -l /home/user/project/deploy.sh"',
            label: 'Check the mode on the server',
          },
          {
            code: 'ssh user@server.example.com "chmod +x /home/user/project/deploy.sh"',
            label: 'Make the script executable',
          },
          {
            p: 'A drop has a similar issue. Pulled files are written as plain files, so a script that needs to run may need its mode changed on the machine that uses it. Read the script first, then set the mode only if you need it.',
          },
        ],
      },
      {
        heading: 'Keep a copy of what you changed',
        body: [
          {
            p: 'When you copy files to a server, keep a copy of what you changed on your own machine. If the copy overwrites a file the server needed, you can compare it with your local version and restore the right one. A version control system does this automatically, and a dated folder works when there is none.',
          },
          {
            p: 'For a drop, the snapshot itself is the record. Keep the code of each drop in your own repository so you can rebuild the snapshot later.',
          },
        ],
      },
      {
        heading: 'Use a dedicated account for file copies',
        body: [
          {
            p: 'When several people copy files to the same server, give each person their own account and limit what it can write. A shared login makes it impossible to tell who changed what. Remove the account when the person leaves the project, and rotate any keys that were shared.',
          },
        ],
      },
      {
        heading: 'Verify the copy on the destination',
        body: [
          {
            p: 'A copy can finish with an error the command does not show, especially over a slow link. After you copy a folder, compare the number of files and the total size on both ends. A checksum of the main file gives a stronger check when the content must match exactly. The check takes a few seconds and catches a partial copy before the code is run.',
          },
          {
            code: 'ssh user@server.example.com "cd /home/user/project && find . -type f | wc -l"',
            label: 'Count the files on the server (macOS and Linux client)',
          },
          {
            p: 'Run the same count in the source folder and compare the two numbers. Matching counts do not prove the content is identical, so use a checksum for files that must match exactly.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink fits the case where the recipient is not on your server. Drop the folder, send the 7-digit code, and let the recipient run the command for their shell.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops hold up to 20 files and 512 KB in total, and they expire after 24 hours. Do not put secrets in a drop.',
      },
    ],
    faqs: [
      {
        q: 'Can I use scp with Termlink?',
        a: 'They solve different problems. scp moves files to a machine you can log in to. Termlink gives a recipient the files through a code, with no login to your side.',
      },
      {
        q: 'Is scp still the right tool for deployments?',
        a: 'For a server you manage, a deploy process over SSH is a common choice. Check your own deployment process before changing it.',
      },
      {
        q: 'What if my files include binaries?',
        a: 'Use scp, rsync or a file service for binaries. Termlink accepts only UTF-8 text files with no NUL bytes.',
      },
    ],
    related: ['send-files-to-a-remote-server-over-ssh', 'rsync-vs-termlink-for-small-code', 'transfer-files-to-server-without-scp'],
    published: '2026-12-18',
    keywords: ['scp alternative', 'scp vs', 'copy files over ssh'],
  },
  {
    slug: 'rsync-vs-termlink-for-small-code',
    title: 'rsync vs Termlink for a small code folder',
    description:
      'rsync or Termlink for a small code folder? Compare incremental sync over SSH with a one-time drop. Choose by how often the files change.',
    group: 'Alternatives',
    answer:
      'rsync copies only the changed parts of a folder over SSH, which makes it excellent for keeping two machines you control in step. Termlink is a one-time drop: you send a snapshot of text files with a code, and the recipient pulls it. For a small folder that changes often between machines you own, rsync is the better tool. For a snapshot handed to someone else, a drop is simpler.',
    sections: [
      {
        heading: 'What rsync does well',
        body: [
          {
            p: 'rsync compares source and destination and transfers only the differences. With options for archive mode and compression, it keeps a folder in sync across repeated runs. It needs SSH access to the remote side.',
          },
          {
            code: 'rsync -avz ./project/ user@server.example.com:/home/user/project/',
            label: 'Sync a folder to a server you can log in to',
          },
          {
            p: 'The trailing slash on the source matters: it copies the contents of the folder, not the folder itself. Run with a dry-run flag first if you are unsure.',
          },
        ],
      },
      {
        heading: 'When a snapshot is enough',
        body: [
          {
            p: 'A snapshot is a set of files at one moment. A colleague wants the code to run, an AI agent needs to read it, or a student needs a starter project. None of these need a live sync. They need a complete, correct copy with the folder layout intact.',
          },
          {
            table: {
              head: ['Need', 'rsync', 'Termlink drop'],
              rows: [
                ['Repeated updates', 'Strong fit', 'Create a new drop each time'],
                ['Login required', 'Yes, on the remote side', 'No'],
                ['Changes only', 'Yes', 'No, the whole set is sent'],
                ['Text only', 'No, any file type', 'Yes, UTF-8 text only'],
                ['Recipient steps', 'Needs their own rsync access', 'Runs one command'],
              ],
            },
          },
        ],
      },
      {
        heading: 'A simple rule',
        body: [
          {
            ul: [
              'Same two machines, many updates: rsync.',
              'One handover, text only, recipient not on your server: a drop.',
              'Mixed binary and text project for a server deploy: rsync or scp.',
            ],
          },
        ],
      },
      {
        heading: 'Check the folder before a handover',
        body: [
          {
            p: 'Before creating a drop, list what will be included. Exclude build output, dependency folders and environment files.',
          },
          {
            code: 'find ./project -type f -not -path "*/node_modules/*" -not -name ".env" | sort',
            label: 'macOS and Linux',
          },
        ],
      },
      {
        heading: 'Preview a sync before it runs',
        body: [
          {
            p: 'rsync deletes files on the destination only when you ask it to, but a mistake in the source path can still overwrite the wrong folder. Run a dry run first and read the list it prints. The dry run changes nothing, so it is the safest way to learn what a command will do.',
          },
          {
            code: 'rsync -avz --dry-run --delete ./project/ user@server.example.com:/home/user/project/',
            label: 'Preview a sync, changes nothing (macOS and Linux)',
          },
          {
            p: 'When the list looks right, remove the dry-run flag and run the command. A drop has no sync step at all, so it avoids this class of mistake, but it also gives you no updates. Pick the tool that matches the job, and preview the work either way.',
          },
        ],
      },
      {
        heading: 'Exclude files that should not leave your machine',
        body: [
          {
            p: 'rsync copies everything unless you tell it otherwise. Use an exclude list for dependency folders, build output and environment files. The same list keeps a handover small and stops secrets from reaching a server by accident.',
          },
          {
            code: 'rsync -avz --exclude node_modules --exclude .env ./project/ user@server.example.com:/home/user/project/',
            label: 'Copy a folder without dependencies or secrets (macOS and Linux)',
          },
        ],
      },
      {
        heading: 'Keep a log of what each sync changed',
        body: [
          {
            p: 'rsync prints the names of files it transfers when you use the verbose flag. Save that output to a file for any sync to a shared server. If something breaks later, the log shows exactly which files moved and when, and it is much faster than searching the whole server by hand.',
          },
        ],
      },
      {
        heading: 'Choose between a sync and a snapshot by frequency',
        body: [
          {
            p: 'The right tool depends on how often the files change and who needs them. A folder that changes several times a day between two machines you control is a sync job. A folder that you update once a week and send to someone else is a snapshot job. Most small projects start as snapshots and move to a sync once the same two machines need the code every day.',
          },
          {
            p: 'When you move from a snapshot to a sync, do it deliberately. Decide which copy is the master, set up the sync in one direction, and stop sending new snapshots from the other copy. Two sources of truth that both change is the easiest way to lose work.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink takes the snapshot. Drop the folder, leave out build output and secrets, and share the code. The recipient pulls the files and reads them.',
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
        p: 'Guest drops hold 20 files and 512 KB in total, and they expire after 24 hours. For frequent syncing between servers, use rsync instead.',
      },
    ],
    faqs: [
      {
        q: 'Can rsync send a folder to someone without a login?',
        a: 'Not usually. rsync needs SSH access to the remote side. For a recipient without access, use a drop or another file sharing method.',
      },
      {
        q: 'Does a drop update when I change a file?',
        a: 'No. A drop is a fixed set. Create a new drop with the changed files, and tell the recipient the new code.',
      },
      {
        q: 'Should I exclude .env files?',
        a: 'Yes. Environment files often hold secrets. Remove or replace their values before sharing any folder, whether by rsync or a drop.',
      },
    ],
    related: ['scp-vs-termlink', 'send-files-to-a-remote-server-over-ssh', 'share-code-in-a-computer-lab'],
    published: '2026-12-18',
    keywords: ['rsync alternative', 'rsync vs', 'share small code folder'],
  },
  {
    slug: 'wetransfer-alternative-for-code',
    title: 'WeTransfer alternative for sharing code files',
    description:
      'Looking for a WeTransfer alternative for code? Compare a file transfer service with a code drop that keeps folder paths for text files.',
    group: 'Alternatives',
    answer:
      'WeTransfer is a web service for sending large files to someone by link, and it suits binary files such as video, design assets and archives. For source code, a drop that keeps folder paths and gives a pull command is often a better fit, because the recipient gets the files in a working layout. Termlink covers text files only, so use a transfer service for anything binary.',
    sections: [
      {
        heading: 'What a transfer service is for',
        body: [
          {
            p: 'A web transfer service accepts a file through the browser and sends a download link to the recipient. It works well for large or binary files, and the recipient needs only a browser. Limits, expiry and account rules differ between services, so check the current terms of the service you use.',
          },
          {
            p: 'For a code project, the transfer usually arrives as one archive. The recipient must extract it, check the folder layout and confirm nothing is missing.',
          },
        ],
      },
      {
        heading: 'Where code needs a different shape',
        body: [
          {
            ul: [
              'Source files need their relative paths to import each other.',
              'A reviewer wants to read a few files, not unpack an archive.',
              'An AI coding agent needs the files as text, ideally in one Markdown file.',
              'A teacher wants students to pull a starter project with one command.',
            ],
          },
          {
            table: {
              head: ['Need', 'Transfer service', 'Termlink drop'],
              rows: [
                ['Large binary file', 'Good fit', 'Not supported'],
                ['Source tree with folders', 'Packed in an archive', 'Paths kept as separate files'],
                ['Recipient reads text', 'Must extract first', 'Page or pull command'],
                ['Account needed', 'Varies by service', 'Not for guests'],
                ['Expiry', 'Check the service', 'Guest drops expire after 24 hours'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Prepare a code folder before sending',
        body: [
          {
            ol: [
              'Remove build output, caches and dependency folders.',
              'Remove or redact every file that holds credentials.',
              'Write a short README that names the entry point.',
              'Choose the right channel: archive for binaries, drop for text.',
            ],
          },
        ],
      },
      {
        heading: 'Separate binary files from source files',
        body: [
          {
            p: 'A typical project mixes source code with things that are not text, such as images, fonts, compiled output and databases. Split them before you share. Send the source as text, and send binaries through a transfer service or a shared folder that the recipient already uses.',
          },
          {
            ul: [
              'Source: .js, .ts, .py, .md, .json, .html, .css and other text files.',
              'Binary: images, fonts, archives, compiled files and database files.',
              'Generated: build output and dependency folders, which the recipient can rebuild.',
            ],
          },
          {
            p: 'This split keeps the code handover small and readable. The recipient gets the files they need to read and run, and can fetch the large assets separately when they are needed.',
          },
        ],
      },
      {
        heading: 'Check the archive before you send it',
        body: [
          {
            p: 'An archive can carry files you did not mean to share. Before you create one, list the contents and read the names. Many accidental leaks come from a forgotten configuration file, a local database or a backup copy that sat in the project folder.',
          },
          {
            code: 'tar -tzf project.tar.gz',
            label: 'List the contents of an archive (macOS and Linux)',
          },
          {
            p: 'On Windows, open the archive in the file manager or list its contents with the tool you used to create it before you upload.',
          },
        ],
      },
      {
        heading: 'Ask for the expected layout',
        body: [
          {
            p: 'Include a short tree of the folders in the message. A recipient who sees the expected layout can spot a missing folder at once, instead of finding out when the code fails to run. Keep the tree short, and show only the folders that matter to the entry point.',
          },
        ],
      },
      {
        heading: 'Include a checklist with the handover',
        body: [
          {
            p: 'A short checklist turns a handover into a repeatable step. Include the entry point, the command that runs the code, the required version of the language or tool, and the expected output. The recipient ticks each item, and any item they cannot tick points to the exact problem. This is faster than a long email thread about what went wrong.',
          },
          {
            p: 'Keep the checklist in the same folder as the code, as a plain text file. It travels with the files, and it stays correct as long as the snapshot does.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is for the text side of a project. Drop the folder, and the files keep their paths. The recipient runs one command to write them into a folder named after the code.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux',
      },
      {
        p: 'Guest drops accept up to 20 files and 512 KB in total, with each file up to 1 MB. Binary files are rejected, so send images and archives with a transfer service.',
      },
    ],
    faqs: [
      {
        q: 'Can I use Termlink instead of WeTransfer for a zip?',
        a: 'No. Termlink does not accept zip archives or other binary files. Unpack the code and send only its text files.',
      },
      {
        q: 'Why keep the folder structure?',
        a: 'Imports and paths depend on the layout. A file in the wrong folder can break a program even if its content is correct.',
      },
      {
        q: 'Is a transfer link private?',
        a: 'Treat it as shared with anyone who has the link. Check the service terms for who can access the link and for how long.',
      },
    ],
    related: ['google-drive-alternative-for-code-files', 'free-online-file-sharing-for-code', 'share-code-with-ai-without-uploading-zip'],
    published: '2026-12-18',
    keywords: ['wetransfer alternative', 'share code files online', 'send source code to a friend'],
  },
  {
    slug: 'google-drive-alternative-for-code-files',
    title: 'Google Drive alternative for code files',
    description:
      'Google Drive for code files? Compare a cloud folder with a code drop that keeps paths and needs no account. Learn which fits a handover.',
    group: 'Alternatives',
    answer:
      'Google Drive is a cloud storage service that syncs folders across devices and shares files by link, which suits ongoing work across your own machines. For a one-time handover of code files to someone, a drop is often simpler: the recipient gets a code and one pull command, with no account and no sync client. Keep Drive for storage you maintain, and use a drop for a snapshot.',
    sections: [
      {
        heading: 'Where a cloud folder helps',
        body: [
          {
            p: 'A cloud folder keeps files in sync between your devices and makes them available to people you share with. It is a good home for documents, notes and project material you return to often. Storage quotas and sharing options depend on your plan, so check the current details in the service.',
          },
        ],
      },
      {
        heading: 'Where a snapshot is simpler',
        body: [
          {
            p: 'Code files often fall apart in a shared folder. A teammate downloads the folder, the sync client changes line endings, a file is opened in the wrong program, or the sharing link gives edit access nobody meant to give. A snapshot avoids those issues because the recipient receives a fixed copy.',
          },
          {
            table: {
              head: ['Need', 'Cloud folder', 'Termlink drop'],
              rows: [
                ['Ongoing sync', 'Built for it', 'Not a sync tool'],
                ['Recipient account', 'Often needed', 'Not needed for guests'],
                ['Folder paths', 'Kept', 'Kept for text files'],
                ['Edit access risk', 'Depends on the share setting', 'Fixed copy, not a shared folder'],
                ['Expiry', 'Until you remove it', 'Guest drops expire after 24 hours'],
              ],
            },
          },
          {
            p: 'Terms, quotas and sharing defaults can change. Confirm them in your account before you rely on them.',
          },
        ],
      },
      {
        heading: 'Share a folder of code from a cloud drive',
        body: [
          {
            ol: [
              'Remove build output and dependency folders from the copy you share.',
              'Remove credentials from every file.',
              'Set the link to view only, if the service offers that option.',
              'Tell the recipient which file is the entry point.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the snapshot and the source apart',
        body: [
          {
            p: 'A cloud folder is a good place for the working copy, and a snapshot is a good place for a handover. Mixing them causes confusion, because the recipient cannot tell which copy is current. Name each snapshot with its date, and keep the working folder in one clear place.',
          },
          {
            p: 'When a student or colleague asks for the code, send the snapshot and say it is a snapshot. When you keep working, update the folder and create a new snapshot only when it is ready for someone else.',
          },
          {
            ol: [
              'Keep the working copy in a folder you control, such as a repository.',
              'Create a snapshot with a date in its title when you hand over code.',
              'Tell the recipient which snapshot is current, and remove any older copies that are no longer needed.',
            ],
          },
        ],
      },
      {
        heading: 'Decide who can open the link',
        body: [
          {
            p: 'A shared link is only as private as its setting. Decide who should open the file, then pick the narrowest option the service offers. Remove access when the project ends, and check the list of people who can still open the folder.',
          },
          {
            p: 'A link sent in a public channel is visible to everyone in it. Send links to the people who need them, and treat a forwarded link as a new share you may need to revoke.',
          },
        ],
      },
      {
        heading: 'Agree how feedback comes back',
        body: [
          {
            p: 'When a colleague reviews a snapshot, agree on where their comments go. A reply in the same thread, a note in a repository issue or a comment in the code all work. Mixing channels scatters the feedback, so pick one and tell the reviewer before they start.',
          },
        ],
      },
      {
        heading: 'Protect the snapshot from later edits',
        body: [
          {
            p: 'A shared folder invites edits, and an edit to the shared copy changes what everyone sees. If you hand over a snapshot, give the recipient a fixed copy they can change on their own machine, not a live folder they can write to. Make the snapshot read-only when the service and the file system allow it, and keep your working folder separate so that your next change does not surprise the reviewer.',
          },
          {
            p: 'A dated copy is the simplest protection. Name it with the date and the version, and never reuse the name for a new version.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink gives a recipient the code files as a snapshot, with no account. Drop the folder on the site, send the code, and the recipient pulls the files with one command.',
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
        p: 'Guest drops hold 20 files and 512 KB in total and expire after 24 hours. For a folder you keep updating, use a cloud drive or version control.',
      },
    ],
    faqs: [
      {
        q: 'Does Termlink sync changes to my files?',
        a: 'No. A drop is a fixed snapshot. Make a new drop when the code changes, and send the new code.',
      },
      {
        q: 'Can I share a Drive folder with code in it?',
        a: 'Yes, within the limits of the service. Keep secrets out of the folder, and set sharing to the narrowest option that works.',
      },
      {
        q: 'Which one should I use for a class?',
        a: 'For a starter project that students pull once, a drop is quick. For materials you update across a term, a shared folder or a repository is better.',
      },
    ],
    related: ['wetransfer-alternative-for-code', 'gist-vs-termlink-for-quick-sharing', 'usb-drive-alternative-for-lab-computers'],
    published: '2026-12-18',
    keywords: ['google drive alternative', 'share code from drive', 'cloud folder for code'],
  },
  {
    slug: 'usb-drive-alternative-for-lab-computers',
    title: 'USB drive alternative for lab computers',
    description:
      'Need a USB drive alternative for lab computers? Compare carrying code on a stick with a code drop that pulls files with one command.',
    group: 'Alternatives',
    answer:
      'A USB drive is a common way to carry files between machines, but it needs physical handling, can carry malware and is often blocked by lab policy. A code drop is an alternative for text files: the instructor or student creates a drop, shares the code, and each machine pulls the files with one command. Check your lab policy before you bring any device or run any script.',
    sections: [
      {
        heading: 'Why a stick is not always the answer',
        body: [
          {
            p: 'A USB stick is simple and works offline. It also gets lost, can be full, and may be blocked by security settings in a managed lab. Files copied from a stick can carry malware from another machine, so many labs restrict removable storage.',
          },
          {
            p: 'A drop avoids the physical handling. It needs an internet connection on the machine that pulls the files, and the files are text only.',
          },
        ],
      },
      {
        heading: 'Compare the options',
        body: [
          {
            table: {
              head: ['Question', 'USB drive', 'Code drop'],
              rows: [
                ['Works offline', 'Yes', 'No, needs internet'],
                ['Binary files', 'Yes', 'No, text only'],
                ['Lab policy', 'Often restricted', 'Check with your admin'],
                ['Setup per machine', 'Copy by hand', 'One command'],
                ['Expiry', 'Until erased', 'Guest drops expire after 24 hours'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Use the approach your lab allows',
        body: [
          {
            ul: [
              'Ask the lab administrator which tools and scripts are permitted before you run one.',
              'Use a drop only for text files you wrote or are allowed to share.',
              'Check the pulled files on a machine you trust before you run them.',
            ],
          },
        ],
      },
      {
        heading: 'A simple classroom flow',
        body: [
          {
            ol: [
              'The instructor creates a drop with the starter files and posts the code.',
              'Each student runs the command for their shell in a folder they choose.',
              'Students confirm the file list matches the instructions.',
              'The drop expires, so the next class uses a new code.',
            ],
          },
        ],
      },
      {
        heading: 'Plan for the machines in the room',
        body: [
          {
            p: 'Lab machines differ. Some have the tools installed, some run an older operating system, and some block scripts. Before the class, test the pull on one machine of each type, and note which shell each one uses. A short test in advance saves a room full of questions during the session.',
          },
          {
            ul: [
              'Confirm which shell each machine opens: PowerShell on Windows, a terminal on macOS or Linux.',
              'Confirm that the machine can reach the internet and the site.',
              'Confirm that the folder where files land is writable and not shared with other students.',
              'Keep a printed copy of the commands as a backup.',
            ],
          },
          {
            p: 'With these checks done, the handover itself takes a few minutes. Students spend their time on the exercise instead of fixing setup problems.',
          },
        ],
      },
      {
        heading: 'Clean up after the session',
        body: [
          {
            p: 'A shared lab machine should not keep a student project after the class ends. Ask students to remove their folders before they leave, and check the drop expiry so the code stops working. If the machine stores anything in a shared location, clear it at the end of the day.',
          },
          {
            p: 'Tell students which folder the files went to, so they can copy their own work to their own storage before the session ends.',
          },
        ],
      },
      {
        heading: 'Plan for students who fall behind',
        body: [
          {
            p: 'Some students will miss the setup step or lose their place. Keep a short fallback: a copy of the files on a shared page the instructor controls, and a list of the three most common errors with their fixes. A quick fallback keeps the whole room moving while one student catches up.',
          },
        ],
      },
      {
        heading: 'Keep the activity inside the lesson',
        body: [
          {
            p: 'A lab session has a fixed amount of time, and every extra step costs attention. Use the same commands each week so the students learn them once. Keep the exercise files small enough that the pull takes seconds, and put the explanation in the lesson rather than in the files. When the setup is routine, the time goes to the subject instead of the tooling.',
          },
          {
            p: 'Ask one student per table to check the result, so the instructor can see the problem on one screen rather than walking the room.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink is designed for the text side of a lab exercise. The instructor drops the starter files, and students pull them with one command for their operating system.',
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
        p: 'Guest drops hold 20 files and 512 KB in total, and they expire after 24 hours. Keep solutions and grading material out of the drop.',
      },
    ],
    faqs: [
      {
        q: 'Do students need an account?',
        a: 'No. Guest drops need no sign-up. Students only need the code and a terminal.',
      },
      {
        q: 'Can I use a drop when the lab has no internet?',
        a: 'No. The pulling machine needs internet access to reach the site. In that case a local copy on an approved device is the option.',
      },
      {
        q: 'What about running downloaded scripts in a lab?',
        a: 'Check the policy first. Termlink pull commands run the pull script, which writes files, so know what the script does before you run it in any shared environment.',
      },
    ],
    related: ['share-code-in-a-computer-lab', 'scp-vs-termlink', 'croc-vs-termlink'],
    published: '2026-12-18',
    keywords: ['usb drive alternative', 'lab computers file transfer', 'share files in a classroom'],
  },
];
