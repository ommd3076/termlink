import type { Guide } from './model';

export const ERRORS_WAVE1: Guide[] = [
  {
    slug: 'fix-could-not-create-ssl-tls-secure-channel',
    title: 'Fix: Could not create SSL/TLS secure channel',
    description:
      'Fix the PowerShell error "Could not create SSL/TLS secure channel" by enabling TLS 1.2 for the session, then check the fix with one request.',
    group: 'Fix errors',
    answer:
      'The error "Could not create SSL/TLS secure channel" usually means Windows PowerShell 5.1 tried an older TLS version that the server no longer accepts. Enable TLS 1.2 for the current session with one line, then run the command again. If the error continues, check the system clock, a proxy or antivirus that inspects HTTPS, and the .NET version on the machine.',
    sections: [
      {
        heading: 'What the error means',
        body: [
          {
            p: 'TLS is the protocol that encrypts a web connection. When PowerShell and the server cannot agree on a version, the request fails before any data moves, and PowerShell reports that it could not create a secure channel. The message is about the handshake, not about the file or the URL you asked for.',
          },
          {
            p: 'Windows PowerShell 5.1 is the version built into Windows, and by default it may offer older protocol versions. Many hosts now accept only TLS 1.2 or newer, so the request is refused. PowerShell 7 and later use newer defaults, which is why the same command can work there and fail in the older shell.',
          },
        ],
      },
      {
        heading: 'Enable TLS 1.2 for this session',
        body: [
          {
            p: 'Run the line below in the same PowerShell window before the command that fails. The setting lasts only for that session, so it does not change the system for other programs. Close the window and the default returns.',
          },
          {
            code: '[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12',
            label: 'PowerShell 5.1',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'Then run the pull command in the same window',
          },
          {
            p: 'If the pull now works, you are done. Keep the line in your profile only if you use the older shell every day and understand the change.',
          },
        ],
      },
      {
        heading: 'Check the other common causes',
        body: [
          {
            p: 'If TLS 1.2 is already enabled and the error still appears, look at the rest of the connection. Each of these causes produces the same message, so work through them in order.',
          },
          {
            table: {
              head: ['Cause', 'How to check', 'What to do'],
              rows: [
                ['Wrong system clock', 'Compare the time with a trusted clock', 'Turn on automatic time sync'],
                ['Proxy or inspection', 'Ask whether the network rewrites HTTPS', 'Use a network without inspection, or ask IT'],
                ['Old .NET Framework', 'Check the installed version in the registry or settings', 'Install a supported .NET Framework update'],
                ['Antivirus HTTPS scanning', 'Turn the feature off briefly to test', 'Add an exception or keep the scanner on and use another network'],
              ],
            },
          },
          {
            p: 'Do not turn off certificate checks to make the error go away. That removes the protection TLS provides and leaves the connection open to tampering.',
          },
        ],
      },
      {
        heading: 'Test the connection with a simple request',
        body: [
          {
            p: 'Once the setting is applied, a small request tells you whether the connection works. Use a request that returns a short response, so you are not waiting for a large download to find out.',
          },
          {
            code: '[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing {origin}/api/status | Select-Object StatusCode',
            label: 'One line that sets TLS 1.2 and checks the status code',
          },
          {
            p: 'A status code of 200 means the server answered. If you see a different error from the server, the TLS problem is solved and the next step depends on that response.',
          },
        ],
      },
      {
        heading: 'Use a newer shell when you can',
        body: [
          {
            p: 'PowerShell 7 is a separate install from Windows PowerShell, and it uses modern TLS defaults. If you run many network commands, installing it avoids this class of error. Both shells can exist side by side, so you do not have to remove the older one.',
          },
          {
            ul: [
              'Check your version with $PSVersionTable.PSVersion.',
              'Install PowerShell 7 from the official release page if you want a newer shell.',
              'Keep the TLS line for the older shell when you cannot change it.',
            ],
          },
        ],
      },
      {
        heading: 'Check whether a proxy is in the path',
        body: [
          {
            p: 'Corporate networks and some home routers put a proxy between your machine and the internet. The proxy may use its own certificate, which Windows does not trust by default, and PowerShell reports the same secure-channel error. Find out whether a proxy is set, and ask your IT team for the root certificate if one is required. Do not work around it by turning off validation.',
          },
          {
            code: '[System.Net.WebRequest]::GetSystemWebProxy().GetProxy({origin})',
            label: 'Show the proxy PowerShell will use for this address',
          },
          {
            p: 'If the proxy output points to an address you do not recognize, stop and ask before you continue. A proxy you did not set up can read your traffic, so the fix is to change the network, not to bypass the check.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The PowerShell pull command uses HTTPS, so this error can appear when you run it on an older Windows setup. Apply the TLS 1.2 line first, then run the pull for the 7-digit code.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell pull command',
      },
    ],
    faqs: [
      {
        q: 'Is it safe to set TLS 1.2 in PowerShell?',
        a: 'Yes. TLS 1.2 is a widely used, secure protocol version. The setting affects only the PowerShell session where you run it, and it makes PowerShell use a version most servers expect.',
      },
      {
        q: 'Why does the same command work in PowerShell 7?',
        a: 'PowerShell 7 uses newer defaults for network security, so it negotiates a modern version without the extra line. The command itself did not change, only the shell.',
      },
      {
        q: 'Should I disable certificate validation?',
        a: 'No. Disabling validation removes the check that confirms you are talking to the real server. Fix the underlying cause instead, such as the clock, the proxy or the .NET version.',
      },
    ],
    related: ['fix-irm-is-not-recognized', 'fix-running-scripts-is-disabled-on-this-system', 'invoke-webrequest-vs-invoke-restmethod'],
    published: '2026-12-18',
    keywords: ['could not create ssl/tls secure channel', 'powershell tls 1.2', 'invoke-webrequest ssl error'],
  },
  {
    slug: 'fix-curl-command-not-found',
    title: 'Fix: curl command not found in terminal',
    description:
      'Fix "curl: command not found" on Linux and the PowerShell curl alias. Install curl or call curl.exe, then run a pull command again.',
    group: 'Fix errors',
    answer:
      'The message "curl: command not found" means the shell cannot find a curl program. On Linux, install curl with your package manager. On Windows PowerShell, curl is an alias for a different command, so call curl.exe to run the real tool. macOS includes curl by default, so the error there usually means the PATH is broken.',
    sections: [
      {
        heading: 'Find out which curl you are running',
        body: [
          {
            p: 'The same word can mean different programs in different shells. Before you install anything, ask the shell where curl comes from. The answer tells you whether the tool is missing or whether another command is taking its name.',
          },
          {
            code: 'command -v curl',
            label: 'macOS and Linux',
          },
          {
            code: 'Get-Command curl | Format-List Name, CommandType, Source',
            label: 'PowerShell',
          },
          {
            p: 'On Windows PowerShell, the output usually shows an alias for Invoke-WebRequest. That is not curl, and it does not accept the same options. The real curl program is named curl.exe.',
          },
        ],
      },
      {
        heading: 'Fix it on Windows',
        body: [
          {
            p: 'Recent versions of Windows include curl.exe in the system folder. Call it with the .exe extension so PowerShell does not use the alias. The command below shows the version, which confirms the real program runs.',
          },
          {
            code: 'curl.exe --version',
            label: 'PowerShell, calls the real curl',
          },
          {
            code: 'curl.exe -sL {origin}/<code>/md -o notes.md',
            label: 'Example request with the real curl',
          },
          {
            p: 'If curl.exe is also missing, the Windows feature is turned off or the system is very old. Install curl from its official site, or use Invoke-RestMethod or Invoke-WebRequest instead of curl.',
          },
        ],
      },
      {
        heading: 'Fix it on Linux',
        body: [
          {
            p: 'Minimal container images and some server builds leave curl out. Install it with the package manager for your distribution. The commands below cover the most common families, and each one needs administrator rights.',
          },
          {
            table: {
              head: ['Distribution', 'Install command', 'Note'],
              rows: [
                ['Debian or Ubuntu', 'sudo apt update && sudo apt install curl', 'Update the package list first'],
                ['Fedora or RHEL family', 'sudo dnf install curl', 'Uses dnf on current releases'],
                ['Arch Linux', 'sudo pacman -S curl', 'Refresh the package database if needed'],
                ['Alpine', 'apk add curl', 'Run as root or with sudo'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Fix it on macOS',
        body: [
          {
            p: 'macOS includes curl in the base system, so the error usually points to a shell that cannot see the system folders, or a PATH value that was changed. Open a new terminal window first. If the error remains, check the PATH and confirm the system copy exists.',
          },
          {
            code: 'echo $PATH && ls -l /usr/bin/curl',
            label: 'Check the PATH and the system curl',
          },
          {
            p: 'If you installed curl with a package manager and it is not found, add that package folder to the PATH in your shell profile, then open a new window.',
          },
        ],
      },
      {
        heading: 'When curl is blocked',
        body: [
          {
            p: 'In a locked-down work or school machine, curl may be removed on purpose. Do not try to bypass the restriction. Ask the IT team which tool they allow, or use a browser for the download and the pull on a machine where the tools are permitted.',
          },
        ],
      },
      {
        heading: 'Add a missing tool in a container image',
        body: [
          {
            p: 'Container images often leave out curl to keep them small. If your Dockerfile runs a command that needs curl, install it in the image build rather than in a running container. Installing inside a running container works for a test, but the change disappears when the container is removed.',
          },
          {
            code: 'RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*',
            label: 'Dockerfile line for a Debian-based image',
          },
          {
            p: 'For Alpine-based images, use apk add curl in the same kind of RUN line. Keep the install in the build, so every container from the image has the tool.',
          },
        ],
      },
      {
        heading: 'Check for a proxy that blocks the tool',
        body: [
          {
            p: 'On a managed machine, curl may be present but blocked from reaching the internet by a proxy or firewall policy. The error then looks like a timeout or a connection refusal, not a missing command. Check the proxy variables your shell uses, and read the network policy before you change anything. A proxy setting you did not configure should be questioned with your administrator, not removed on your own.',
          },
          {
            code: 'env | grep -i proxy',
            label: 'Show proxy variables in the current shell (macOS and Linux)',
          },
          {
            p: 'If you are on a personal machine, the same check helps when a corporate VPN or a local proxy app is running in the background.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink pull commands use curl on macOS and Linux and PowerShell on Windows. On Windows, the pull command does not need curl. If you use the macOS or Linux command and see this error, install or repair curl first.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'macOS and Linux pull command',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell pull command, no curl needed',
      },
    ],
    faqs: [
      {
        q: 'Why does curl work in one window and not another?',
        a: 'The PATH can differ between shells and between sessions. Open a fresh terminal and check which curl it finds with the command shown above.',
      },
      {
        q: 'Is curl the same as wget?',
        a: 'No. They overlap but they are different tools. curl is built to transfer data many ways, and wget is focused on downloading files. Read the curl vs wget guide for the details.',
      },
      {
        q: 'Do I need administrator rights to install curl?',
        a: 'On a personal Linux machine you usually need sudo for a system install. On Windows, curl.exe is in the system folder and needs no install. Check with your administrator on managed machines.',
      },
    ],
    related: ['curl-vs-wget', 'curl-file-sharing-from-terminal', 'fix-irm-is-not-recognized'],
    published: '2026-12-18',
    keywords: ['curl command not found', 'curl not recognized', 'curl.exe powershell'],
  },
  {
    slug: 'fix-permission-denied-when-running-sh-script',
    title: 'Fix: permission denied when running a .sh script',
    description:
      'Fix "Permission denied" when you run a .sh script on macOS or Linux. Check the execute bit, set it with chmod, and handle line endings.',
    group: 'Fix errors',
    answer:
      'A "Permission denied" error when you run a .sh file means the file does not have the execute permission, so the shell will not start it. Make it executable with chmod +x, then run it with ./script.sh. If it still fails with a message about bad interpreter, the file has Windows line endings, which you can fix with a simple command.',
    sections: [
      {
        heading: 'Why the error happens',
        body: [
          {
            p: 'On macOS and Linux, a file has permission bits that say who may read, write and run it. A shell script needs the execute bit before the system will start it directly. A file copied from another machine, downloaded from a browser or pulled from a drop may arrive without that bit, which produces the error.',
          },
          {
            p: 'The error does not mean the script is dangerous. It only means the file was not marked as runnable. Read the script before you change its mode, so you know what it will do once it runs.',
          },
        ],
      },
      {
        heading: 'Check the permissions',
        body: [
          {
            p: 'List the file with its permission bits. A line that starts with a dash in the execute position, such as -rw-r--r--, means the file is not executable. A line with an x, such as -rwxr-xr-x, means it is.',
          },
          {
            code: 'ls -l script.sh',
            label: 'Show the permission bits',
          },
        ],
      },
      {
        heading: 'Make the script executable',
        body: [
          {
            p: 'Add the execute permission for your user with chmod, then run the script from its folder. Using ./ tells the shell to run the file in the current folder rather than search the PATH for a command with the same name.',
          },
          {
            code: 'chmod +x script.sh\n./script.sh',
            label: 'Make it executable, then run it',
          },
          {
            p: 'You can also run the script without changing its mode by passing it to the shell directly. This runs the file once and leaves its permissions alone.',
          },
          {
            code: 'bash script.sh',
            label: 'Run without changing the mode',
          },
        ],
      },
      {
        heading: 'Fix Windows line endings',
        body: [
          {
            p: 'If the script runs but prints an error about bad interpreter with a caret-M, the file has Windows line endings. The shell reads the carriage return as part of the command name, so it cannot find /bin/bash. Convert the line endings to Unix form, then run it again.',
          },
          {
            code: 'sed -i "s/\\r$//" script.sh',
            label: 'Remove carriage returns in place (GNU sed, Linux)',
          },
          {
            code: 'sed -i "" "s/\\r$//" script.sh',
            label: 'Remove carriage returns in place (macOS sed)',
          },
          {
            p: 'The dos2unix tool does the same job if it is installed. Check the file afterwards, because a change to the wrong file can break other programs.',
          },
        ],
      },
      {
        heading: 'Check the file system and the source',
        body: [
          {
            p: 'Some locations block execution. A folder mounted with the noexec option will refuse to run any file, even with the execute bit set. If the error appears in a shared or removable folder, move the script to your home folder and try again. Make sure the source is one you trust before you make the file runnable.',
          },
          {
            ul: [
              'Confirm the file came from a source you trust.',
              'Read the script before you run it.',
              'Move it to your home folder if the mount blocks execution.',
            ],
          },
        ],
      },
      {
        heading: 'Make scripts executable in a Git repository',
        body: [
          {
            p: 'Git can record the execute bit for a file, so a script that is executable in your repository stays executable when other people clone it. Set the bit once, then commit it. On Windows, Git may not track the bit the same way, so check it after a clone. This prevents the same permission error on every machine that uses the project.',
          },
          {
            code: 'git update-index --chmod=+x scripts/deploy.sh && git commit -m "Make deploy script executable"',
            label: 'Record the execute bit in Git and commit',
          },
          {
            p: 'Check the result with git ls-files --stage, where a mode of 100755 means the file is executable in the repository.',
          },
        ],
      },
      {
        heading: 'Know what a permission change does and does not do',
        body: [
          {
            p: 'Setting the execute bit lets the system start the file, and it changes nothing else. The file still runs with your user rights, so it can still read and change anything you can. The permission is a switch that says you intend to run the file, not a check on what it does. For that reason, read the script before setting the bit, and keep the permission off for files you have not reviewed.',
          },
          {
            code: 'chmod 644 script.sh',
            label: 'Remove the execute bit again (owner read and write, others read)',
          },
          {
            p: 'Removing the bit is a quick way to stop an accidental run, and it is safe to do whenever you are unsure about a file.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink pull for macOS and Linux runs with sh and does not need a .sh file to be executable. If you save a pulled script for later use, check its permissions before you run it directly.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'Pull without saving a script file',
      },
    ],
    faqs: [
      {
        q: 'Is chmod +x safe?',
        a: 'It only adds the execute permission. Read the script first, because executing it is what matters. chmod does not change what the script does.',
      },
      {
        q: 'What does ./ mean before the script name?',
        a: 'It means run the file in the current folder. Without it, the shell searches the PATH for a command of that name and does not find your script.',
      },
      {
        q: 'Why does it work on my Mac but not on a shared drive?',
        a: 'The drive may be mounted with noexec, or it may not keep Unix permissions. Copy the script to your home folder and run it there.',
      },
    ],
    related: ['download-file-from-url-in-linux-terminal', 'is-curl-pipe-sh-safe', 'base64-encode-decode-files-in-terminal'],
    published: '2026-12-18',
    keywords: ['permission denied sh script', 'chmod +x script', 'bad interpreter bash^M'],
  },
];
