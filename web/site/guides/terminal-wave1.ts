import type { Guide } from './model';

export const TERMINAL_WAVE1: Guide[] = [
  {
    slug: 'invoke-webrequest-vs-invoke-restmethod',
    title: 'Invoke-WebRequest vs Invoke-RestMethod explained',
    description:
      'Invoke-WebRequest or Invoke-RestMethod in PowerShell? Learn how each one returns the response, when to use each, and how to parse JSON safely.',
    group: 'Terminal',
    answer:
      'Invoke-RestMethod sends an HTTP request and returns the parsed body, so JSON becomes PowerShell objects you can read with dot notation. Invoke-WebRequest returns the full response, including the status code, headers and the raw content as text. Use RestMethod when you want data from an API, and WebRequest when you need the status, headers or the raw page.',
    sections: [
      {
        heading: 'What each command returns',
        body: [
          {
            p: 'Both commands send a web request from PowerShell. The difference is what comes back. Invoke-RestMethod is designed for APIs: it reads the response and, when the content type is JSON or XML, converts it into objects. Invoke-WebRequest is designed for pages and files: it returns a response object with properties for the status code, the headers and the content as a string.',
          },
          {
            table: {
              head: ['Question', 'Invoke-RestMethod', 'Invoke-WebRequest'],
              rows: [
                ['Returns', 'The parsed body only', 'The full response object'],
                ['JSON response', 'Converted to objects', 'Raw text in Content'],
                ['Status code', 'Not returned directly', 'StatusCode property'],
                ['Headers', 'Not returned directly', 'Headers property'],
                ['Typical use', 'Calling an API', 'Reading a page or a file'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Examples with a JSON endpoint',
        body: [
          {
            p: 'The status endpoint on Termlink returns a small JSON object. With Invoke-RestMethod you read the fields directly. With Invoke-WebRequest you parse the text yourself, which is more work for the same result.',
          },
          {
            code: 'Invoke-RestMethod {origin}/api/status',
            label: 'Parsed object, read fields by name',
          },
          {
            code: 'Invoke-WebRequest -UseBasicParsing {origin}/api/status | Select-Object StatusCode, Content',
            label: 'Full response with status and raw content',
          },
          {
            p: 'Use -UseBasicParsing with Invoke-WebRequest in Windows PowerShell 5.1. It avoids a dependency on the Internet Explorer engine on machines where that engine is absent or disabled.',
          },
        ],
      },
      {
        heading: 'Pick the right one for the job',
        body: [
          {
            ul: [
              'Use Invoke-RestMethod when the response is JSON or XML and you need the data.',
              'Use Invoke-WebRequest when you need the status code, the headers or the raw bytes.',
              'Use Invoke-WebRequest with -OutFile to save a file to disk.',
              'Use either one with -Headers when the API needs a token or a content type.',
            ],
          },
        ],
      },
      {
        heading: 'Handle errors and status codes',
        body: [
          {
            p: 'Invoke-RestMethod throws an error for a non-success status code, so a try block gives you a clear place to handle it. Invoke-WebRequest also throws for error statuses in most cases. Read the exception message, because it usually includes the code the server returned.',
          },
          {
            code: 'try { Invoke-RestMethod {origin}/api/status } catch { $_.Exception.Message }',
            label: 'Catch a failed request and show the message',
          },
        ],
      },
      {
        heading: 'A common mistake with the alias',
        body: [
          {
            p: 'In Windows PowerShell, curl is an alias for Invoke-WebRequest, so options written for the real curl do not work. Use curl.exe for the real program. Keep the difference in mind when you copy commands from the web.',
          },
        ],
      },
      {
        heading: 'Read headers and status codes in a script',
        body: [
          {
            p: 'Scripts often need more than the body. A status code tells you whether the request succeeded, and a header can carry the content type, a rate limit or a pagination link. Invoke-WebRequest gives you all of these on the response object, so a script can branch on the code and log the headers when something goes wrong. Invoke-RestMethod hides them, which is convenient for data but awkward when you are debugging a failing request.',
          },
          {
            code: '$response = Invoke-WebRequest -UseBasicParsing {origin}/api/status\n$response.StatusCode\n$response.Headers["Content-Type"]',
            label: 'Read the status code and one header',
          },
          {
            p: 'When you write a script that calls an API many times, check the status before you trust the body. A short function that wraps the call and throws on a bad status keeps the rest of the script simple. Use the same pattern for both commands, so every request in the script fails the same way.',
          },
        ],
      },
        
      {
        heading: 'Choose between them inside a larger script',
        body: [
          {
            p: 'In a script that makes several calls, mixing the two commands makes the code harder to follow. Pick one style for the script and stick to it. Invoke-RestMethod suits a script that only needs data from JSON endpoints, because the result is ready to use. Invoke-WebRequest suits a script that downloads files, checks status codes or reads HTML, because it exposes the raw response that those tasks need.',
          },
          {
            p: 'Name the variables so the reader knows what they hold. A variable called data suggests parsed objects, and a variable called response suggests the full object with a status code. Small naming choices like these make a script easier to review months later, when the original author has forgotten the details.',
          },
          {
            ul: [
              'Use Invoke-RestMethod for JSON data that you read as objects.',
              'Use Invoke-WebRequest for status codes, headers, HTML and downloads.',
              'Wrap either call in a function so errors are handled in one place.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink API returns JSON, so Invoke-RestMethod reads it directly. The pull command for a drop uses a script, not an API call, so the two commands are useful for checking the status and the drop data yourself.',
      },
      {
        code: 'Invoke-RestMethod {origin}/api/status',
        label: 'Check whether uploads are open',
      },
    ],
    faqs: [
      {
        q: 'Which one is faster?',
        a: 'For the same request the difference is small. Choose by the output you need, not by speed.',
      },
      {
        q: 'Why does Invoke-WebRequest print a progress bar?',
        a: 'It shows progress for large downloads. Set $ProgressPreference to SilentlyContinue to hide it, or use -OutFile and read the result afterwards.',
      },
      {
        q: 'Do these commands work in PowerShell 7?',
        a: 'Yes. Both are available in PowerShell 7 as well. The -UseBasicParsing switch is accepted there too, though it is no longer needed for the engine check.',
      },
    ],
    related: ['what-does-iex-do-in-powershell', 'fix-could-not-create-ssl-tls-secure-channel', 'curl-vs-wget'],
    published: '2026-12-18',
    keywords: ['invoke-webrequest vs invoke-restmethod', 'powershell web request', 'invoke-restmethod json'],
  },
  {
    slug: 'what-does-iex-do-in-powershell',
    title: 'What does iex do in PowerShell?',
    description:
      'What does iex do in PowerShell? Learn how Invoke-Expression runs text as code, why irm piped to iex is risky, and how to inspect first.',
    group: 'Terminal',
    answer:
      'iex is the short name for Invoke-Expression, a PowerShell command that takes a string and runs it as PowerShell code. When you pipe the text from irm into iex, the downloaded text is executed on your machine. That is why the pattern is convenient and also why you should trust the source or read the script before you run it.',
    sections: [
      {
        heading: 'What Invoke-Expression does',
        body: [
          {
            p: 'Invoke-Expression evaluates a string as if you had typed it at the prompt. Any command, variable or function in the text runs with your user rights. It is a powerful tool, which is why PowerShell documentation recommends against using it on text you have not checked.',
          },
          {
            code: 'iex "Get-Date"',
            label: 'Runs the text Get-Date and prints the date',
          },
        ],
      },
      {
        heading: 'Why irm and iex are used together',
        body: [
          {
            p: 'Invoke-RestMethod (irm) downloads text from a URL and writes it to the pipeline. Piping that text into iex runs it in one line. It saves a step, so a pull script can be shared as a single command. The same pattern is common across many tools, and it is only as safe as the script you download.',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'Download the pull script and run it',
          },
          {
            p: 'The script at the URL is the thing that runs. Read it first if you want to know what it does, because after iex starts, you cannot review the commands before they run.',
          },
        ],
      },
      {
        heading: 'Read the script before you run it',
        body: [
          {
            p: 'Download the script to a variable or a file, read it, then run it. This two-step version costs one extra line and lets you check every command.',
          },
          {
            code: '$script = irm {origin}/<code>\n$script',
            label: 'Show the script text before running it',
          },
          {
            code: 'irm {origin}/<code> -OutFile pull.ps1\nGet-Content pull.ps1',
            label: 'Save it to a file and read it',
          },
          {
            p: 'Only when you are satisfied with the content should you run it, for example with . .\\pull.ps1 or by piping the variable into iex.',
          },
        ],
      },
      {
        heading: 'Warning signs in downloaded code',
        body: [
          {
            p: 'Some downloads are not what they claim. Look for commands that change system settings, download a second payload, read credential files or disable security features. A short script that does one clear thing is easier to trust than a long script with many unexplained steps.',
          },
          {
            ul: [
              'Commands that modify the registry or system settings without saying why.',
              'Commands that download and run a second file.',
              'Commands that read browser data, keys or credentials.',
              'Long encoded strings that are passed to a command for decoding.',
            ],
          },
        ],
      },
      {
        heading: 'Use the safer alternatives when you can',
        body: [
          {
            p: 'When you only need the files, you do not have to run a script at all. Download the content to a folder, check it, then use it. This is the safer choice for any shared code you did not write.',
          },
          {
            code: 'irm {origin}/<code>/md -OutFile notes.md',
            label: 'Save the Markdown to a file without running anything',
          },
        ],
      },
      {
        heading: 'Why execution policy does not save you',
        body: [
          {
            p: 'Many people assume the execution policy protects them when they run downloaded code, but that setting controls scripts loaded from files, not every way text can be run. Piping text into iex bypasses the file-based checks because nothing is written as a script file first. The policy is a useful guard rail for daily work, and it is not a substitute for reading the code you choose to run.',
          },
          {
            p: 'Similarly, a "Mark of the Web" flag on a downloaded file affects how Windows treats that file when you open it, but it does not stop a command that reads text from a URL. Treat any remote text you pass to iex as code you have chosen to run, whatever the policy says.',
          },
        ],
      },
      {
        heading: 'Understand the difference between text and a script file',
        body: [
          {
            p: 'When you save a script to a file and run it, PowerShell reads the file and can apply policy checks to it. When you pipe text into iex, the text never becomes a file, so the reader sees only a string that is evaluated on the spot. That is the core reason to be careful: there is no file to inspect after the fact, and the content may change between two requests to the same address.',
          },
          {
            p: 'The safest habit is to save the text, read it, and only then run it from the file. The extra step takes seconds and gives you a record of exactly what ran, which is useful if you need to explain a problem later.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink PowerShell pull runs a short script that writes the files into the current folder. It never runs the code inside the drop and never overwrites root files. To look first, save the script and read it before running it.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'The one-line pull, after you have read the script',
      },
    ],
    faqs: [
      {
        q: 'Is iex the same as running a .ps1 file?',
        a: 'Not quite. Running a file runs its contents as a script, with execution policy rules. iex runs a string directly. Both run code, so the same caution applies.',
      },
      {
        q: 'Why does PowerShell say iex is not recognized?',
        a: 'It is a built-in alias, so it should always exist. If it fails, the shell may be restricted or running in an unusual mode. Use Invoke-Expression by its full name to test.',
      },
      {
        q: 'Can I stop iex from running something dangerous?',
        a: 'Not after the fact. Check the text first, using a saved copy, or use a tool that scans the script. The strongest control is to read the code before it runs.',
      },
    ],
    related: ['invoke-webrequest-vs-invoke-restmethod', 'is-curl-pipe-sh-safe', 'fix-running-scripts-is-disabled-on-this-system'],
    published: '2026-12-18',
    keywords: ['what does iex do', 'invoke-expression powershell', 'irm pipe iex safe'],
  },
  {
    slug: 'curl-vs-wget',
    title: 'curl vs wget: which to use in a terminal',
    description:
      'curl or wget for downloads in a terminal? Compare what each tool is built for, the common flags, and which one is installed on your system.',
    group: 'Terminal',
    answer:
      'curl and wget both download files from the command line, but they are built for different jobs. curl transfers data over many protocols and is good for APIs, uploads and scripts that need precise control. wget is focused on downloading files and can resume and fetch a site recursively. Choose curl for requests and wget for straightforward file downloads.',
    sections: [
      {
        heading: 'What each tool is built for',
        body: [
          {
            p: 'curl is a tool for transferring data, and it supports a long list of protocols. It prints a response to standard output by default, so you can pipe it into other commands. It is common in scripts and in API testing because it is precise about headers, methods and request bodies.',
          },
          {
            p: 'wget is a downloader. It saves files by default, follows links and can resume an interrupted download. It is common for mirroring a directory or fetching a set of files in one command.',
          },
          {
            table: {
              head: ['Need', 'curl', 'wget'],
              rows: [
                ['Print a response', 'Default behavior', 'Use -O - to print'],
                ['Save with remote name', '-O', 'Default behavior'],
                ['Follow redirects', '-L', 'On by default'],
                ['Resume a download', '-C -', '-c'],
                ['Custom headers and methods', 'Strong support', 'Limited compared with curl'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Common commands side by side',
        body: [
          {
            p: 'These commands show the same download in each tool. Check the manual page on your system, because option names can differ between versions.',
          },
          {
            code: 'curl -L -o notes.txt https://example.com/notes.txt',
            label: 'curl: follow redirects and save as notes.txt',
          },
          {
            code: 'wget -O notes.txt https://example.com/notes.txt',
            label: 'wget: save as notes.txt',
          },
        ],
      },
      {
        heading: 'Which one is installed',
        body: [
          {
            p: 'curl is included on macOS and on Windows 10 and later as curl.exe. Many Linux distributions include it too. wget is common on Linux but is not installed by default on macOS, so install it with a package manager if you want it there.',
          },
          {
            ul: [
              'macOS: curl is built in. Install wget with Homebrew if you need it.',
              'Windows: use curl.exe. The curl alias in PowerShell is different.',
              'Linux: check with command -v curl and command -v wget.',
            ],
          },
        ],
      },
      {
        heading: 'Pick by the job',
        body: [
          {
            ul: [
              'Calling an API or sending a request body: curl.',
              'Downloading a file to keep: either tool.',
              'Resuming a large download: wget or curl with -C.',
              'Mirroring a folder of files from a web server: wget.',
            ],
          },
          {
            p: 'When a script runs on many machines, pick the tool that is already installed everywhere it runs, and test the command on one machine first.',
          },
        ],
      },
      {
        heading: 'Common mistakes with each tool',
        body: [
          {
            p: 'Most download problems come from a few habits. With curl, forgetting -L means you save an HTML redirect page instead of the file, and forgetting -o or -O means the content prints to the terminal. With wget, forgetting -O and using a URL with a query string can produce a file name full of characters you did not expect. Check the first lines of the output when a download looks wrong.',
          },
          {
            code: 'file notes.txt',
            label: 'Check what kind of file you actually received (macOS and Linux)',
          },
          {
            p: 'A quick check with file or head prints the type, so you can tell a real download from an error page in one step.',
          },
        ],
      },
      {
        heading: 'Use them together in one script',
        body: [
          {
            p: 'Some tasks benefit from both tools. curl is good at checking that a URL responds and reading the status code, while wget is good at fetching a whole set of files. A script can check with curl first, then hand the download to wget or to a second curl call. Keep the commands in a short, commented script so anyone who inherits it knows why each tool is used.',
          },
          {
            code: 'curl -sI -o /dev/null -w "%{http_code}\\n" https://example.com/file.txt',
            label: 'Print only the HTTP status code (macOS and Linux)',
          },
          {
            p: 'A status code of 200 means the server answered with success. Anything else, such as 404 or 403, means the download would fail or return an error page, so stop the script and report the code instead of saving the wrong file.',
          },
        ],
      },
      {
        heading: 'Decide by the output you need',
        body: [
          {
            p: 'Before you pick a tool, decide what the command must produce. If the output is a file that you keep, both tools are fine. If the output is a response that a script reads, curl is usually the better fit, because it writes to standard output by default. If the output is a folder of files from a server, wget is usually the simpler choice. Writing this down first avoids switching tools halfway through a task.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink pull and Markdown commands use curl on macOS and Linux. Use -sL to keep the output quiet and follow the redirect, which curl does not do by default.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o notes.md',
        label: 'Download the Markdown with curl',
      },
    ],
    faqs: [
      {
        q: 'Does curl follow redirects by default?',
        a: 'No. Use -L to follow them. wget follows redirects by default, which is one reason the two tools behave differently for short links.',
      },
      {
        q: 'Which one should a beginner learn first?',
        a: 'Learn curl first, because it appears in many install guides and API examples. wget is useful for downloads and is worth knowing too.',
      },
      {
        q: 'Are the flags the same on Windows?',
        a: 'The curl.exe program on Windows uses the same flags as curl on Linux. The PowerShell alias does not, so always use curl.exe.',
      },
    ],
    related: ['download-file-from-url-in-linux-terminal', 'fix-curl-command-not-found', 'curl-file-sharing-from-terminal'],
    published: '2026-12-18',
    keywords: ['curl vs wget', 'curl or wget', 'wget vs curl which to use'],
  },
  {
    slug: 'download-file-from-url-in-linux-terminal',
    title: 'Download a file from a URL in the Linux terminal',
    description:
      'Download a file from a URL in the Linux terminal with curl or wget. Keep the file name, follow redirects, resume a download and verify it.',
    group: 'Terminal',
    answer:
      'To download a file from a URL in a Linux terminal, run curl with -L to follow redirects and -o to name the output file, or run wget with -O. Both tools write the file to the current folder. After the download, check the size and a hash if the publisher provided one, so you know the copy is complete and unchanged.',
    sections: [
      {
        heading: 'Download with curl',
        body: [
          {
            p: 'curl is installed on most Linux systems. The flag -L follows redirects, which many download links use, and -o sets the output name. Without -o, curl prints the file to the terminal, which is rarely what you want for a binary file.',
          },
          {
            code: 'curl -L -o report.pdf https://example.com/report.pdf',
            label: 'Save with a chosen name',
          },
          {
            code: 'curl -LO https://example.com/report.pdf',
            label: 'Save with the name from the URL',
          },
        ],
      },
      {
        heading: 'Download with wget',
        body: [
          {
            p: 'wget downloads files directly and follows redirects by default. Use -O to name the output, or leave it out to keep the file name from the URL. Add -c to resume a download that was interrupted.',
          },
          {
            code: 'wget -O report.pdf https://example.com/report.pdf',
            label: 'Save with a chosen name',
          },
          {
            code: 'wget -c https://example.com/large-file.iso',
            label: 'Resume an interrupted download',
          },
        ],
      },
      {
        heading: 'Check that the download is complete',
        body: [
          {
            p: 'A download can stop early without an obvious error. Compare the size with the size the publisher lists, and if a checksum is published, compare the hash of your copy with it. A mismatch means the file is incomplete or not the one that was published.',
          },
          {
            code: 'sha256sum report.pdf',
            label: 'Print the SHA-256 hash of the file',
          },
          {
            code: 'ls -lh report.pdf',
            label: 'Show the size in a readable form',
          },
        ],
      },
      {
        heading: 'Choose a safe folder and file name',
        body: [
          {
            p: 'Download into a folder you control, not into a system folder. Use a name that you can recognize later, and avoid spaces in names you will type often. If a file with the same name exists, curl with -o overwrites it, so check first.',
          },
          {
            ul: [
              'Create a folder for the download first: mkdir -p downloads.',
              'Use -o with a clear name to avoid overwriting by accident.',
              'Do not run a downloaded program until you have checked where it came from.',
            ],
          },
        ],
      },
      {
        heading: 'Handle redirects, logins and blocked links',
        body: [
          {
            p: 'Some links redirect several times, and some need a login. curl -L follows redirects, but it cannot sign in for you through a browser login page. If the server returns a page instead of the file, open the link in a browser, sign in there, and download the file from the browser instead.',
          },
        ],
      },
      {
        heading: 'Download several files from a list',
        body: [
          {
            p: 'When you have a list of URLs, a loop keeps the work in one command and gives you a clear log of what succeeded. Write the URLs one per line in a text file, then read the file in a loop and save each download under its own name. Check the exit status of each step, so a failed link is visible at the end instead of silently skipped.',
          },
          {
            code: 'while read -r url; do curl -L -O "$url" || echo "failed: $url"; done < urls.txt',
            label: 'Download each URL in urls.txt and report failures',
          },
          {
            p: 'Use -O for this loop only when the names in the URLs are safe to use as file names. If two URLs end in the same name, the second download replaces the first, so check the names before the run.',
          },
        ],
      },
      {
        heading: 'Resume and retry on an unreliable connection',
        body: [
          {
            p: 'Large downloads over a weak connection can fail partway through. curl and wget both support resuming, so a retry picks up where the last attempt stopped instead of starting again. With curl, the -C - option asks it to continue from the existing partial file, and with wget, -c does the same. Add a retry count when you run downloads in a script, so a short network drop does not end the whole job.',
          },
          {
            code: 'curl -L -C - --retry 5 -o large.iso https://example.com/large.iso',
            label: 'Resume and retry a large download with curl',
          },
          {
            p: 'After a resumed download, check the hash again. Resuming is reliable in most cases, but a checksum is still the only proof that the final file matches the published one.',
          },
        ],
      },
      {
        heading: 'Save the source link with the file',
        body: [
          {
            p: 'A downloaded file is easier to trust when you know where it came from. Keep the source address in a small text file next to it, along with the date of the download and any published hash. When you come back to the file later, the note answers the questions you will otherwise have to search for again.',
          },
          {
            code: 'echo "source=https://example.com/report.pdf date=$(date +%F)" > report.pdf.source.txt',
            label: 'Write a short source note beside the download (macOS and Linux)',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink Markdown endpoint is a plain download with a fixed URL. It gives one file with every text file under its path, which is convenient for a quick read or for an AI tool.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o drop.md',
        label: 'Download the drop as one Markdown file',
      },
    ],
    faqs: [
      {
        q: 'Why did I get a web page instead of my file?',
        a: 'The link may need a login or it may have expired. Open it in a browser to see the message, and check the address and the permission on the source.',
      },
      {
        q: 'Can I download many files at once?',
        a: 'Yes. Put the URLs in a text file and loop over them, or use wget with a list file. Check each download afterwards.',
      },
      {
        q: 'Is it safe to download and run a file from the internet?',
        a: 'Only run a file you trust. Check the source, verify a hash if one is published, and read any script before you run it.',
      },
    ],
    related: ['curl-vs-wget', 'fix-permission-denied-when-running-sh-script', 'is-curl-pipe-sh-safe'],
    published: '2026-12-18',
    keywords: ['download file linux terminal', 'wget download file', 'curl download file linux'],
  },
  {
    slug: 'copy-files-into-wsl',
    title: 'Copy files into WSL from Windows',
    description:
      'Copy files into WSL from Windows with cp, the \\\\wsl.localhost share, or a pull command. Learn where to keep project files for speed.',
    group: 'Terminal',
    answer:
      'To copy files into WSL from Windows, use the cp command with the path under /mnt/c, such as /mnt/c/Users/you/Downloads, or open the Linux file system from Windows Explorer through the \\\\wsl.localhost path. For a project you will build and run in Linux, keep it inside the Linux file system, because that is much faster than working through the Windows mount.',
    sections: [
      {
        heading: 'Find your WSL distribution',
        body: [
          {
            p: 'WSL can run several Linux distributions. Before you copy anything, list the installed ones and their status so you use the right name in paths and commands.',
          },
          {
            code: 'wsl -l -v',
            label: 'PowerShell or Command Prompt on Windows',
          },
          {
            p: 'The name in the first column is the distribution name. Use it wherever a path mentions the distribution, such as the Windows share path described below.',
          },
        ],
      },
      {
        heading: 'Copy with cp from inside WSL',
        body: [
          {
            p: 'Windows drives are mounted under /mnt in WSL, so the C drive appears as /mnt/c. Copy from there into your Linux home folder with cp. Replace the user name and paths with your own.',
          },
          {
            code: 'cp /mnt/c/Users/<you>/Downloads/notes.txt ~/',
            label: 'Copy one file into your home folder',
          },
          {
            code: 'cp -r /mnt/c/Users/<you>/Downloads/project ~/project',
            label: 'Copy a folder recursively',
          },
        ],
      },
      {
        heading: 'Copy from Windows with the share path',
        body: [
          {
            p: 'In File Explorer, type \\\\wsl.localhost followed by the distribution name in the address bar to open the Linux file system. You can then drag files in or out the same way you would with a folder on Windows. This is handy for a quick copy without typing commands.',
          },
          {
            code: 'copy .\\notes.txt \\\\wsl.localhost\\Ubuntu\\home\\<you>\\',
            label: 'PowerShell copy into a WSL folder (replace Ubuntu with your distribution)',
          },
        ],
      },
      {
        heading: 'Keep projects inside Linux for speed',
        body: [
          {
            p: 'Files stored under /mnt/c go through a translation layer, and builds and file watchers are slower there. For a project you will run in Linux, copy it into your Linux home folder and work there. Keep a copy on the Windows side only if you need Windows tools to see it.',
          },
          {
            ul: [
              'Edit and build files inside ~/ for speed.',
              'Use /mnt/c for one-off copies in and out.',
              'Check file permissions after copying files from Windows.',
            ],
          },
        ],
      },
      {
        heading: 'Pull shared code straight into WSL',
        body: [
          {
            p: 'When the files come from a drop, you can pull them directly inside WSL with the shell command. That avoids the Windows copy step entirely. Run the command in the folder where you want the files.',
          },
          {
            code: 'curl -sL {origin}/<code>/sh | sh',
            label: 'Run inside WSL to write the files into the current folder',
          },
        ],
      },
      {
        heading: 'Watch line endings and file permissions',
        body: [
          {
            p: 'Files written on Windows often use CRLF line endings, and a Linux shell script with those endings fails with an error about a bad interpreter. Convert the file or edit it with an editor that keeps LF endings. Files under /mnt/c also report permissions in a way that can make a script look non-executable, so copy a script into your Linux home folder before you make it executable.',
          },
          {
            code: 'cp /mnt/c/Users/<you>/Downloads/deploy.sh ~/ && chmod +x ~/deploy.sh',
            label: 'Copy a script into the Linux home folder and make it executable',
          },
          {
            p: 'Check the result with ls -l after the copy. A script that runs from your home folder is much less likely to hit a permission or line ending problem than one run directly from the Windows side.',
          },
        ],
      },
      {
        heading: 'Check the Windows path before you copy',
        body: [
          {
            p: 'Paths are the most common source of mistakes when you copy between Windows and WSL. A path with spaces needs quotes, and a Windows path such as C:\\Users\\you becomes /mnt/c/Users/you inside WSL. Use tab completion in the Linux shell to confirm the folder exists before you run the copy. A wrong path usually produces a clear error, so read it instead of retrying the same command.',
          },
          {
            code: 'ls /mnt/c/Users/',
            label: 'List the Windows user folders from inside WSL',
          },
          {
            code: 'cp "/mnt/c/Users/<you>/My Documents/notes.txt" ~/',
            label: 'Copy a file whose path contains spaces',
          },
          {
            p: 'Quote the whole path whenever it contains a space, and avoid typing the Windows drive letter in uppercase in the wrong place. A small check at the start saves a lot of confusion later.',
          },
        ],
      },
      {
        heading: 'Copy back out of WSL without losing work',
        body: [
          {
            p: 'When you copy results from WSL back to Windows, copy the files rather than moving them, so the original stays until you confirm the copy is complete. Check the file count and size on the Windows side, then remove the Linux copy if you no longer need it. Files created inside WSL may have Linux permissions that Windows programs do not expect, so test the copied file in the Windows program that will use it.',
          },
          {
            code: 'cp ~/output/report.csv /mnt/c/Users/<you>/Desktop/',
            label: 'Copy a result from WSL to the Windows desktop',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Inside WSL, the Termlink shell pull writes the files into the current Linux folder. That keeps the project on the Linux side from the start, so you do not need to copy it across afterwards.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'Pull inside WSL',
      },
    ],
    faqs: [
      {
        q: 'Why is my WSL project slow?',
        a: 'Often the project sits under /mnt/c. Move it into your Linux home folder and run the build there.',
      },
      {
        q: 'Can I copy files from WSL back to Windows?',
        a: 'Yes. Copy to a /mnt path, such as /mnt/c/Users/<you>/Desktop, with cp, or drag from the \\\\wsl.localhost share in Explorer.',
      },
      {
        q: 'What if the \\\\wsl.localhost path does not open?',
        a: 'Check that the distribution is running and that the name is correct. Use wsl -l -v to confirm the name, then try again.',
      },
    ],
    related: ['copy-files-between-windows-and-linux', 'copy-files-into-docker-container', 'base64-encode-decode-files-in-terminal'],
    published: '2026-12-18',
    keywords: ['copy files into wsl', 'wsl copy files from windows', 'wsl.localhost files'],
  },
  {
    slug: 'copy-files-into-docker-container',
    title: 'Copy files into a Docker container',
    description:
      'Copy files into or out of a Docker container with docker cp. Find the container name, choose the right path and check the result.',
    group: 'Terminal',
    answer:
      'To copy files into a Docker container, use docker cp with the source path on your machine, then a colon, then the destination path inside the container. Find the container name with docker ps first. The copy goes straight into the container file system, so the change lasts only while that container exists, and a new container starts from the original image.',
    sections: [
      {
        heading: 'Find the container name',
        body: [
          {
            p: 'docker cp needs the container name or its ID. List the running containers to find the one you want. The name column is the easiest to use, and it stays the same if you restart the container.',
          },
          {
            code: 'docker ps --format "table {{.Names}}\\t{{.Image}}\\t{{.Status}}"',
            label: 'List running containers with names and images',
          },
        ],
      },
      {
        heading: 'Copy a file into the container',
        body: [
          {
            p: 'The form is docker cp, the source on your machine, then the container name, a colon and the destination path inside the container. If the destination folder does not exist, create it first with docker exec, or copy into a folder that already exists.',
          },
          {
            code: 'docker cp ./config.json mycontainer:/app/config.json',
            label: 'Copy one file into a folder inside the container',
          },
          {
            code: 'docker exec mycontainer ls -l /app',
            label: 'Check that the file arrived',
          },
        ],
      },
      {
        heading: 'Copy a folder and check the result',
        body: [
          {
            p: 'Folders copy in the same way. The folder is copied as a whole, so check the layout after the copy. Compare the file list inside the container with the list on your machine, to confirm nothing was missed.',
          },
          {
            code: 'docker cp ./src mycontainer:/app/src',
            label: 'Copy a folder into the container',
          },
          {
            code: 'docker cp mycontainer:/app/logs ./logs-from-container',
            label: 'Copy a folder out of the container',
          },
        ],
      },
      {
        heading: 'Keep files in the image when they should last',
        body: [
          {
            p: 'A file copied with docker cp is in the container, not in the image. If you remove the container and start a new one from the image, the copied file is gone. For files the image always needs, add them with a Dockerfile COPY instruction and build a new image.',
          },
          {
            ul: [
              'Use docker cp for quick tests and one-off inspection.',
              'Use a Dockerfile COPY line for files the image must always include.',
              'Use a volume for data that should survive container removal.',
            ],
          },
        ],
      },
      {
        heading: 'Avoid putting secrets in the container',
        body: [
          {
            p: 'Copying a file that holds a password or a token into a container spreads that secret to anyone with access to the image or the container. Pass secrets through environment settings or a secret store your project already uses, and keep them out of copied files.',
          },
        ],
      },
      {
        heading: 'Copy files with a compose project',
        body: [
          {
            p: 'In a project that uses Docker Compose, the container name is often set by the project and includes a prefix. Run docker compose ps to see the service names, then use the container name it reports. Copying into a running service works the same way as with any other container, but the file does not persist when the service is rebuilt from its image.',
          },
          {
            code: 'docker compose ps',
            label: 'List the services and their container names',
          },
          {
            code: 'docker cp ./seed.json $(docker compose ps -q api):/app/seed.json',
            label: 'Copy into the container for the api service (macOS and Linux)',
          },
          {
            p: 'For files a service always needs, prefer a mounted volume or a line in the Dockerfile. Those approaches survive a rebuild and are easy to review in the project.',
          },
        ],
      },
      {
        heading: 'Keep the container image and the copied files apart',
        body: [
          {
            p: 'A container is built from an image, and the image is the reproducible part. Files you copy into a running container are a temporary change, which is fine for a quick test and risky for anything you rely on later. When the same file must appear in every container, put it in the image and rebuild. When the file is data that changes often, store it in a volume. This split keeps builds predictable and makes it clear what each container depends on.',
          },
          {
            ul: [
              'Image: code and fixed files, added in the Dockerfile.',
              'Volume: data that changes and must survive a restart.',
              'Copied file: a short test or a one-time fix, removed later.',
            ],
          },
        ],
      },
      {
        heading: 'Use the same names inside and outside',
        body: [
          {
            p: 'Keep the file name the same on both sides of the copy, so a later command does not depend on a rename you must remember. If the container expects a different name, make the rename part of the copy command rather than a separate step. A copy that matches the expected path on the first try is easier to repeat, document and hand to a teammate.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'You can pull Termlink files on your host and then copy them into a container, or run the shell pull inside a container that has curl installed. The drop writes only text files and keeps their paths.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'Run inside the container, if it has curl and a shell',
      },
    ],
    faqs: [
      {
        q: 'Can I copy files while the container is stopped?',
        a: 'Check the Docker documentation for your version, because support for stopped containers has varied. A running container is the reliable case.',
      },
      {
        q: 'Why did my copy overwrite a file?',
        a: 'docker cp replaces an existing file at the destination. Check the destination path before copying, or copy to a new name.',
      },
      {
        q: 'Is docker cp the same as a volume?',
        a: 'No. A volume is storage that Docker manages and can share between containers. docker cp moves one copy of a file into one container.',
      },
    ],
    related: ['copy-files-into-wsl', 'share-files-between-virtual-machines', 'send-files-to-a-remote-server-over-ssh'],
    published: '2026-12-18',
    keywords: ['docker cp', 'copy files into docker container', 'docker copy file to container'],
  },
  {
    slug: 'send-files-to-a-remote-server-over-ssh',
    title: 'Send files to a remote server over SSH',
    description:
      'Send files to a remote server over SSH with scp, sftp or rsync. Check the host key, keep permissions and verify the copy on arrival.',
    group: 'Terminal',
    answer:
      'To send files to a remote server over SSH, use scp for a simple copy, rsync for repeated or large transfers, or sftp for an interactive session. You need an account and SSH access on the server, and ideally a key instead of a password. Check the copy on the server afterwards, because a file can arrive partly written if the connection drops.',
    sections: [
      {
        heading: 'Check that SSH works first',
        body: [
          {
            p: 'Before you copy anything, confirm that you can log in to the server. A plain login test shows whether the host, the user and the key are correct. If the login fails, a copy will fail the same way, and the error message is clearer in the login step.',
          },
          {
            code: 'ssh user@server.example.com',
            label: 'Log in to check access, then type exit',
          },
          {
            p: 'The first time you connect, SSH asks you to confirm the server fingerprint. Check it against the value your administrator gives you before you type yes.',
          },
        ],
      },
      {
        heading: 'Copy with scp',
        body: [
          {
            p: 'scp copies files over SSH in one command. The form is the source, then the destination with user, host and a colon. Use -r for a folder. The destination path must exist on the server.',
          },
          {
            code: 'scp ./notes.txt user@server.example.com:/home/user/',
            label: 'Copy one file to the home folder',
          },
          {
            code: 'scp -r ./project user@server.example.com:/home/user/',
            label: 'Copy a folder recursively',
          },
          {
            code: 'scp user@server.example.com:/home/user/output.log ./',
            label: 'Copy a file back from the server',
          },
        ],
      },
      {
        heading: 'Use rsync for repeated transfers',
        body: [
          {
            p: 'rsync sends only the parts that changed, which saves time when you send the same folder again. It needs rsync on both machines. Use -a to keep permissions and timestamps, -v to see what is sent and -z to compress over the network.',
          },
          {
            code: 'rsync -avz ./project/ user@server.example.com:/home/user/project/',
            label: 'Sync a folder to the server',
          },
        ],
      },
      {
        heading: 'Keys instead of passwords',
        body: [
          {
            p: 'A key pair lets you log in without typing a password each time, and it is more secure than a shared password. Create a key on your machine, copy the public part to the server, then test the login. Keep the private key private and never paste it into a chat or a file you share.',
          },
          {
            code: 'ssh-keygen -t ed25519 -C "you@example.com"',
            label: 'Create a key pair (accept the default path, set a passphrase)',
          },
          {
            code: 'ssh-copy-id user@server.example.com',
            label: 'Copy the public key to the server (where ssh-copy-id is available)',
          },
        ],
      },
      {
        heading: 'Verify the copy on the server',
        body: [
          {
            p: 'After the copy, check the file list and the size on the server. A quick hash comparison proves the content matches, which matters for scripts and configuration files.',
          },
          {
            code: 'ssh user@server.example.com "sha256sum /home/user/notes.txt"',
            label: 'Hash the file on the server',
          },
          {
            code: 'sha256sum notes.txt',
            label: 'Hash the local file and compare the two values',
          },
        ],
      },
      {
        heading: 'Limit a file transfer to a folder you own',
        body: [
          {
            p: 'A transfer account should write only where it needs to. Create a folder for the incoming files, give your account rights to it, and send everything there. Copying into a system folder needs administrator rights, and it spreads the risk of a mistake across the whole machine. A dedicated folder keeps the blast radius small and makes cleanup simple.',
          },
          {
            code: 'ssh user@server.example.com "mkdir -p /home/user/incoming"',
            label: 'Create a folder for incoming files on the server',
          },
          {
            code: 'scp ./report.txt user@server.example.com:/home/user/incoming/',
            label: 'Send a file into that folder',
          },
          {
            p: 'Ask the server administrator which folder is right for your team if the server is shared. Some servers have a standard drop folder that is already set up with the correct rights.',
          },
        ],
      },
      {
        heading: 'Confirm the file arrived intact',
        body: [
          {
            p: 'A copy that ends without an error can still leave a file half written, especially over a slow or unstable link. Compare the size on both ends first, then compare a hash if the file matters. For a large transfer, rsync can verify the files it sent and resume cleanly after an interruption, which makes it a better choice than a repeated scp when the connection is unreliable.',
          },
          {
            code: 'rsync -avz --partial ./bigfile.tar.gz user@server.example.com:/home/user/incoming/',
            label: 'Send with partial transfers kept for a retry',
          },
          {
            p: 'After the copy, log in and run a hash on the server. A matching hash is the only proof that the file is the one you sent, and it is worth the few seconds it takes.',
          },
        ],
      },
      {
        heading: 'Use an SSH config entry for a server you reach often',
        body: [
          {
            p: 'Typing the user and host every time is slow and error prone. An entry in your SSH config file gives the server a short name, a user and a key file. After that, scp and rsync accept the short name, and the commands stay the same across tools. Keep the file in your own home folder with restricted permissions, and never store passwords in it.',
          },
          {
            code: 'Host myserver\n  HostName server.example.com\n  User user\n  IdentityFile ~/.ssh/id_ed25519',
            label: 'Entry for ~/.ssh/config',
          },
          {
            code: 'scp ./notes.txt myserver:/home/user/',
            label: 'Copy using the short name from the config',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'If you do not have SSH access to the recipient, a Termlink drop is simpler. The recipient runs one command and the files land in their folder. Use SSH when you control both ends, and a drop when you do not.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell pull for the recipient',
      },
    ],
    faqs: [
      {
        q: 'Which is better, scp or rsync?',
        a: 'scp is simpler for a one-off copy. rsync is better for repeated transfers because it sends only changes. Both use SSH.',
      },
      {
        q: 'What is the difference between scp and sftp?',
        a: 'scp copies in one command. sftp opens an interactive session where you list, upload and download files step by step.',
      },
      {
        q: 'Why does the copy say permission denied?',
        a: 'The user cannot write to the destination folder. Check the folder owner and permissions on the server, or choose a folder you own, such as your home folder.',
      },
    ],
    related: ['scp-vs-termlink', 'rsync-vs-termlink-for-small-code', 'transfer-files-to-server-without-scp'],
    published: '2026-12-18',
    keywords: ['send files to server ssh', 'scp send file to server', 'ssh file transfer terminal'],
  },
  {
    slug: 'base64-encode-decode-files-in-terminal',
    title: 'Base64 encode and decode files in a terminal',
    description:
      'Base64 encode and decode files in a terminal on Linux, macOS and PowerShell. Learn the commands, the size cost, and when it is the right tool.',
    group: 'Terminal',
    answer:
      'Base64 turns binary data into plain text made of letters, digits and a few symbols, which is useful for pasting a file into a text channel or a config. To encode a file on Linux or macOS, pipe it through base64. To decode, use base64 with the decode option. In PowerShell, use the Convert class. Base64 makes a file about a third larger, so it is not a compression method.',
    sections: [
      {
        heading: 'What base64 is for',
        body: [
          {
            p: 'Base64 represents bytes using 64 text characters. It lets you move binary content through systems that accept only text, such as an email body, a JSON field or a config file. Anyone can decode it, so it is an encoding, not a way to keep data secret.',
          },
          {
            p: 'The encoded text is about 33 percent longer than the original, because every three bytes become four characters. Keep that in mind before you encode a large file.',
          },
        ],
      },
      {
        heading: 'Encode and decode on Linux',
        body: [
          {
            p: 'GNU coreutils includes the base64 command. Encoding writes text to the standard output, so redirect it to a file. Decoding uses the -d option to write the original bytes back.',
          },
          {
            code: 'base64 image.png > image.b64',
            label: 'Encode a file to text',
          },
          {
            code: 'base64 -d image.b64 > image-restored.png',
            label: 'Decode the text back to the original file',
          },
          {
            code: 'sha256sum image.png image-restored.png',
            label: 'Check that the two files match',
          },
        ],
      },
      {
        heading: 'Encode and decode on macOS',
        body: [
          {
            p: 'macOS uses a different base64 tool. Newer versions accept -i for input and -o for output, and they decode with --decode. Older versions decode with -D. Check the manual page on your system if one form does not work.',
          },
          {
            code: 'base64 -i image.png -o image.b64',
            label: 'Encode on macOS',
          },
          {
            code: 'base64 --decode -i image.b64 -o image-restored.png',
            label: 'Decode on macOS (use -D on older versions)',
          },
        ],
      },
      {
        heading: 'Encode and decode in PowerShell',
        body: [
          {
            p: 'PowerShell uses the Convert class from .NET. Read the file as bytes, convert them to a string, and write the result. Decoding reverses the steps. These commands work in both Windows PowerShell and PowerShell 7.',
          },
          {
            code: '[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\\image.png")) | Set-Content image.b64',
            label: 'Encode a file to text',
          },
          {
            code: '[IO.File]::WriteAllBytes("$PWD\\image-restored.png", [Convert]::FromBase64String((Get-Content image.b64 -Raw)))',
            label: 'Decode the text back to the file',
          },
        ],
      },
      {
        heading: 'When base64 is the wrong tool',
        body: [
          {
            p: 'Base64 is not compression and not encryption. Use an archive for size, and use a proper encryption tool when a file must stay private. For text files, you rarely need base64 at all, because they can be shared as plain text already.',
          },
        ],
      },
      {
        heading: 'Put encoded content in a text file safely',
        body: [
          {
            p: 'When you put base64 text inside a configuration file or a message, the surrounding format matters. Many formats accept one long line, while others expect the text wrapped at a fixed width. The base64 command on Linux wraps at 76 characters by default, and you can change that with a wrap option. Check the target format before you paste, and keep the encoded text free of spaces and stray line breaks.',
          },
          {
            code: 'base64 -w 0 image.png > image-oneline.b64',
            label: 'Encode on one line with no wrapping (GNU base64)',
          },
          {
            p: 'After you paste the text, decode it on the receiving side and compare the hash with the original. That one comparison catches almost every problem caused by a broken copy.',
          },
        ],
      },
      {
        heading: 'Know what the encoded size will be',
        body: [
          {
            p: 'Base64 output is about four thirds the size of the input, plus line breaks if the tool adds them. A 3 MB image becomes about 4 MB of text, which can be too large for a chat, a config field or a size-limited API. Estimate the size before you encode, and consider a compressed archive first if the encoded text would be too big for its destination.',
          },
          {
            code: 'ls -lh image.png image.b64',
            label: 'Compare the original and encoded sizes',
          },
          {
            p: 'If the encoded file is too large for the place it must go, the answer is usually a different transfer method rather than a smaller encoding.',
          },
        ],
      },
      {
        heading: 'Verify the round trip before you rely on it',
        body: [
          {
            p: 'A base64 round trip is simple to test. Encode a file, decode it to a new name, and compare the hashes. Do this on the same machine first, then on the machine that will receive the text. If the hashes match on both ends, you have confidence that the encoding path is sound. If they do not match, check the line breaks and any editor that may have added a trailing newline or changed the characters.',
          },
          {
            code: 'sha256sum image.png image-restored.png',
            label: 'Compare the original and the restored file',
          },
          {
            p: 'Editors and chat tools sometimes change line endings or add spaces when text is pasted. Use a plain text editor for the encoded file, and paste only the characters, not the surrounding formatting.',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink accepts only UTF-8 text files, so binary files are rejected and must be sent another way. Base64 can carry a small binary inside a text file, but the encoded file is larger and the recipient must decode it by hand.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o drop.md',
        label: 'Fetch a drop as Markdown text',
      },
    ],
    faqs: [
      {
        q: 'Is base64 secure?',
        a: 'No. It is an encoding that anyone can reverse. Use encryption when data must stay private.',
      },
      {
        q: 'Why is my decoded file corrupt?',
        a: 'Often the encoded text lost a line or gained extra characters in transit. Check the length of the encoded text and compare hashes of the original and the restored file.',
      },
      {
        q: 'Can I encode a folder?',
        a: 'Not directly. Archive the folder first with tar or zip, then encode the archive.',
      },
    ],
    related: ['wetransfer-alternative-for-code', 'copy-files-into-wsl', 'share-files-between-virtual-machines'],
    published: '2026-12-18',
    keywords: ['base64 encode file terminal', 'base64 decode file', 'convert file to base64 powershell'],
  },
  {
    slug: 'share-files-between-virtual-machines',
    title: 'Share files between virtual machines',
    description:
      'Share files between virtual machines using shared folders, a network copy, or a pull command. Compare options for VirtualBox, VMware and Hyper-V.',
    group: 'Terminal',
    answer:
      'To share files between virtual machines, use the shared folder or clipboard features of your virtualization product, a network copy over SSH between the machines, or a pull command when the files are text. Each approach depends on the product and the guest tools installed. Pick the one that keeps your files where you expect and does not expose the host to more than it needs.',
    sections: [
      {
        heading: 'Options at a glance',
        body: [
          {
            p: 'Virtual machines run inside a host, and several paths lead from one guest to another. Shared folders and drag and drop depend on guest additions or tools. A network copy depends on the guests being able to reach each other. A pull command depends on each machine having internet access and a shell.',
          },
          {
            table: {
              head: ['Method', 'Needs', 'Suited to'],
              rows: [
                ['Shared folder', 'Guest tools installed', 'Frequent work with the same files'],
                ['Network copy over SSH', 'SSH on the target, a route between guests', 'Copying files between servers'],
                ['Pull command', 'Internet access and a shell', 'Text files for a teammate or a test'],
                ['Clipboard or drag and drop', 'Guest tools, sometimes disabled by policy', 'Small snippets and quick moves'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Use a shared folder',
        body: [
          {
            p: 'Most virtualization products offer a shared folder between the host and a guest. The setting is in the virtual machine settings, and it usually needs the guest additions or tools installed inside the guest. After you enable it, the folder appears in the guest file system, and changes show up on both sides.',
          },
          {
            ul: [
              'Install the guest additions or tools from the product menu.',
              'Share only the folder you need, not your whole home folder.',
              'Turn the share off when you finish the task.',
              'Check the vendor documentation for the exact menu names.',
            ],
          },
        ],
      },
      {
        heading: 'Copy over the network',
        body: [
          {
            p: 'When both guests have a network address they can reach, copy with scp or rsync. Find the address of the target guest first, then copy from the source guest. The commands are the same as for any remote server.',
          },
          {
            code: 'scp ./notes.txt user@192.168.56.101:/home/user/',
            label: 'Copy from one guest to another (replace the address)',
          },
          {
            code: 'ip addr show | grep "inet "',
            label: 'Find the guest address on Linux',
          },
        ],
      },
      {
        heading: 'Pull text files with one command',
        body: [
          {
            p: 'For text files, a pull command is often the simplest path. Each guest that has internet access runs the command in its own folder, and it writes the same files. This avoids the host entirely, which keeps the sharing path simple to explain.',
          },
          {
            code: 'curl -sL {origin}/<code>/sh | sh',
            label: 'Run inside a Linux or macOS guest',
          },
          {
            code: 'irm {origin}/<code> | iex',
            label: 'Run inside a Windows guest in PowerShell',
          },
        ],
      },
      {
        heading: 'Keep the host safe',
        body: [
          {
            p: 'A shared folder gives the guest access to files on your host, so share the smallest folder possible and only with guests you trust. A network copy needs keys and firewall rules. Remove the sharing setup when the task is finished, and review the guest tools after a product update.',
          },
        ],
      },
      {
        heading: 'Plan the layout before you copy',
        body: [
          {
            p: 'Two guests with a shared folder can still end up with different copies if both write to the same file at once. Decide which guest owns each file, and let the other one read it. A simple layout, such as one inbox folder per guest, avoids clashes and makes it obvious where the latest version lives. Write the layout down in a short note at the top of the shared folder.',
          },
          {
            ul: [
              'Name one owner for each shared file.',
              'Use an inbox folder for files that arrive from another guest.',
              'Record the date and the source in the file name when you copy.',
            ],
          },
        ],
      },
      {
        heading: 'Keep a record of who copied what',
        body: [
          {
            p: 'When several guests share files, a short record shows where each file came from and when it arrived. A plain text log in the shared folder is enough. Each line can hold the date, the source guest and the file name. The record is useful when two copies disagree, because it tells you which one is newer and which guest produced it.',
          },
          {
            code: 'echo "$(date +%F) from=vm-a file=notes.txt" >> shared/transfer-log.txt',
            label: 'Append a line to the transfer log (macOS and Linux)',
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'A Termlink drop is a neutral way to move text between guests, because each guest pulls the same files from the internet. Nothing is shared with the host, and the drop expires on its own schedule.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh | sh',
        label: 'Pull inside each Linux or macOS guest',
      },
    ],
    faqs: [
      {
        q: 'Why cannot my guest see the shared folder?',
        a: 'The guest tools are often missing or out of date, or the share is set to a different folder. Check the product settings and reinstall the tools.',
      },
      {
        q: 'Can a guest reach my host files without a share?',
        a: 'Only if you configured a network path, such as an SSH server on the host. Without one, the guest sees only what the product shares.',
      },
      {
        q: 'Is a pull command safe inside a test VM?',
        a: 'Read the script first, and keep the VM separate from your personal data. A disposable VM is a good place to try an unfamiliar script.',
      },
    ],
    related: ['copy-files-into-docker-container', 'send-files-to-a-remote-server-over-ssh', 'copy-files-into-wsl'],
    published: '2026-12-18',
    keywords: ['share files between virtual machines', 'virtualbox shared folder', 'vm file transfer'],
  },
];
