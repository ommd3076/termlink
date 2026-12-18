// Copy for each cluster hub. Known groups get a hand-written heading and
// intro. Any other group gets a generic fallback built from its name, so a
// new group still produces a complete, indexable hub page.
import { SITE_NAME } from '../config';

export interface HubCopy {
  h1: string;
  title: string;
  description: string;
  intro: string[];
}

const KNOWN: Record<string, { h1: string; description: string; intro: string[] }> = {
  'AI agents': {
    h1: 'Share files with AI coding agents',
    description:
      'Send code and text files to Claude Code, Codex, Cursor or a chat assistant with one command. Free, no sign-up, and Markdown output.',
    intro: [
      'AI coding agents such as Claude Code, Codex and Cursor can run shell commands, but they cannot see the files on your machine unless you hand them over. The guides in this group show how to send a set of code or text files to an agent with one curl command. The command returns a single Markdown document with every file in a fenced block, which agents and chat assistants read easily as context. Nothing has to be installed beyond the shell and curl the agent already uses.',
      'Each guide covers one part of that workflow, from the first pull to bundling several files for a chat assistant that has no shell. Drops are free and need no account. Guest drops are deleted 24 hours after they are created, so pull them while they are fresh, and create a new drop when the agent needs the files again.',
    ],
  },
  Terminal: {
    h1: 'Terminal file sharing guides',
    description:
      'Pull code and text files into a folder with one PowerShell or curl command. Step-by-step guides for Windows, macOS and Linux shells.',
    intro: [
      'Termlink drops can be pulled from the terminal with a single command. PowerShell users run an irm and iex line, and anyone with a POSIX shell can use curl with sh. Both commands write into the folder you are in, so the guides in this group start with where to run them and how to check the result.',
      'The pages also explain what each command does before you run it, how a dynamic drop places its files in a folder named after the code, and how to keep a pull inside the folder you chose. Read the guide that matches your shell first, then follow the related links for the next step, such as copying files between Windows and Linux or pulling on a shared machine.',
    ],
  },
  'Fix errors': {
    h1: 'Fix terminal file sharing errors',
    description:
      'Fix the errors that stop a PowerShell or curl pull: disabled scripts, irm not recognized, expired drops and blocked requests.',
    intro: [
      'Most failed pulls come from a small set of causes: a mistyped or expired code, a network request that a proxy or firewall blocks, a PowerShell execution policy that stops scripts from running, or a shell that cannot find irm, iex or curl. The guides in this group take one error at a time, describe the message you see, and give the check that confirms the fix.',
      'Each fix is a check you can run or a setting you can read and reverse. Start with the code and the expiry date, then the network, then your shell. If the error you see is not listed, open the terminal guides and compare the exact command you ran with the one shown there.',
    ],
  },
  Alternatives: {
    h1: 'Free alternatives for sharing code files',
    description:
      'Compare free ways to share code and text files: pastebins, gists, email and chat uploads, with Termlink for terminal pulls.',
    intro: [
      'People share code in many ways: email attachments, chat uploads, shared drives, gists, pastebins and version control. The guides in this group compare those options with Termlink for one job, moving a few code or text files to someone who has a terminal, and say where each approach fits better.',
      'Termlink is free and needs no account for a guest drop. It is not a backup or a code repository. Drops expire, and they hold UTF-8 text files only, within the size limits shown on the home page. Choose the comparison that matches your task, and pick the tool that keeps your files where your team already works. Each comparison names the situations where that option is the better choice, and it says plainly when a different tool fits better.',
    ],
  },
};

export function hubCopy(group: string): HubCopy {
  const known = KNOWN[group];
  if (known) {
    return { h1: known.h1, title: `${known.h1} | ${SITE_NAME}`, description: known.description, intro: known.intro };
  }
  const h1 = `${group} guides`;
  return {
    h1,
    title: `${h1} | ${SITE_NAME}`,
    description: `Step-by-step ${group.toLowerCase()} guides for sharing code and text files with Termlink. Free, no sign-up.`,
    intro: [
      `This group collects the Termlink guides about ${group.toLowerCase()}. Each guide covers one task, explains the command or setting it involves, and links to the steps that come next.`,
      'Termlink sends code and text files from a browser to anyone with a terminal. You drop the files, get a short code, and the recipient runs one command to pull them into a folder. The guides below are listed with a short description, so you can pick the one that matches your task.',
      'Every guide is free to read, and guest drops need no account. Start with the guide that fits your situation, then follow the related guides at the bottom of each page to move through the topic. Each page describes the exact command, what it writes to your machine, and how to check the result before you rely on it.',
    ],
  };
}
