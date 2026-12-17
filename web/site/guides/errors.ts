import type { Guide } from './model';

export const ERROR_GUIDES: Guide[] = [
  {
    slug: 'fix-running-scripts-is-disabled-on-this-system',
    title: 'Fix: running scripts is disabled on this system',
    description:
      'Fix the PowerShell error about running scripts being disabled. Check the execution policy, change it for your user only, and know the risks.',
    group: 'Fix errors',
    answer:
      'The error means the PowerShell execution policy blocks script files. For your own user account, run Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned. This does not need Administrator rights, and it does not change the policy for other users.',
    sections: [
      {
        heading: 'What the message means',
        body: [
          {
            p: 'PowerShell has a setting called the execution policy. It decides whether script files, the .ps1 files, may run. On Windows client editions the default is Restricted, which allows interactive commands but blocks every script file. When you run a script in that state you see a message that says running scripts is disabled on this system.',
          },
          {
            p: 'The policy is a guardrail against running scripts by accident. It is not a security boundary, because anyone who can edit your profile or run commands can change it. Treat it as a setting that prevents mistakes, not as protection against a determined attacker.',
          },
        ],
      },
      {
        heading: 'Check the current setting',
        body: [
          {
            p: 'List the policy at every scope. The scope that is set wins, starting from the top of the list. A row marked MachinePolicy or UserPolicy comes from Group Policy and can only be changed by your administrator.',
          },
          { code: 'Get-ExecutionPolicy -List', label: 'Show the policy at each scope' },
        ],
      },
      {
        heading: 'Change it for your user',
        body: [
          {
            p: 'RemoteSigned lets local scripts run and requires downloaded scripts to be signed by a trusted publisher. Scripts you write yourself run without a signature. Set it for the current user only:',
          },
          {
            code: 'Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned',
            label: 'Allow local scripts for your user',
          },
          {
            p: 'PowerShell asks you to confirm the change. Answer Y only after you have read what it does. Run Get-ExecutionPolicy -List again to check the result.',
          },
        ],
      },
      {
        heading: 'Run one script without changing the setting',
        body: [
          {
            p: 'If you only need one script to run once, you can start a new PowerShell process with a policy for that process alone. The setting returns to normal when the process ends.',
          },
          {
            code: 'powershell -ExecutionPolicy Bypass -File .\\script.ps1',
            label: 'One-time run for one script',
          },
          {
            p: 'Use this only for a script you have read. Bypass turns the guardrail off for that process, so it is not a shortcut to use on every script.',
          },
        ],
      },
      {
        heading: 'Know what this does not change',
        body: [
          {
            ul: [
              'Running a command with iex does not depend on the execution policy, because iex runs text rather than a file. The policy is about script files.',
              'Setting Unrestricted is possible, but it allows any script to run. Prefer RemoteSigned or a one-time bypass.',
              'On a managed school or work machine, the setting may be locked. Ask the administrator rather than trying to get around the lock.',
            ],
          },
        ],
      },
    ],
    withTermlink: [
      {
        p: 'The Termlink PowerShell pull uses irm and iex, so it does not need a script file on disk, and this error usually does not appear for it. If you save the pull to a .ps1 file to read it first, the policy then applies to that file. After you have read it, run it with the one-time bypass above, or change the policy for your user as shown.',
      },
      { code: 'irm {origin}/<code> -OutFile review.ps1\nGet-Content .\\review.ps1', label: 'Save and read first' },
    ],
    faqs: [
      {
        q: 'Do I need Administrator rights?',
        a: 'Not for the CurrentUser scope. Use -Scope LocalMachine only when you are an administrator and the change should apply to every user, which is rarely needed.',
      },
      {
        q: 'Why does iex work when a script does not?',
        a: 'Invoke-Expression runs a string, and the execution policy checks script files loaded from disk. This is why a short pipe can run where a saved .ps1 file cannot.',
      },
      {
        q: 'Is it safe to set RemoteSigned?',
        a: 'It is a reasonable default for a developer account. It still lets you run any local script, so you should only run scripts you have read or that come from a source you trust.',
      },
    ],
    related: ['fix-irm-is-not-recognized', 'share-files-to-powershell', 'download-file-with-powershell-irm'],
  },
  {
    slug: 'fix-irm-is-not-recognized',
    title: 'Fix: irm is not recognized as a command',
    description:
      'Fix the error that irm is not recognized. The command works in PowerShell, not Command Prompt, so open PowerShell or use the full cmdlet name.',
    group: 'Fix errors',
    answer:
      'The message appears when you type irm into Command Prompt (cmd.exe), which does not have the PowerShell alias. Open Windows PowerShell or PowerShell 7 and run the command there. You can also run it from Command Prompt by starting PowerShell for that one command.',
    sections: [
      {
        heading: 'Why it happens',
        body: [
          {
            p: 'irm is a short name, an alias, for Invoke-RestMethod, and iex is an alias for Invoke-Expression. Both aliases exist only inside PowerShell. Command Prompt does not know them, so it reports that irm is not recognized as an internal or external command, operable program or batch file.',
          },
          {
            p: 'The same happens when a window is set to use a shell other than PowerShell, for example a plain cmd terminal inside an editor. Check the title bar or the prompt. In PowerShell the prompt looks like PS C:\\Users\\you>, and in Command Prompt it looks like C:\\Users\\you>.',
          },
        ],
      },
      {
        heading: 'Fix it in three ways',
        body: [
          {
            ol: [
              'Open PowerShell. Search for PowerShell in the Start menu, or open Windows Terminal and choose a PowerShell profile. Run the command there.',
              'Run PowerShell for one command from Command Prompt. Put the whole command in quotes after -Command.',
              'Use the full cmdlet names instead of the aliases. They work in PowerShell 3.0 and later, and they are clearer in scripts.',
            ],
          },
          {
            code: 'powershell -NoProfile -Command "Invoke-RestMethod https://example.com/notes.txt"',
            label: 'Run PowerShell from Command Prompt',
          },
          {
            code: 'Invoke-RestMethod https://example.com/notes.txt | Invoke-Expression',
            label: 'Full names in PowerShell',
          },
        ],
      },
      {
        heading: 'Check your PowerShell version',
        body: [
          {
            p: 'Very old systems may run PowerShell 2.0, which has no Invoke-RestMethod at all. Check the version with the variable below. Version 3.0 or later is needed for irm and Invoke-RestMethod.',
          },
          { code: '$PSVersionTable.PSVersion', label: 'Show the PowerShell version' },
          {
            p: 'Windows 10 and Windows 11 ship with Windows PowerShell 5.1, which is new enough. If you see an older version, install PowerShell 7 or update Windows.',
          },
        ],
      },
      {"heading": "If the error persists", "body": [{"p": "If the error still appears in a window that looks like PowerShell, check which shell is running. Type $PSVersionTable and press Enter. A table with PSVersion means PowerShell. If nothing appears, you are in another shell, and the commands above should be run in a new PowerShell window."}, {"p": "Some editors and terminal panels default to Command Prompt. Look for a profile or default shell setting in the editor, and change it to PowerShell for that workspace."}]},
      {"heading": "Check the command for typos", "body": [{"p": "A missing space, a stray character or an unclosed quote can make the whole line fail. Paste the Termlink command exactly as copied, and do not retype it. Quotes copied from a web page sometimes arrive curly, which PowerShell does not accept as quotes. If you see an error about an unexpected token, copy the command again from the result page."}]},
    ],
    withTermlink: [
      {
        p: 'The Termlink PowerShell command starts with irm, so it must run in PowerShell. Paste it into the PowerShell window in the folder you want the files in. If you have to use Command Prompt, use the powershell -Command form above, with the Termlink address in place of the example.',
      },
      {
        code: 'powershell -NoProfile -Command "irm {origin}/<code> | iex"',
        label: 'From Command Prompt, with a Termlink drop',
      },
    ],
    faqs: [
      {
        q: 'Is this a sign that something is broken on my computer?',
        a: 'No. It only means the command was typed in a shell that does not know PowerShell aliases. Nothing has been installed or changed.',
      },
      {
        q: 'What is the difference between Windows PowerShell and PowerShell 7?',
        a: 'Windows PowerShell 5.1 ships with Windows. PowerShell 7 is a separate, newer install. Both support irm and iex, and the commands in these guides work in either.',
      },
      {
        q: 'Why does the powershell -Command form need quotes?',
        a: 'The quotes keep the whole pipeline together, so that Command Prompt does not treat the pipe character as its own instruction.',
      },
    ],
    related: ['fix-running-scripts-is-disabled-on-this-system', 'share-files-to-powershell', 'download-file-with-powershell-irm'],
  },
];
