import type { Guide } from './model';

export const GLOSSARY_GUIDES: Guide[] = [
  {
    slug: 'what-is-invoke-restmethod',
    title: 'What is Invoke-RestMethod (irm) in PowerShell?',
    seoTitle: 'What is Invoke-RestMethod (irm) in PowerShell?',
    description:
      'Invoke-RestMethod, short name irm, sends an HTTP request from PowerShell and turns JSON or XML replies into objects. How it works, with examples.',
    group: 'Glossary',
    answer:
      'Invoke-RestMethod is a PowerShell cmdlet that sends an HTTP request, such as a GET, to a web address and returns the response. When the reply is JSON or XML, it converts the reply into PowerShell objects you can read with dot notation. irm is its built-in short alias. Termlink uses irm to download the pull script for a drop.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'When you run irm, PowerShell opens an HTTP connection, sends the request, and waits for the reply. If the response header says the body is JSON, the cmdlet parses it into an object. If the body is XML, it parses that instead. Plain text comes back as a string.',
          },
          {
            p: 'The cmdlet exists in Windows PowerShell 3.0 and later, which includes Windows PowerShell 5.1 and PowerShell 7. It sends a GET request unless you pass another method such as POST. It does not run the response, so it only fetches data.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            p: 'A public test API is a safe place to see the result. The reply is JSON, so the cmdlet returns an object with properties you can read directly.',
          },
          {
            code: '$todo = irm https://jsonplaceholder.typicode.com/todos/1\n$todo.title',
            label: 'PowerShell, reads one JSON field',
          },
          {
            code: 'irm https://jsonplaceholder.typicode.com/todos/1 -OutFile todo.json',
            label: 'Save the response to a file instead',
          },
          {
            code: 'Get-Help Invoke-RestMethod -Examples',
            label: 'Show the built-in examples',
          },
        ],
      },
      {
        heading: 'Why the pull command uses it',
        body: [
          {
            p: 'The pull line for PowerShell is irm followed by the drop address and a pipe into iex. The first half fetches the script as text, and the second half runs that text. Because the response is plain text, irm returns a string, and iex receives it.',
          },
          {
            p: 'That two-step design is worth reading before you run it. Use the download guide to save the script first and look at it, which is the careful way to use any command that fetches code.',
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Invoke-WebRequest: returns the full response, including headers and status, and is better when you need those details.',
              'Invoke-Expression, short name iex: runs a string as PowerShell code. See the glossary entry for it.',
              'JSON: a text format for structured data, which irm parses into objects.',
            ],
          },
          {
            p: 'Choose irm when you want the data, and Invoke-WebRequest when you need the status code or raw headers.',
          },
        ],
      },
      {
        heading: 'Common mistakes',
        body: [{ p: 'A frequent mistake is treating the response as a string when it is an object, or the other way round. Check the type with Get-Member or by printing the value first. Another is forgetting that irm sends a GET request by default, so a form that needs POST must pass -Method POST and a body. When a call fails, the error includes the status code, which tells you whether the address, the authorization or the server is the problem.' }],
      },
      {
        heading: 'Work with the returned object',
        body: [
          { p: 'Once irm returns an object, you can pipe it into Where-Object, Select-Object or Format-Table to filter and display only the fields you need. For example, a list of records can be reduced to two columns in one line. Use Get-Member on the result to see the properties the reply exposed, which is quicker than reading the API documentation for a small call.' },
          { p: 'Headers and authentication are the usual next steps after a plain GET. Pass a hashtable to -Headers to set a header such as Accept, and use -Body with -ContentType for a POST. Keep secrets out of scripts, and read them from an environment variable or a secure store, not from the command line history.' },
        ],
      },
      {
        heading: 'Handle errors from irm',
        body: [{ p: 'When the server returns an error status, irm throws an exception, and the message includes the status code and the response body. Wrap the call in try and catch, and print the message so you can see whether the address, the authorization or the server caused the failure. A script that stops with a clear message is easier to debug than one that continues with an empty value, which is a common source of confusing later errors.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink serves the PowerShell pull script at the drop address. Running irm on that address downloads the script, and the script writes the drop into the folder you are in. The script does not run the files the drop contains.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell, in the folder that should receive the files',
      },
    ],
    faqs: [
      {
        q: 'Is irm the same as Invoke-RestMethod?',
        a: 'Yes. irm is a built-in alias. Scripts are easier to read with the full name, and interactive use is quicker with the alias.',
      },
      {
        q: 'Does irm run the code it downloads?',
        a: 'No. It returns the response. Something else must run it, such as iex in a pipeline, which is why the pull line has two parts.',
      },
      {
        q: 'Why does irm return an object for one site and text for another?',
        a: 'The response type decides the result. A JSON reply becomes an object, and a plain text reply stays a string.',
      },
    ],
    related: [
      'what-is-invoke-expression',
      'what-is-execution-policy',
      'share-files-to-powershell',
      'download-file-with-powershell-irm',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-invoke-expression',
    title: 'What is Invoke-Expression (iex) in PowerShell?',
    seoTitle: 'What is Invoke-Expression (iex) in PowerShell?',
    description:
      'Invoke-Expression, short name iex, runs a string as PowerShell code in the current session. How it works, why it is risky, and safe alternatives.',
    group: 'Glossary',
    answer:
      'Invoke-Expression, short name iex, takes a string and runs it as PowerShell code in the current session. It can run anything the string contains, with the rights of the user. Termlink uses iex at the end of the PowerShell pull line to run the script that writes a drop into the folder, so read a script before you pipe it in.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'PowerShell normally reads commands as you type them or from a file. Invoke-Expression reads a string instead, parses it as PowerShell, and runs the result in the current scope. Variables it sets stay available afterwards, and the commands can change files, environment variables and network settings.',
          },
          {
            p: 'It accepts input from the pipeline, so a string that comes out of irm can go straight into iex. That is the pattern behind the one-line pull command.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            code: "iex 'Get-Date'",
            label: 'Runs a string as a command',
          },
          {
            code: "$code = 'Write-Output hello'\niex $code",
            label: 'Runs a string held in a variable',
          },
          {
            code: "'Write-Output checked' | iex",
            label: 'Runs the string from the pipeline',
          },
        ],
      },
      {
        heading: 'Why it needs care',
        body: [
          {
            p: 'iex runs whatever text it receives. If the text came from a stranger, it can delete files or send data. The risk is the same as running a script you did not read. The command does not check the content before it runs.',
          },
          {
            ul: [
              'Read the text before you run it. Save it to a file, open the file, then run it with a path.',
              'Avoid iex on text built from user input, because an attacker can change what runs.',
              'Prefer a named script file in a known folder, which you can review and sign.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Invoke-RestMethod, short name irm: fetches the text that iex runs in a pull command.',
              'Execution policy: controls whether PowerShell runs script files. It does not apply to text passed to iex in the same way, and it is not a security boundary.',
              'Pipeline: passes output from one command to the next, which is how the text reaches iex.',
            ],
          },
        ],
      },
      {
        heading: 'Safer habits',
        body: [{ p: 'Save the text to a file and open it before you run it, then call the file by its path. Name the file so you remember where it came from. If a script must come from a pipeline, keep the pipeline short and read the text in a separate step first. These habits cost a few seconds and turn an opaque one-liner into something you have reviewed.' }],
      },
      {
        heading: 'Where iex appears in practice',
        body: [
          { p: 'Invoke-Expression is most often seen in installer lines and in older scripts that build a command as a string. When you find iex in a script you did not write, search for where its input comes from. If the input is a fixed string in the file, the risk is small; if it includes data from a file, a web request or a user, the risk is larger and the script needs a review.' },
          { p: 'A safer replacement for building a command as a string is the call operator with a script block, or passing the parts as separate arguments. Both keep PowerShell from parsing the text again, which removes an entire class of quoting bugs.' },
        ],
      },
      {
        heading: 'Test the text before you run it',
        body: [{ p: 'A safe habit is to print the text that iex would run, before you run it. Assign the text to a variable and write it to the screen, then run it once you have read it. This costs one line, and it shows any unexpected command, such as a call that deletes files or changes settings. The same habit is useful for any script that builds commands from data, because a single odd character can change the meaning of the whole line.' }],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink pull line sends the script from the drop address into iex. The script is short, it writes files into the current folder, and it does not run the files the drop holds. If you want to read it first, use the download guide to save and inspect it.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell, in the folder that should receive the files',
      },
    ],
    faqs: [
      {
        q: 'Is iex the same as running a script file?',
        a: 'No. A script file is a saved file you run by path. iex runs a string that may come from anywhere, so the file review step is missing unless you add it.',
      },
      {
        q: 'Why do people warn against iex?',
        a: 'Because it runs text without showing it first. Reading the text, or saving it to a file before running it, removes most of the risk.',
      },
      {
        q: 'Does Invoke-Expression need administrator rights?',
        a: 'No. It runs with your user rights. Commands that change system settings need administrator rights on their own.',
      },
    ],
    related: [
      'what-is-invoke-restmethod',
      'is-curl-pipe-sh-safe',
      'what-is-execution-policy',
      'download-file-with-powershell-irm',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-curl-pipe-sh',
    title: 'What is curl piped to sh, and is it safe?',
    seoTitle: 'What is curl piped to sh, and is it safe?',
    description:
      'curl piped to sh downloads a script and runs it in one step. Learn what each part does, how partial downloads fail, and the safer way to check first.',
    group: 'Glossary',
    answer:
      'Piping curl into sh means curl downloads a script and writes it to the pipe, and sh reads it and runs it. The pattern is common in install instructions. It runs code you have not read, and a dropped connection can run a partial script. Termlink uses the same pattern for the macOS and Linux pull, so save and read the script first when you do not know the source.',
    sections: [
      {
        heading: 'How each part works',
        body: [
          {
            p: 'curl is a command that transfers data over HTTP and other protocols. With no output option, it prints the response to standard output. The pipe symbol connects that output to the standard input of sh, the POSIX shell, which reads commands from its input and runs them.',
          },
          {
            ul: [
              '-s makes curl silent, so no progress bar is mixed into the script.',
              '-L tells curl to follow redirects, which many download links use.',
              '-f makes curl fail on server errors instead of sending an error page to the shell. Without it, an HTML error page could be run as commands.',
            ],
          },
        ],
      },
      {
        heading: 'Why it needs care',
        body: [
          {
            p: 'The shell runs the script as it arrives, so the code runs before the download is complete in some cases. A network drop can leave a half-written command at the end, which can do something unexpected. The shell also runs whatever the server sends, even if the content changed since the last time you looked.',
          },
          {
            p: 'A safer pattern saves the script, reads it, then runs it. The extra step costs a few seconds and shows what the script will do before it does it.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            code: 'curl -fsSL https://example.com/install.sh -o install.sh\nless install.sh\nsh install.sh',
            label: 'Save, read, then run',
          },
          {
            code: 'curl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh',
            label: 'The one-line form, for a drop you trust',
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Shebang: the first line of a script that names its interpreter. A piped script is passed to sh directly, so the shebang is not used.',
              'Invoke-Expression: the PowerShell counterpart, which runs text from a pipeline.',
              'Checksum: a value that lets you confirm a downloaded file matches the one the author published.',
            ],
          },
        ],
      },
      {
        heading: 'How to check a script first',
        body: [{ p: 'Download the script with -o, open it in an editor or with less, and look for commands that delete files, change system settings or send data to an address you do not know. Check that the script matches the instructions on the page you got it from. Only then run it with sh followed by the file name. If the page publishes a checksum, compare the checksum of your file with the one published before you run it.' }],
      },
      {
        heading: 'Why shells read piped input as they go',
        body: [
          { p: 'A POSIX shell reads its standard input in chunks and runs each complete command as it finishes reading it. That means a long script can start running before the download ends. Wrapping the script in a function and calling it on the last line is a common defence, because a truncated download stops before the call and runs nothing.' },
          { p: 'The pattern is not limited to install scripts. Any tool that fetches text and feeds it to a shell, interpreter or package manager carries the same risk. The check is the same in each case: know the source, read the text, and prefer a pinned version or a checksum to a moving address.' },
        ],
      },
      {
        heading: 'Use a checksum for repeatable installs',
        body: [{ p: 'When a script must be run more than once, a checksum is the simplest way to confirm that the file has not changed. Save the file, compute its SHA-256 hash with sha256sum on Linux or shasum -a 256 on macOS, and compare the value with the one the author published. If the values differ, do not run the file, and ask the author which version is correct. Pin the checksum in your own notes, so later runs can check the same file.' }],
      },
    ],
    withTermlink: [
      {
        p: 'The macOS and Linux pull for a drop is a curl pipe into sh. The script writes the drop into the current folder and does not run the files it contains. For a drop from someone you do not know, download the script to a file and read it before you run it.',
      },
      {
        code: 'curl -sL {origin}/<code>/sh -o pull.sh\nless pull.sh\nsh pull.sh',
        label: 'Save and read the pull script first',
      },
    ],
    faqs: [
      {
        q: 'Is curl piped to sh always dangerous?',
        a: 'Not always. The risk depends on the source and on whether you read the script. A script from a source you trust still deserves a read before you run it.',
      },
      {
        q: 'Why use -f with curl?',
        a: 'It makes curl fail on an HTTP error, so an error page is not piped to the shell as if it were a script.',
      },
      {
        q: 'Can I run the pull without reading the script?',
        a: 'Yes, if you accept the risk. The safer route is to save the script with -o, open it, and run it from the file.',
      },
    ],
    related: [
      'is-curl-pipe-sh-safe',
      'what-is-invoke-expression',
      'what-is-a-shebang',
      'curl-file-sharing-from-terminal',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-execution-policy',
    title: 'What is the PowerShell execution policy?',
    seoTitle: 'What is the PowerShell execution policy?',
    description:
      'The PowerShell execution policy decides which script files can run. Learn the policy names, how to check them, and why it is not a security boundary.',
    group: 'Glossary',
    answer:
      'The execution policy is a PowerShell setting that controls whether script files, such as .ps1 files, can run and whether they must be signed. It is set per scope, such as the current process or the current user. Microsoft describes it as a safety feature that helps prevent accidental script runs, not as a security boundary, so it does not stop a determined user.',
    sections: [
      {
        heading: 'The policy names',
        body: [
          {
            ul: [
              'Restricted: no script files run. Commands you type still work. Windows client editions use this by default.',
              'AllSigned: scripts run only when a trusted publisher has signed them.',
              'RemoteSigned: local scripts run, and scripts downloaded from the internet must be signed. Windows Server uses this by default.',
              'Unrestricted: scripts run, and you are warned before running a file downloaded from the internet.',
              'Bypass: nothing is blocked and nothing is warned. It is meant for tools that run inside another application.',
              'Undefined: no value is set at that scope, so a higher scope decides.',
            ],
          },
          {
            p: 'The defaults can differ between Windows versions and between client and server editions, so check the value on the machine you use.',
          },
        ],
      },
      {
        heading: 'Check and change it',
        body: [
          {
            code: 'Get-ExecutionPolicy -List',
            label: 'Show the policy for each scope',
          },
          {
            code: 'Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned',
            label: 'Change the policy for your user only',
          },
          {
            p: 'The CurrentUser scope does not need administrator rights and does not affect other users of the machine. A machine-wide change, with -Scope LocalMachine, needs administrator rights and affects everyone on the computer.',
          },
        ],
      },
      {
        heading: 'Why it is not a security boundary',
        body: [
          {
            p: 'A user who can change the policy can also run a script in another way, such as pasting the code into the console. So the policy helps prevent accidents, but it is not a lock. For real protection, use code signing, trusted sources and the operating system permissions.',
          },
          {
            p: 'When you are asked to change the policy to run a pull command, read the change first. Choose the narrowest scope that works, and set it back when the work is finished.',
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Invoke-Expression, short name iex: runs text without a script file, so it is not controlled in the same way.',
              'Code signing: attaches a publisher certificate to a script, which AllSigned checks.',
              'Mark of the Web: a marker that Windows attaches to files downloaded from the internet, which RemoteSigned and Unrestricted check.',
            ],
          },
        ],
      },
      {
        heading: 'Scope and reset',
        body: [{ p: 'Set the policy at the narrowest scope that works, usually CurrentUser, and reset it after the task. Use Get-ExecutionPolicy -List to record the original values before you change them, so you know what to restore. A change at the Process scope lasts only for the current window, which is the least lasting option. Note the change in your own notes, because a forgotten policy change is easy to miss on a shared machine.' }],
      },
      {
        heading: 'Group Policy and managed machines',
        body: [
          { p: 'On a company or school machine, the execution policy may be set by Group Policy, and the setting shows as managed in the output of Get-ExecutionPolicy -List. A value set by policy cannot be changed with Set-ExecutionPolicy, and trying to work around it is a policy violation. Ask the IT team for an exception that covers the script you need.' },
          { p: 'On a personal machine, the same command works without administrator rights for the CurrentUser scope. Keep a note of the value before you change it, and restore it when you finish. A change made for one task that is never reverted becomes a surprise for the next task.' },
        ],
      },
      {
        heading: 'Use signing for scripts you share',
        body: [{ p: 'A script you share with a team can be signed, which lets the AllSigned policy accept it. Signing needs a code signing certificate, which a company usually provides, and it adds a step to each change. For a small team, a clear README and a short setup script are often enough. Signing is worth the effort when a script runs on many machines or when the team cannot rely on each member reading the code before they run it.' }],
      },
    ],
    withTermlink: [
      {
        p: 'The PowerShell pull line runs a script that comes from a drop. If the policy blocks that, the command fails with a message about running scripts being disabled. Check the policy, and change it only for your user if you trust the source. The fix guide shows the exact steps.',
      },
      {
        code: 'Get-ExecutionPolicy -List\nirm {origin}/<code> | iex',
        label: 'PowerShell, after checking the policy',
      },
    ],
    faqs: [
      {
        q: 'Why is the execution policy blocking my script?',
        a: 'The policy for your scope is Restricted or AllSigned. Check with Get-ExecutionPolicy -List to see which scope sets it.',
      },
      {
        q: 'Is it safe to set the policy to Bypass?',
        a: 'It removes the check entirely. Prefer RemoteSigned for your user, and reset the policy when you are done.',
      },
      {
        q: 'Does the policy apply to iex?',
        a: 'Not in the same way. Invoke-Expression runs text, not a script file, so the policy is not the control that decides whether that text runs.',
      },
    ],
    related: [
      'what-is-invoke-expression',
      'fix-running-scripts-is-disabled-on-this-system',
      'what-is-invoke-restmethod',
      'share-python-script-with-requirements',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-base64',
    title: 'What is Base64 encoding and when is it used?',
    seoTitle: 'What is Base64 encoding and when is it used?',
    description:
      'Base64 turns binary data into plain ASCII text using 64 characters. Learn how it works, why it grows data by a third, and how to encode and decode it.',
    group: 'Glossary',
    answer:
      'Base64 is an encoding that represents binary data with 64 printable ASCII characters, so the data can travel through systems that handle only text. Every three bytes become four characters, which makes the encoded text about 33 percent larger. It is an encoding, not encryption, so anyone can decode it.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'Base64 reads the input in groups of three bytes, which is 24 bits. It splits those 24 bits into four groups of six bits, and each six-bit value selects one character from the set A to Z, a to z, 0 to 9, plus and slash. When the input length is not a multiple of three, the output ends with one or two equals signs as padding.',
          },
          {
            p: 'Because the output uses only letters, digits and two symbols, it passes through text-only channels such as email bodies, JSON strings and command lines. It also explains why a Base64 string looks random. The pattern in the original data is hidden, not removed.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            code: "[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('hello'))",
            label: 'PowerShell, encode the text hello',
          },
          {
            code: "[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('aGVsbG8='))",
            label: 'PowerShell, decode it again',
          },
          {
            code: 'printf hello | base64',
            label: 'macOS and Linux, encode',
          },
          {
            code: 'echo aGVsbG8= | base64 --decode',
            label: 'Linux, decode (macOS older versions use -D)',
          },
        ],
      },
      {
        heading: 'Where you meet it',
        body: [
          {
            ul: [
              'Email attachments in the MIME format, which encode binary files as Base64 text.',
              'Data URLs in web pages, which embed a small image as Base64 inside an attribute.',
              'Credentials in HTTP Basic authentication, where the username and password are Base64 encoded. That is not protection, because the value decodes at once.',
              'PowerShell encoded commands, which pass a command as Base64 on the command line.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'UTF-8: the text encoding that turns characters into bytes before Base64 is applied.',
              'Encryption: hides data with a key. Base64 does not, and a Base64 value should never be treated as a secret.',
              'Checksum: a short value that confirms a file was not changed in transit.',
            ],
          },
        ],
      },
      {
        heading: 'Base64 in practice',
        body: [{ p: 'Base64 appears most often when a binary value must sit inside a text field. A JSON body cannot hold raw bytes, so the sender encodes them first and the receiver decodes them before use. Check the length of the encoded value to estimate the size of the original, since each four characters hold three bytes. When the decoded output looks like garbage, the value may not be Base64 at all, or it may be a binary file that a text tool misread.' }],
      },
      {
        heading: 'Base64 in email and the web',
        body: [
          { p: 'Email clients use Base64 to carry attachments in a text-only message format, which is why a message source shows long blocks of letters and digits. Web pages use it for small inline images, in data URLs, so a single file needs no extra request. Each use trades size for convenience, and the encoded form is a third larger than the original.' },
          { p: 'When you decode Base64 from an unknown source, treat the output as untrusted data. The decoded bytes may be a file, a script or a payload, and nothing about the encoding checks them. Save the output to a file, look at the type, and only then open or run it.' },
        ],
      },
      {
        heading: 'Check the size before you encode',
        body: [{ p: 'Encoding a large file as Base64 makes the text a third larger and can exceed the size limit of a text field. Check the size of the original file first, and compare it with the limit of the destination. If the encoded value is too large, send the file another way, or send a smaller version. A file that fits a limit before encoding may not fit after, so measure the encoded length, not the original length. Keep in mind that Base64 output has no line breaks in most modern commands, but some tools insert a line break every 76 characters. The PowerShell and OpenSSL forms differ on this point, and a decoder that expects one form may fail on the other. Check the output of the tool you use before you paste it into a field that expects one long line.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink sends text files as UTF-8 text, so Base64 is not needed for a drop. It is useful when you have to put binary data into a text field, such as a JSON body. Remember that the encoded form is not private, and a drop is readable by anyone with its code.',
      },
      {
        code: "[Convert]::ToBase64String([IO.File]::ReadAllBytes('.\\logo.png'))",
        label: 'PowerShell, encode a file for a text-only field',
      },
    ],
    faqs: [
      {
        q: 'Is Base64 a form of encryption?',
        a: 'No. It is an encoding, and anyone can decode it with a standard tool. Use encryption when data must stay private.',
      },
      {
        q: 'Why does a Base64 string end with equals signs?',
        a: 'They are padding. They make the length a multiple of four characters, and decoders use them to know how many bytes the last group holds.',
      },
      {
        q: 'Why is Base64 bigger than the original?',
        a: 'Each group of three bytes becomes four characters, so the output is about a third larger, plus a little for line breaks if the tool adds them.',
      },
    ],
    related: [
      'what-is-utf-8',
      'what-is-a-passkey',
      'what-is-invoke-restmethod',
      'share-text-online-no-sign-up',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-utf-8',
    title: 'What is UTF-8 and why does it matter for code files?',
    seoTitle: 'What is UTF-8 and why does it matter for code?',
    description:
      'UTF-8 is the text encoding that stores Unicode characters in one to four bytes. Learn why code files need it, how to check it, and what breaks without it.',
    group: 'Glossary',
    answer:
      'UTF-8 is a text encoding that represents every Unicode character as a sequence of one to four bytes. It is backward compatible with ASCII, so plain English text is identical in both. Termlink accepts only valid UTF-8 text with no NUL bytes, so a file saved in another encoding, or a binary file, is rejected with a message.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'Unicode assigns a number to each character. UTF-8 stores those numbers in a variable number of bytes. Characters from ASCII, such as the letters and digits used in code, take one byte. Accented letters take two bytes, most common symbols take three, and some emoji take four.',
          },
          {
            p: 'Because the first 128 values match ASCII, a file that uses only those characters looks the same in every tool. Problems start when a file uses a non-ASCII character and the reader expects a different encoding, such as Windows-1252 or UTF-16.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            code: "[Text.Encoding]::UTF8.GetBytes('é').Length",
            label: 'PowerShell, prints 2 because é takes two bytes',
          },
          {
            code: "printf 'é' | od -An -tx1",
            label: 'macOS and Linux, shows the bytes c3 a9',
          },
          {
            code: 'file -i notes.txt',
            label: 'Linux, guesses the encoding of a file',
          },
        ],
      },
      {
        heading: 'What breaks',
        body: [
          {
            ul: [
              'Mojibake: text such as Ã© appears when UTF-8 bytes are read as Windows-1252.',
              'Byte order mark: some editors add three bytes at the start of a file. Some tools show them as a stray character, and a script can fail with an unexpected token.',
              'UTF-16 files: Windows PowerShell 5.1 writes some files as UTF-16 by default, which a text-only channel may reject.',
              'Binary data: a file with a NUL byte is not text, so it cannot be a source file for a drop.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Unicode: the character set that gives each character a code point.',
              'ASCII: the original seven-bit set that UTF-8 keeps for the first 128 characters.',
              'Base64: an encoding for binary data, which uses ASCII characters.',
              'CRLF and LF: line endings, which are separate from the character encoding.',
            ],
          },
        ],
      },
      {
        heading: 'Check and fix a file',
        body: [{ p: 'Check a file before you create a drop by opening it in an editor that shows the encoding in its status bar. Save it as UTF-8 without a byte order mark. On Linux and macOS, the file command reports the encoding it detects, and iconv converts between encodings when a file uses another one. A file that shows as binary in the editor usually contains a NUL byte, which means it cannot be a source file in a text drop.' }],
      },
      {
        heading: 'Encodings in editors and terminals',
        body: [
          { p: 'Most modern editors save UTF-8 by default, but older Windows tools may save text in the system code page. The setting appears in the status bar or the save dialog, and changing it is a one-step fix. A terminal can also show garbled text when its own encoding setting does not match the file, which is a display problem rather than a file problem.' },
          { p: 'Set the encoding of your terminal to UTF-8 when you work with a file that contains non-English text. On Windows, the chcp 65001 command changes the console code page for the current session, and PowerShell has its own output encoding setting. Check both before you decide that a file is broken.' },
        ],
      },
      {
        heading: 'Common byte patterns',
        body: [{ p: 'Some byte patterns are easy to spot in a hex dump. The byte sequence EF BB BF at the start of a file is a byte order mark, and a file that starts with FF FE or FE FF is UTF-16 with a byte order mark. A file with bytes in the range 80 to BF in the wrong places is often Windows-1252 text read as UTF-8. Knowing these patterns helps you decide whether a problem is in the file or in the program that reads it.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink accepts files only when they are valid UTF-8 with no NUL bytes. Save source files as UTF-8 without a byte order mark in your editor. A file that fails the check is rejected with a clear message, so you can fix the encoding and create the drop again.',
      },
      {
        code: 'irm {origin}/<code> | iex',
        label: 'PowerShell, after the files are saved as UTF-8',
      },
    ],
    faqs: [
      {
        q: 'Why does Termlink reject my file?',
        a: 'Either it is not valid UTF-8, or it contains a NUL byte, which usually means the file is binary. Re-save it as UTF-8 or check that the file is text.',
      },
      {
        q: 'Should I use a byte order mark?',
        a: 'For source code, no. Most tools handle UTF-8 without one, and a byte order mark can cause errors in shells and some compilers.',
      },
      {
        q: 'Is UTF-8 the same as Unicode?',
        a: 'No. Unicode is the character set. UTF-8 is one way to store Unicode characters as bytes.',
      },
    ],
    related: [
      'what-is-crlf-vs-lf',
      'what-is-base64',
      'share-html-css-js-website',
      'share-code-from-phone-to-computer',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-a-passkey',
    title: 'What is a passkey, and how does Termlink use one?',
    seoTitle: 'What is a passkey, and how does Termlink use one?',
    description:
      'A passkey is a passwordless sign-in credential based on WebAuthn public keys. Learn how it works and how Termlink uses passkeys for optional accounts.',
    group: 'Glossary',
    answer:
      'A passkey is a sign-in credential that replaces a password. The site stores a public key, and your device or password manager keeps the matching private key, which never leaves it. Signing in proves you hold the private key, without sending a shared secret. Termlink uses passkeys for optional accounts, so there are no passwords and no email addresses to store.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'When you create a passkey, your device generates a key pair. The public key goes to the website, and the private key stays in the device or the password manager that created it. The browser uses the WebAuthn standard, which lets the website ask for a signature over a random challenge.',
          },
          {
            p: 'A passkey is bound to the website address it was created for. A fake site at a different address cannot use it, which is why passkeys resist phishing better than a typed password.',
          },
        ],
      },
      {
        heading: 'Check whether a browser supports them',
        body: [
          {
            p: 'Most current browsers support passkeys. You can check the browser API from the developer console, which is a quick way to see whether a page can use them.',
          },
          {
            code: "typeof window.PublicKeyCredential",
            label: 'Browser console, prints function when the API exists',
          },
          {
            p: 'A result of undefined means the browser does not expose the API, so use a current browser or a device with a passkey provider.',
          },
        ],
      },
      {
        heading: 'How Termlink uses passkeys',
        body: [
          {
            p: 'Anyone can create a drop without an account, as a guest. Signing in with a passkey is optional and gives a larger limit and a longer lifetime for drops, with no password to remember. Termlink stores the public key and a credential identifier, not a password or an email address.',
          },
          {
            p: 'Losing the device does not lose the account, if the passkey is synced by your password manager. Check what your passkey provider does before you rely on it.',
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'WebAuthn: the browser API for public-key sign-in, which passkeys use.',
              'Public key cryptography: the method where a key pair proves identity without sharing a secret.',
              'Password manager: a service that can store and sync passkeys across devices.',
            ],
          },
        ],
      },
      {
        heading: 'Passkeys and sharing',
        body: [{ p: 'A passkey lets you sign in to a site, and it does not give anyone else access to your drops. Sharing a drop means sharing its code, which anyone can use until the drop expires. Keep the code private if the files are private, and remember that a signed-in drop is still readable with its code. A passkey protects the account, not the content of a drop that someone has already pulled.' }],
      },
      {
        heading: 'Passkeys compared with passwords',
        body: [
          { p: 'A password is a shared secret, and the site stores a version of it that can be stolen in a breach. A passkey stores only a public key on the site, so a breach exposes nothing that can sign in. The sign-in itself is a signature over a challenge, which a phishing page cannot reuse on the real site.' },
          { p: 'Passkeys still need a recovery plan. Use a password manager that syncs them, keep a second device signed in, and check what your provider does when you lose a device. A passkey is safer than a password, but it is only as recoverable as the place it is stored.' },
        ],
      },
      {
        heading: 'What a site stores',
        body: [{ p: 'A site that supports passkeys stores the public key, a credential identifier and a sign counter, which helps detect a cloned device. None of these values can sign in on their own, because the signature needs the private key. Losing the stored values does not expose a secret, which is one reason passkeys reduce the cost of a data breach. Ask any service you use what it stores, and prefer one that stores only what it needs to verify a sign-in.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink does not ask for a password, an email address or a third-party login. A signed-in passkey lets you keep drops for longer and raises the size limits. Guest drops work without it, and the pull commands are the same for both.',
      },
    ],
    faqs: [
      {
        q: 'Is a passkey the same as a password?',
        a: 'No. A password is a shared secret you type. A passkey is a private key that stays on your device, and the site checks a signature.',
      },
      {
        q: 'What happens if I lose my device?',
        a: 'If your password manager syncs the passkey, you can sign in from another device. Without a sync, you may need another way in, so check your provider.',
      },
      {
        q: 'Do I need a passkey to share files?',
        a: 'No. Guest drops need no sign-in. A passkey is only for the optional account features.',
      },
    ],
    related: [
      'what-is-base64',
      'share-config-files-and-dotfiles-safely',
      'what-is-utf-8',
      'share-text-online-no-sign-up',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-a-markdown-code-fence',
    title: 'What is a Markdown code fence?',
    seoTitle: 'What is a Markdown code fence?',
    description:
      'A Markdown code fence is a block marked with three backticks that keeps code intact. Learn the syntax, language tags, and how Termlink uses fences.',
    group: 'Glossary',
    answer:
      'A Markdown code fence is a block that starts and ends with a line of three backticks, and it shows the text inside it unchanged, without formatting. You can add a language name after the opening backticks, such as python, to hint at syntax highlighting. Termlink wraps each file in a fence in the Markdown output, so an AI agent or a chat tool can read the file with its exact content.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'Markdown normally turns asterisks into emphasis and hash signs into headings. A code fence turns that off for the text between the fence lines, so code keeps its characters and its spacing. Most renderers display the block in a monospaced font with a background.',
          },
          {
            p: 'The closing fence must use the same character and at least as many of them as the opening one. A file that itself contains three backticks needs a longer fence, such as four backticks, to keep the outer block from ending early.',
          },
        ],
      },
      {
        heading: 'Example',
        body: [
          {
            code: '```python\nprint("hello")\n```',
            label: 'Markdown source, a fenced Python block',
          },
          {
            code: '````markdown\n```js\nconsole.log(1)\n```\n````',
            label: 'A fence that contains another fence',
          },
          {
            code: 'Get-Content .\\notes.md | Select-Object -First 5',
            label: 'PowerShell, show the first lines of a Markdown file',
          },
        ],
      },
      {
        heading: 'Why a fence matters for files',
        body: [
          {
            p: 'When you paste a file into a chat or a document, a fence keeps the layout intact and shows where the file starts and ends. If the content is not fenced, the renderer may treat a line that starts with a hash as a heading, and that changes what the reader sees.',
          },
          {
            ul: [
              'Use the language name that matches the file, so highlighting is correct.',
              'Use a longer fence when the content has backtick lines.',
              'Keep the file name above the fence, so the reader knows which file it came from.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Inline code: a span in single backticks, used for a command or a name inside a sentence.',
              'Markdown: the lightweight text format that defines fences.',
              'Syntax highlighting: colors that a renderer applies based on the language tag.',
            ],
          },
        ],
      },
      {
        heading: 'Nested fences',
        body: [{ p: 'When a fence must hold another fence, the outer fence needs more backticks than the inner one. Four backticks outside and three inside is the common pattern. Some renderers also accept tildes for the outer fence, which is useful when the content uses backticks on many lines. Test the result in the tool you will paste into, since a few older chat interfaces handle nested fences differently from documentation renderers.' }],
      },
      {
        heading: 'Fences in documents and chat',
        body: [
          { p: 'Documentation sites, chat tools and code review tools all render fences, but they differ in details such as the highlighting language names they accept. The safe choice is a common name such as python, javascript, powershell, bash or markdown. An unknown name still shows the text, just without colors.' },
          { p: 'When you write a file into a Markdown document, keep the content exact. Do not indent the fence inside a list unless the renderer expects it, because the indentation becomes part of the code. A fence with no indentation at the start of a line is the most portable form.' },
        ],
      },
      {
        heading: 'Check the rendered result',
        body: [{ p: 'After you paste a fenced block into a document, look at the rendered result, not only the source. Check that the block starts and ends where you expect, that the language highlighting matches the file, and that no line of the code was turned into formatting. If a line is missing or moved, a backtick inside the content is the usual cause, and a longer outer fence fixes it. Pick the fence length before you paste, not after. A fence of three backticks is enough for most code, and a fence of four backticks covers content that contains three. Counting the longest run of backticks in the content takes a second and removes the most common formatting error when a file is embedded in a chat or a document.' }],
      },
    ],
    withTermlink: [
      {
        p: 'The Markdown form of a drop is one file with each source file in its own fenced block, labeled with its path. An AI agent or a chat assistant can read it in one request. Termlink fences the content for you, so you do not have to add the backticks by hand.',
      },
      {
        code: 'curl -sL {origin}/<code>/md -o drop.md',
        label: 'macOS and Linux, save the Markdown form',
      },
    ],
    faqs: [
      {
        q: 'Why does my code block look broken in the chat?',
        a: 'The fence is probably closed early by a line of backticks inside the content. Use a longer fence on the outside.',
      },
      {
        q: 'Do I have to name a language in the fence?',
        a: 'No. A fence without a language still shows the text unchanged. The name only improves the highlighting.',
      },
      {
        q: 'Are tildes also a fence?',
        a: 'Yes. Markdown also accepts three tildes, but three backticks are more common, so use them unless a tool asks for tildes.',
      },
    ],
    related: [
      'ai-context-bundle-markdown',
      'share-files-with-ai-coding-agents',
      'send-multiple-files-to-chatgpt-or-claude',
      'what-is-utf-8',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-a-shebang',
    title: 'What is a shebang line in a script?',
    seoTitle: 'What is a shebang line in a script?',
    description:
      'A shebang is the #! line at the top of a script that names its interpreter. Learn how it works on macOS and Linux, and why Windows ignores it.',
    group: 'Glossary',
    answer:
      'A shebang is the first line of a script that starts with the characters #! followed by the path to an interpreter, such as #!/usr/bin/env python3. On macOS and Linux, the system reads that line when you run the file directly and starts the named interpreter with the file. Windows does not use it, so the file extension and the program associated with it decide what runs.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'When you run an executable file, the kernel checks its first two bytes. If they are #!, the kernel runs the program named after them and passes the script path as an argument. The script must also have the execute permission for you to run it by path.',
          },
          {
            p: 'Using /usr/bin/env in the shebang finds the interpreter on the PATH, which helps when Python or Node is installed in different places on different machines.',
          },
        ],
      },
      {
        heading: 'Example commands',
        body: [
          {
            code: '#!/usr/bin/env python3\nprint("hello from a script")',
            label: 'A Python script with a shebang',
          },
          {
            code: 'chmod +x hello.py\n./hello.py',
            label: 'macOS and Linux, make it executable and run it',
          },
          {
            code: 'head -n 1 hello.py',
            label: 'Show the first line, which holds the shebang',
          },
          {
            code: 'python hello.py',
            label: 'Windows, run by the interpreter directly',
          },
        ],
      },
      {
        heading: 'Pitfalls',
        body: [
          {
            ul: [
              'Wrong path: a shebang that points to /usr/bin/python fails on a system where Python is elsewhere. The env form is usually safer.',
              'CRLF endings: a shebang saved with Windows line endings points to a program named with a carriage return, which fails with a bad interpreter error. Save the file with LF endings.',
              'Piped scripts: when you run curl piped into sh, the shell runs the text directly, so the shebang is not read. Run the file by path when you want the shebang to apply.',
              'Byte order mark: a file with a byte order mark at the start may not begin with #! as the kernel expects.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Interpreter: the program that runs the script, such as sh, bash, python or node.',
              'Execute permission: the file mode bit that lets you run a file by its path.',
              'CRLF and LF: line endings that decide whether the shebang line is read correctly.',
            ],
          },
        ],
      },
      {
        heading: 'Make a script portable',
        body: [{ p: 'To keep one script usable across machines, use the env form of the shebang, keep the file in LF, and set the execute bit only for scripts you run by path. Document the interpreter version in the README. If a script needs a specific Python version, check the version in the first lines of the script itself, so a mismatch fails early with a clear message instead of an obscure error later.' }],
      },
      {
        heading: 'Shebangs and portable scripts',
        body: [
          { p: 'A shebang that names /bin/sh asks for the POSIX shell, which exists on nearly every macOS and Linux system. A shebang that names bash assumes the GNU or macOS bash is installed, which is not true on every minimal image. For scripts that must run everywhere, write plain POSIX shell and use the sh form.' },
          { p: 'On Windows, the shebang is still useful as documentation. A reader sees which interpreter the author expected, and Git for Windows can use the line when it runs a script through its bundled shell. Keep it accurate, because a wrong interpreter name misleads the next reader even when Windows ignores it.' },
        ],
      },
      {
        heading: 'Read the first line first',
        body: [{ p: 'When you inherit a script, read its first line before you read the rest. The shebang tells you which interpreter the author expected, and it sets the baseline for the rest of the file. A shebang that names an interpreter you do not have is a quick signal that you need to install it, or that the script was written for a different system. Reading the first line also shows whether the file is a script or a binary, since binary files do not start with the characters #!.' }],
      },
    ],
    withTermlink: [
      {
        p: 'A Termlink drop holds text, so a script with a shebang goes through unchanged. The file mode bit is not part of a drop, so after the pull you may need chmod +x on macOS or Linux. The pull itself runs its script through sh, which ignores the shebang of the pulled file.',
      },
      {
        code: 'chmod +x hello.sh\n./hello.sh',
        label: 'macOS and Linux, after the pull',
      },
    ],
    faqs: [
      {
        q: 'Why does my script say bad interpreter?',
        a: 'Usually the line endings are CRLF. Convert the file to LF, and check that the interpreter path is correct.',
      },
      {
        q: 'Does Windows use the shebang?',
        a: 'Not for choosing the program. Windows uses the file extension and its registered program, so run the script with the interpreter named in the README.',
      },
      {
        q: 'Do I need a shebang for a script that I run with python?',
        a: 'No. A shebang only matters when you run the file by its path on macOS or Linux.',
      },
    ],
    related: [
      'what-is-curl-pipe-sh',
      'what-is-crlf-vs-lf',
      'is-curl-pipe-sh-safe',
      'share-setup-scripts-with-a-team',
    ],
    published: '2026-12-18',
  },
  {
    slug: 'what-is-crlf-vs-lf',
    title: 'What is the difference between CRLF and LF line endings?',
    seoTitle: 'CRLF vs LF line endings explained',
    description:
      'CRLF and LF are the two line-ending styles in text files. Learn why Windows and Unix differ, what breaks, and how to check and convert a file.',
    group: 'Glossary',
    answer:
      'CRLF is a line ending made of two characters, carriage return and line feed, which Windows uses. LF is a single line feed character, which macOS, Linux and most modern editors use. The two look the same on screen, but a Unix shell can fail on a script that ends each line with a carriage return. Keep scripts and config files consistent with the system that runs them.',
    sections: [
      {
        heading: 'How it works',
        body: [
          {
            p: 'Early teletypes needed two steps to start a new line: move the print head back, which is a carriage return, then advance the paper, which is a line feed. Windows kept both characters, so each line ends with the two bytes 0D 0A. Unix systems kept only the line feed, byte 0A.',
          },
          {
            p: 'Most programs read both, so the difference is often invisible. It shows up in shell scripts, in make files, and in strict parsers, which treat the carriage return as part of the last word of the line.',
          },
        ],
      },
      {
        heading: 'Check and convert',
        body: [
          {
            code: "grep -c $'\\r' setup.sh",
            label: 'macOS and Linux, count lines with a carriage return',
          },
          {
            code: 'sed -i "s/\\r$//" setup.sh',
            label: 'Linux, remove the carriage returns (GNU sed)',
          },
          {
            code: "$t = [IO.File]::ReadAllText('setup.sh')\n[IO.File]::WriteAllText('setup.sh', $t.Replace(\"`r`n\", \"`n\"))",
            label: 'PowerShell, convert CRLF to LF without a byte order mark',
          },
        ],
      },
      {
        heading: 'What breaks',
        body: [
          {
            ul: [
              'A shell script with CRLF endings fails with an error like /bin/bash^M: bad interpreter, because the path includes the carriage return.',
              'A Makefile can fail with a missing separator error, because recipe lines and their tabs are read differently.',
              'A config file that a tool reads line by line may keep the carriage return in the value, so a key looks wrong.',
              'Git can show every line as changed when line endings differ between machines.',
            ],
          },
        ],
      },
      {
        heading: 'Related terms',
        body: [
          {
            ul: [
              'Shebang: the first line of a script. A CRLF ending on it breaks the interpreter path.',
              'UTF-8: the character encoding that is separate from the line ending choice.',
              'Git autocrlf: a Git setting that converts line endings when files move between systems.',
            ],
          },
        ],
      },
      {
        heading: 'Keep the endings consistent',
        body: [{ p: 'Pick one line ending for each project and set it in the editor, so new files match the existing ones. A .gitattributes file lets a Git repository store LF and check out the platform\'s ending. Check the endings of a file after an editor saves it, because some editors switch the ending silently. A consistent project produces clean diffs, and a clean diff makes it easier to see what changed.' }],
      },
      {
        heading: 'Line endings in Git',
        body: [
          { p: 'Git can convert line endings when files move between systems, controlled by the core.autocrlf setting or a .gitattributes file. A repository that stores LF and checks out CRLF on Windows is a common setup. Whichever setting you choose, the repository should store one ending, so diffs show only real changes.' },
          { p: 'A file with mixed endings is the hardest to fix. Some editors preserve each line\'s ending, so a single save can leave both kinds behind. Convert the whole file in one step, then check it with the count command shown above, and commit the change on its own so the diff is easy to review.' },
        ],
      },
      {
        heading: 'Editors that keep the ending',
        body: [{ p: 'Most modern editors detect the line ending of a file when they open it and keep that ending when they save. Some editors let you choose the ending for new files, and a few offer a command that converts the whole file. Check the status bar or the settings of your editor for the current ending. A consistent choice across the team prevents the situation where each person\'s save changes every line of a shared file. A quick check for mixed endings is to count the lines with a carriage return and compare the count with the total number of lines. If the two counts differ, the file has mixed endings. The fix is to normalize the whole file, then commit the change alone, so the diff shows only the line ending change and no other edits.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Termlink keeps the bytes of a file, so a CRLF file arrives with CRLF endings. For a shell script that runs on macOS or Linux, save it with LF before you create the drop. The pull writes the files into place and does not change their line endings.',
      },
      {
        code: "[IO.File]::WriteAllText('setup.sh', [IO.File]::ReadAllText('setup.sh').Replace(\"`r`n\", \"`n\"))",
        label: 'PowerShell, normalize a script before the drop',
      },
    ],
    faqs: [
      {
        q: 'Which line ending should I use?',
        a: 'LF for scripts and files that run on macOS or Linux. CRLF is fine for Windows-only tools that expect it. When in doubt, use LF, which most tools accept.',
      },
      {
        q: 'Why does my script fail only on Linux?',
        a: 'It likely has CRLF endings, which Linux shells treat as part of the command name. Convert the file to LF and run it again.',
      },
      {
        q: 'Do line endings change the file content?',
        a: 'They change the bytes, not the text a person sees. A program that compares files byte by byte will treat the two versions as different.',
      },
    ],
    related: [
      'what-is-a-shebang',
      'what-is-utf-8',
      'copy-files-between-windows-and-linux',
      'share-c-cpp-program',
    ],
    published: '2026-12-18',
  },
];
