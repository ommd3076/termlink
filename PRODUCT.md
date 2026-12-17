# Product

## What Termlink is

Termlink lets a host share code "drops" with anyone who has a terminal. A drop is a small bundle of files and an optional markdown body. The host publishes it once, and recipients pull it with a single command. Nothing is installed on the recipient side and no account is created.

## Who uses it

There are two audiences.

1. **The host.** The host works in the admin dashboard, on a desktop or a phone. They create, edit and delete drops, review recent pulls, and control two server-wide switches: Dynamic file writing and Public access.
2. **Recipients.** Recipients run one command in Windows PowerShell, in the Visual Studio 2022 Developer PowerShell, or in a POSIX shell. They never see the dashboard. Their only goal is to get the drop into the current folder.

## How a pull works

- Every drop has a unique short code, its slug. The slug appears inside the pull command, for example `irm https://<host>/<code> | iex`. Because the code is part of the command, a pull can only ever fetch that one drop.
- Every pull writes `<code>.md` into the current folder.
- Per-file writes into an isolated `./<code>-files/` folder happen only when the host turns Dynamic file writing on. When it is off, pulls produce the markdown file alone.
- Public access is a kill switch. When it is paused, all pulls receive HTTP 503.

## Primary task

In the dashboard, the host's primary task is to get the right pull command for the right drop, quickly. With several drops and more to come, the drop's code and its command must be easy to tell apart and easy to copy.

## Secondary tasks

- Create and edit drops.
- Flip the two switches and see their state at a glance.
- Glance at recent activity: pulls, which drop, which mode, which client.

## Tone

The product is calm, precise and editorial. It states facts about drops, pulls and switches without exclamation, hype or urgency. Copy names the action a control performs. Errors say what went wrong and what to do next. The product never sells anything, and it never congratulates the user.
