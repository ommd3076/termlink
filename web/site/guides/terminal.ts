import type { Guide } from './model';

export const TERMINAL_GUIDES: Guide[] = [
  {
    slug: 'share-files-to-powershell',
    title: 'How to share files to PowerShell with one command',
    description:
      'Create a drop, then run one PowerShell command in the folder you want. The files appear in a new folder on your machine.',
    group: 'Terminal',
    answer:
      'Create a drop in the browser, copy the PowerShell command it shows, and run it in the folder that should receive the files. Termlink writes the Markdown file and, for dynamic drops, the files into a new folder named after the code.',
    sections: [
      {
        heading: 'Steps',
        body: [
          {
            ol: [
              'Open the Termlink home page and drop the files, or pick a folder. Check the list of paths.',
              'Choose Create link. Copy the PowerShell command from the result.',
              'Open Windows PowerShell or PowerShell 7 in the folder that should receive the files.',
              'Paste the command and press Enter.',
            ],
          },
          { code: 'irm {origin}/<code> | iex', label: 'PowerShell' },
          {
            p: 'Before you run it, check where you are. The command writes into the current folder, so cd to the right place first.',
          },
          { code: 'Set-Location C:\\Projects\\demo\nGet-ChildItem', label: 'Check the folder' },
        ],
      },
      {
        heading: 'What the command does',
        body: [
          {
            p: 'irm is the short name for Invoke-RestMethod. It downloads the text at the address. iex is the short name for Invoke-Expression, which runs text as PowerShell. So the line downloads a script from Termlink and runs it. That script writes the drop into the current folder. It does not run the files that the drop contains.',
          },
          {
            p: 'Because the command runs something you downloaded, it deserves the same care as any script. If you want to read it first, save it and look at it, as described in the download guide.',
          },
        ],
      },
      {
        heading: 'If the command does nothing',
        body: [
          {
            ul: [
              'Check that the code is correct and the drop has not expired. Guest drops are deleted 24 hours after they are created.',
              'Check your network connection. A proxy or firewall can block the request.',
              'If PowerShell says running scripts is disabled, read the execution policy guide. It explains the setting and how to view it.',
              'If PowerShell says irm is not recognized, you are probably in Command Prompt. Open PowerShell instead.',
            ],
          },
        ],
      },
      {
        heading: 'Use it with a teammate',
        body: [
          {
            p: 'The recipient only needs PowerShell and the code. They do not need an account. Send the code in chat, and say which folder to run the command in. If you share a whole project, say that the files will appear in a new folder named after the code, so the teammate knows where to look.',
          },
        ],
      },
      {"heading": "Remove a drop's files", "body": [{"p": "The files from a pull stay on disk until you remove them. For a dynamic drop, the folder named after the code holds them, so removing that folder removes everything the pull wrote for that drop."}, {"code": "Remove-Item -Recurse .\\<code>-files", "label": "Remove the drop folder"}, {"p": "Check the name before you run this command. Removing the wrong folder cannot be undone from the command line, so list the folder with Get-ChildItem first."}]},
    ],
    withTermlink: [
      {
        p: 'Every drop shows its PowerShell command, its shell command and its Markdown address. The drop page also has a Report link if something in the drop should not be shared. The PowerShell pull writes only into the current folder: the drop Markdown file and, for dynamic drops, a new folder named after the code.',
      },
    ],
    faqs: [
      {
        q: 'Do I need Administrator rights?',
        a: 'No. The pull writes files into the folder you run it in, and that folder is usually one you already own. Administrator rights are not needed.',
      },
      {
        q: 'Which PowerShell should I use?',
        a: 'Windows PowerShell 5.1, which ships with Windows, and PowerShell 7 both support irm and iex. Command Prompt does not.',
      },
      {
        q: 'Can I run the command twice?',
        a: 'Running it again writes the same files again. Use a new folder if you want to keep the earlier result.',
      },
    ],
    related: ['download-file-with-powershell-irm', 'fix-running-scripts-is-disabled-on-this-system', 'fix-irm-is-not-recognized'],
    howTo: {
      name: 'Share files to PowerShell with one command',
      steps: [
        'Create a drop with the files.',
        'Copy the PowerShell command from the result.',
        'Open PowerShell in the target folder.',
        'Paste the command and press Enter.',
      ],
    },
  },
  {
    slug: 'download-file-with-powershell-irm',
    title: 'How to download a file with PowerShell irm',
    description:
      'Download a file with PowerShell using Invoke-RestMethod (irm) or Invoke-WebRequest, and check it with a hash before you run it.',
    group: 'Terminal',
    answer:
      'Use Invoke-WebRequest with -OutFile to save a file to disk, or Invoke-RestMethod with -OutFile for the same job. Save first, read the file, check its hash, and only then run it. Piping straight into iex skips those checks.',
    sections: [
      {
        heading: 'Save a file to disk',
        body: [
          {
            p: 'Invoke-RestMethod (alias irm) returns the body of a response. Adding -OutFile writes it to a file instead. Invoke-WebRequest (alias iwr) does the same job and also returns headers. Either one works for a plain file download.',
          },
          {
            code: 'irm https://example.com/notes.txt -OutFile notes.txt',
            label: 'Download to notes.txt',
          },
          {
            code: 'Invoke-WebRequest -Uri https://example.com/notes.txt -OutFile notes.txt',
            label: 'The same with Invoke-WebRequest',
          },
          {
            p: 'Use the full cmdlet names in scripts, because aliases can differ between shells and versions. The aliases are fine at the prompt.',
          },
        ],
      },
      {
        heading: 'Check the file before you use it',
        body: [
          {
            p: 'A hash is a short fingerprint of a file. If the publisher gives you a SHA-256 value, compare it with the value your download produces. A mismatch means the file changed on the way or is not the file you expected.',
          },
          { code: 'Get-FileHash -Algorithm SHA256 .\\notes.txt', label: 'Show the SHA-256 hash' },
          {
            p: 'Open the file in an editor and read it. A short script is easy to read in full. A longer one is worth skimming for lines that download more code, change system settings or send data away.',
          },
        ],
      },
      {
        heading: 'Run a downloaded script',
        body: [
          {
            p: 'Once you have read a script, run it from its file. Running a saved file lets you see what you are running, and you can run it again later without downloading it a second time.',
          },
          { code: '.\\script.ps1', label: 'Run a saved script in the current folder' },
          {
            p: 'If PowerShell refuses to run a saved script, the execution policy is the likely cause. See the guide on running scripts being disabled before you change that setting.',
          },
        ],
      },
      {"heading": "Download several files", "body": [{"p": "A short loop downloads a list of files into the current folder. Each file is saved under its own name, and the loop stops if a download fails, so a partial set does not go unnoticed."}, {"code": "$ErrorActionPreference = 'Stop'\nforeach ($name in @('notes.txt', 'config.json')) {\n    Invoke-WebRequest -Uri \"https://example.com/$name\" -OutFile $name\n}", "label": "Download a list of files"}, {"p": "Set $ErrorActionPreference to Stop so that a failed request ends the script. Without it, PowerShell reports the error and continues with the next line."}]},
      {"heading": "Check the result", "body": [{"p": "After downloading, list the files with their sizes and hashes. A zero-byte file usually means the request was redirected or blocked, and it should be fetched again."}, {"code": "Get-ChildItem .\\notes.txt, .\\config.json | Select-Object Name, Length", "label": "List names and sizes"}]},
    ],
    withTermlink: [
      {
        p: 'A Termlink pull is a script at a short address. If you want to read it before you run it, save it to a file and open it. Use the drop code in the address:',
      },
      {
        code: 'irm {origin}/<code> -OutFile review.ps1\nGet-Content .\\review.ps1',
        label: 'Save the pull script and read it',
      },
      {
        p: 'When you are satisfied, run the file with .\\review.ps1. This is the same action as piping to iex, with a chance to read first.',
      },
    ],
    faqs: [
      {
        q: 'Is irm the same as Invoke-RestMethod?',
        a: 'Yes. irm is a built-in alias for Invoke-RestMethod in PowerShell 3.0 and later. The alias works at the prompt, and the full name is clearer in scripts.',
      },
      {
        q: 'Does -OutFile keep the original file name?',
        a: 'No. -OutFile uses the name you give it. Use the name the publisher uses if you want to match a hash list.',
      },
      {
        q: 'Why not pipe the download into iex?',
        a: 'Piping runs the text immediately, before you can read it or check its hash. Saving first costs one extra line and gives you a chance to review.',
      },
    ],
    related: ['share-files-to-powershell', 'is-curl-pipe-sh-safe', 'fix-irm-is-not-recognized'],
    howTo: {
      name: 'Download a file with PowerShell and check it',
      steps: [
        'Save the file with Invoke-RestMethod and -OutFile.',
        'Read the file.',
        'Compare the hash with Get-FileHash.',
        'Run the saved file.',
      ],
    },
  },
  {
    slug: 'curl-file-sharing-from-terminal',
    title: 'File sharing from the terminal with curl',
    description:
      'Use curl to fetch a drop from macOS, Linux or Windows. Save the files, read them first, and run the pull with the shell command.',
    group: 'Terminal',
    answer:
      'curl downloads a URL to standard output or to a file. With Termlink, run curl -sL against the drop address. Use /sh for the shell pull, or /md for one Markdown file. Add -o to save the output before you read or run it.',
    sections: [
      {
        heading: 'The flags you need',
        body: [
          {
            ul: [
              '-s makes curl quiet, so only the content is printed.',
              '-L follows redirects, which matters when a link moves.',
              '-o saves the output to a named file instead of printing it.',
              '-f makes curl fail on HTTP errors instead of saving an error page.',
            ],
          },
          {
            p: 'A common safe form is curl -fsSL with the address. The capital S keeps errors visible even though the output is quiet.',
          },
        ],
      },
      {
        heading: 'Fetch a drop',
        body: [
          {
            ol: [
              'Create a drop and copy its code.',
              'Save the Markdown file to read it. This does not run anything.',
            ],
          },
          { code: 'curl -fsSL {origin}/<code>/md -o drop.md', label: 'Save the Markdown output' },
          {
            p: 'Then run the shell pull, once you are happy with what the Markdown shows you about the files.',
          },
          { code: 'curl -sL {origin}/<code>/sh | sh', label: 'Shell pull' },
        ],
      },
      {
        heading: 'On Windows',
        body: [
          {
            p: 'In PowerShell, curl is an alias for Invoke-WebRequest, which takes different arguments. Use curl.exe to get the real program, which ships with current Windows versions. The same flags work with it.',
          },
          { code: 'curl.exe -fsSL {origin}/<code>/md -o drop.md', label: 'Windows PowerShell' },
        ],
      },
      {"heading": "When a request fails", "body": [{"p": "With -f, curl exits with a non-zero status when the server returns an error, such as 404 for a drop that has expired or 503 when uploads are paused. In sh, check the status right after the command, or rely on set -e to stop the script."}, {"p": "In PowerShell, curl.exe is a native program, so its exit status is in $LASTEXITCODE. Check it after the call instead of assuming the file is complete."}, {"code": "curl.exe -fsSL {origin}/<code>/md -o drop.md\nif ($LASTEXITCODE -ne 0) { Write-Error \"The drop could not be fetched.\" }"}]},
      {"heading": "Use it in a script", "body": [{"p": "A short script is a safe place to combine the Markdown download with checks. The script below stops on the first error, saves the Markdown output and shows how many lines it contains, so you can see that something arrived."}, {"code": "set -e\ncurl -fsSL {origin}/<code>/md -o drop.md\nwc -l drop.md"}, {"p": "Keep the drop code in a variable or an argument rather than in many places, so a new drop only needs one change. Do not put the code in a script that is committed to a public repository if the drop holds anything private."}]},
      {"heading": "Look at what curl is doing", "body": [{"p": "When a download behaves oddly, add -v. Verbose output prints the request and response headers, including any redirects that curl followed. It is useful when a link works in a browser but not in the terminal, because it shows where the request went."}, {"code": "curl -v -fsSL {origin}/<code>/md -o drop.md", "label": "Show the request and response headers"}, {"p": "Verbose output can also show headers you may not want to share in a chat or an issue, so trim it before you paste it anywhere."}]},
    ],
    withTermlink: [
      {
        p: 'Termlink gives each drop three addresses: the PowerShell pull, the shell pull at /sh, and the Markdown output at /md. The shell pull writes the drop into the current folder, and the Markdown output is one file that you can read anywhere. Start with /md when you are not sure what a drop contains.',
      },
    ],
    faqs: [
      {
        q: 'Why use -f?',
        a: 'Without -f, curl saves an error page as if it were the file. With -f, a failed request exits with an error, so a script stops instead of continuing with bad input.',
      },
      {
        q: 'Does curl run the downloaded file?',
        a: 'No. curl only downloads. Only the shell pipe runs what it fetches, and the pipe is the step to review first.',
      },
      {
        q: 'What if curl is missing?',
        a: 'Recent Windows, macOS and most Linux distributions include curl. Install it with your package manager if it is missing.',
      },
    ],
    related: ['is-curl-pipe-sh-safe', 'transfer-files-to-server-without-scp', 'share-files-to-powershell'],
    howTo: {
      name: 'Fetch a drop with curl',
      steps: [
        'Save the Markdown output with curl -fsSL and -o.',
        'Read the saved file.',
        'Run the shell pull if the content is what you expect.',
      ],
    },
  },
  {
    slug: 'transfer-files-to-server-without-scp',
    title: 'Transfer files to a server without scp',
    description:
      'Move text files to a remote server when scp or SFTP is not set up. Use a drop and let the server fetch it with curl.',
    group: 'Terminal',
    answer:
      'If you cannot use scp or SFTP, create a drop and run the shell pull on the server. The server only needs outbound HTTPS and curl, so no inbound port has to be open. This works for text files, not for binary files.',
    sections: [
      {
        heading: 'Choose the right tool first',
        body: [
          {
            p: 'scp, sftp and rsync are the normal tools for moving files to a server you can log into over SSH. They handle binary files and large trees. If you can use one, prefer it, because they are built for the job.',
          },
          {
            p: 'Some servers cannot be reached that way. A school machine, a locked-down host or a server behind a firewall may only allow outbound web traffic. In those cases, a drop works because the server fetches the files itself.',
          },
        ],
      },
      {
        heading: 'Steps when SSH is not available',
        body: [
          {
            ol: [
              'On your computer, create a drop with the text files. Check the list of paths.',
              'Copy the shell command from the result.',
              'Log in to the server with whatever access you have, and cd to the folder that should hold the files.',
              'Run the shell pull there. It writes into the current folder.',
            ],
          },
          { code: 'cd /srv/app\ncurl -sL {origin}/<code>/sh | sh', label: 'On the server' },
          {
            p: 'Read the result with ls and cat. Check that the paths are what you expected before you restart anything that uses the files.',
          },
        ],
      },
      {
        heading: 'Limits to plan around',
        body: [
          {
            ul: [
              'Only UTF-8 text files are accepted. Images, archives, databases and compiled binaries cannot be sent.',
              'A guest drop holds 512 KB in total and 20 files, and each file is at most 1 MB.',
              'The drop is deleted after 24 hours. Pull it while it is still there.',
              'The server must be able to reach the Termlink address over HTTPS.',
            ],
          },
        ],
      },
      {"heading": "Keep a copy of what you sent", "body": [{"p": "Before you run the shell pull, keep a local copy of the files, and note the drop code in your deployment log. If a later change breaks something, you can compare the server files with the local copy instead of guessing which version arrived."}, {"p": "Store the local copy in a folder you control, not in the drop. The drop is deleted after 24 hours, so it is not a backup."}]},
      {"heading": "Check the files on the server", "body": [{"p": "On a Linux server, sha256sum gives a fingerprint for each file. Run it on your computer and on the server, then compare the two outputs. Matching hashes mean the files are the same."}, {"code": "sha256sum config/app.json", "label": "Run on both machines and compare"}]},
    ],
    withTermlink: [
      {
        p: 'A drop is useful for configuration, scripts and source code that fit the limits above. Do not put secrets in a drop, even one that is deleted after a day, because the code is enough to read it. Set real secrets directly on the server by another route.',
      },
    ],
    faqs: [
      {
        q: 'Does the server need to accept incoming connections?',
        a: 'No. The server makes an outgoing HTTPS request to fetch the drop, which is the same kind of request a web browser makes.',
      },
      {
        q: 'Can I send a whole project?',
        a: 'Only if it is small and made of text files. Split large projects into several drops, or use git, rsync or an archive over SSH for the rest.',
      },
      {
        q: 'Is it safe to run the shell pull on a production server?',
        a: 'Run it only on a server you are allowed to change, after reading the commands. A production server deserves a copy of the files in a staging folder first.',
      },
    ],
    related: ['curl-file-sharing-from-terminal', 'is-curl-pipe-sh-safe', 'copy-files-between-windows-and-linux'],
  },
  {
    slug: 'copy-files-between-windows-and-linux',
    title: 'Copy files between Windows and Linux',
    description:
      'Move files between a Windows machine and a Linux machine or WSL. Use the Windows file paths, mounts or a drop for text.',
    group: 'Terminal',
    answer:
      'Inside WSL, your Windows drives appear under /mnt, so C: is /mnt/c. From Windows, the Linux file system is reachable under \\\\wsl.localhost. For text files between two machines, a Termlink drop works without shared folders.',
    sections: [
      {
        heading: 'With WSL on the same computer',
        body: [
          {
            p: 'Windows Subsystem for Linux mounts your Windows drives automatically. A file at C:\\Users\\you\\notes.txt is available in Linux at /mnt/c/Users/you/notes.txt. Copy it with cp as you would on any Linux system.',
          },
          { code: 'cp /mnt/c/Users/you/notes.txt ~/notes.txt', label: 'Inside WSL' },
          {
            p: 'In the other direction, a Linux file is visible from Windows File Explorer under the network name \\\\wsl.localhost, followed by the distribution name and the path. Copy with drag and drop or with copy in PowerShell.',
          },
          { code: 'Copy-Item \\\\wsl.localhost\\Ubuntu\\home\\you\\notes.txt .', label: 'From PowerShell' },
          {
            p: 'The distribution name is the one shown by wsl -l. If your distribution has another name, use that instead of Ubuntu.',
          },
        ],
      },
      {
        heading: 'Between two separate machines',
        body: [
          {
            p: 'When the files are on different computers, a shared folder or a network path may not be available. A drop covers text files in both directions. Create a drop on the machine that has the files. On the other machine, run the command for its shell.',
          },
          {
            ul: [
              'On Windows, use the PowerShell command and run it in the target folder.',
              'On Linux or macOS, use the shell command with curl.',
            ],
          },
        ],
      },
      {
        heading: 'Line endings and paths',
        body: [
          {
            p: 'Windows often writes CRLF line endings, and Linux uses LF. Most tools cope with both, but a shell script with CRLF endings fails with a confusing error. Convert it with dos2unix if you see errors such as bad interpreter.',
          },
          {
            p: 'Use forward slashes in paths shared between systems. Windows accepts them in most places, and Linux requires them.',
          },
        ],
      },
      {"heading": "Copy a whole folder", "body": [{"p": "For a folder, add the recursive flag. On Linux and in WSL, cp -r copies a directory tree. In PowerShell, Copy-Item needs -Recurse, and it creates the destination folder when the source is a folder."}, {"code": "cp -r /mnt/c/Users/you/project ~/project", "label": "WSL, copy a folder tree"}, {"code": "Copy-Item -Recurse C:\\Users\\you\\project \\\\wsl.localhost\\Ubuntu\\home\\you\\", "label": "PowerShell, copy a folder tree"}, {"p": "Copying through the Windows side of WSL is slower than working inside the Linux file system. If the project is large or has many small files, keep it in the Linux home folder and edit it from there."}]},
      {"heading": "Compare the result", "body": [{"p": "After a copy, check that both sides match. On Linux, sha256sum prints a hash for each file. Run it on both machines and compare the output for a few important files. Matching hashes mean the bytes are identical."}, {"code": "sha256sum ~/project/src/main.ts", "label": "Linux or WSL"}, {"code": "Get-FileHash -Algorithm SHA256 .\\project\\src\\main.ts", "label": "PowerShell"}]},
    ],
    withTermlink: [
      {
        p: 'Termlink keeps the relative paths of the files you upload. A folder with src/main.ts and src/util/paths.ts arrives with the same structure on either system, using forward slashes. The pull on Windows writes the files into a new folder named after the code, so you can review them before moving them into place.',
      },
    ],
    faqs: [
      {
        q: 'Are file permissions kept?',
        a: 'Do not rely on a drop to keep Unix permission bits. If a script must be executable on Linux, run chmod +x on it after the pull.',
      },
      {
        q: 'Can I copy files between WSL and Windows while both are on the same computer?',
        a: 'Yes, through the /mnt and \\\\wsl.localhost paths. A drop is not needed for that, and it keeps binary files intact.',
      },
      {
        q: 'Why not use a USB drive?',
        a: 'A USB drive is a good choice when you have one and the files are large or binary. A drop is useful when you only have a browser and a terminal.',
      },
    ],
    related: ['transfer-files-to-server-without-scp', 'curl-file-sharing-from-terminal', 'share-files-to-powershell'],
  },
  {
    slug: 'share-code-in-a-computer-lab',
    title: 'Share code in a computer lab or shared machine',
    description:
      'Share code between students or staff on school and lab computers. Keep to the rules, pick a safe folder and clean up after yourself.',
    group: 'Terminal',
    answer:
      'On a lab computer, create the drop, pull it into a folder you own, and delete the drop when you are done. Ask the teacher or IT team before you change any system setting, and never leave passwords or tokens in a shared folder.',
    sections: [
      {
        heading: 'Before you start',
        body: [
          {
            p: 'Shared machines have rules that a personal computer does not. Your school may block some websites, restrict PowerShell or prevent scripts from running. Follow those rules even when a command would work. If something is blocked, ask rather than trying to get around it.',
          },
          {
            p: 'Remember that the next person can see the screen, the history and the folders you leave behind. Log out of accounts when you finish, and clear the terminal history if the machine is shared.',
          },
        ],
      },
      {
        heading: 'A tidy workflow',
        body: [
          {
            ol: [
              'Make a folder for the session, for example a new folder in your own user area, and cd into it.',
              'Create the drop on your own device, if you can. Then run the pull on the lab machine so the drop does not need to be copied by hand.',
              'Check the files, do your work, and save your changes somewhere that belongs to you.',
              'Delete the drop when you no longer need it. On Termlink, a guest drop has a Delete now button in the result.',
            ],
          },
          { code: 'Remove-Item -Recurse .\\session-files', label: 'Remove a folder you created (PowerShell)' },
        ],
      },
      {
        heading: 'What not to share',
        body: [
          {
            ul: [
              'Passwords, API keys, tokens and private keys. Anyone who gets the code can read the drop.',
              'Other students work, or files that belong to someone else, without permission.',
              'Anything that breaks the acceptable use rules of the school, even when the content is small.',
            ],
          },
        ],
      },
      {
        heading: 'When a command is blocked',
        body: [
          {
            p: 'If PowerShell reports that scripts are disabled, you cannot change the policy on a managed machine without permission. Ask the teacher or IT team. Changing a machine policy yourself can cause trouble for everyone who uses it.',
          },
        ],
      },
      {"heading": "Clean up after a session", "body": [{"p": "Before you leave, delete the folder you created, empty the recycle bin if it was used for the session, and sign out of any account you opened. If you used a drop, press Delete now in the result, or let it expire."}, {"code": "Remove-Item -Recurse -Force .\\session-files", "label": "Remove the session folder (PowerShell)"}, {"p": "Do not delete files that belong to someone else, and do not use -Force on a folder you did not create. Check the path before you press Enter."}]},
    ],
    withTermlink: [
      {
        p: 'Termlink does not require an account to create or pull a drop, so a student can share a small project without signing up anywhere. Drops are deleted after 24 hours, and the Delete now button removes one at once. The pull never runs the code in the drop, and it writes only into the folder you run it in.',
      },
    ],
    faqs: [
      {
        q: 'Can I use a drop to hand in homework?',
        a: 'Check your school rules first. A drop is deleted after 24 hours, so it is not a place to keep work for marking. Submit through the school system that the course uses.',
      },
      {
        q: 'What if the lab machine blocks the request?',
        a: 'Then the lab network does not allow it. Ask the teacher or IT team. Do not try to bypass the restriction.',
      },
      {
        q: 'Who can read my drop?',
        a: 'Anyone who has the code. Share the code with the people who should see it, and delete the drop when they have it.',
      },
    ],
    related: ['share-files-to-powershell', 'fix-running-scripts-is-disabled-on-this-system', 'is-curl-pipe-sh-safe'],
  },
  {
    slug: 'is-curl-pipe-sh-safe',
    title: 'Is curl piped to sh safe?',
    description:
      'Piping curl into sh runs whatever the server sends right now. Learn what the risk is and how to review a script before you run it.',
    group: 'Terminal',
    answer:
      'Piping curl into sh is only as safe as the source. The command runs the server response immediately, so you cannot read it first. It is reasonable for a source you trust and have checked. Save the script and read it when you do not know the source well.',
    sections: [
      {
        heading: 'What the pipe does',
        body: [
          {
            p: 'curl sends its output to sh, which reads the text as a shell script and runs each line. Nothing is written to disk for you to inspect, and the server decides what the text says at that moment. If the server returns something different tomorrow, the pipe runs that instead.',
          },
          {
            p: 'HTTPS protects the file while it travels between the server and you. It proves that you reached the right server. It does not prove that the script is safe, because a legitimate server can still publish a bad script.',
          },
        ],
      },
      {
        heading: 'A safer order of steps',
        body: [
          {
            ol: [
              'Save the output to a file with -o.',
              'Read the file in full. Look for downloads, deletions, changes to system settings and anything that sends data elsewhere.',
              'Run the saved file once you are satisfied.',
            ],
          },
          { code: 'curl -fsSL https://example.com/install.sh -o install.sh', label: 'Save first' },
          { code: 'less install.sh', label: 'Read it' },
          { code: 'sh install.sh', label: 'Run it once you have read it' },
        ],
      },
      {
        heading: 'When a pipe is reasonable',
        body: [
          {
            p: 'A pipe is reasonable when you already know the source, you trust its operator, and the script is short. Even then, you can read it in a browser first, or check a hash the publisher gives you. For an unknown source, use a throwaway machine or a container, and never run it as an administrator.',
          },
        ],
      },
      {
        heading: 'Signs of a risky script',
        body: [
          {
            ul: [
              'Code that is hard to read, base64 blobs or long lines of obfuscated text.',
              'Commands that download and run a second script without showing it to you.',
              'Requests for sudo or administrator rights that the task does not need.',
              'Edits to shell profiles, cron jobs or system services that you did not ask for.',
            ],
          },
        ],
      },
      {"heading": "Use a checksum from the publisher", "body": [{"p": "Some publishers print a SHA-256 checksum next to the install command. If you have one, save the script, compute its hash and compare it with the published value before you run it. A mismatch means the file is not the one the publisher released."}, {"code": "curl -fsSL https://example.com/install.sh -o install.sh\nsha256sum install.sh", "label": "Save and hash"}, {"p": "A checksum only proves the file matches what the publisher published. It says nothing about whether the publisher is trustworthy, so read the script anyway."}]},
    ],
    withTermlink: [
      {
        p: 'The Termlink shell pull is a script at a short address, and it writes files into the current folder. You can review it first by saving it:',
      },
      {
        code: 'curl -fsSL {origin}/<code>/sh -o pull.sh\nless pull.sh',
        label: 'Save and read the shell pull',
      },
      {
        p: 'The Markdown address, /md, is an alternative when you only want to read the files. It does not run anything.',
      },
    ],
    faqs: [
      {
        q: 'Does the Termlink shell pull run my code?',
        a: 'No. It writes the files of the drop into the current folder. It does not execute the files it writes.',
      },
      {
        q: 'Is curl | sh always dangerous?',
        a: 'No, but it is always unreviewed. The risk depends on whether you trust the source and what the script does.',
      },
      {
        q: 'What should I do if I already ran something I do not trust?',
        a: 'Disconnect from the network if the script may still be active, remove the files it wrote, check for new scheduled tasks or startup entries, and change any password it could have seen.',
      },
    ],
    related: ['curl-file-sharing-from-terminal', 'download-file-with-powershell-irm', 'transfer-files-to-server-without-scp'],
  },
];
