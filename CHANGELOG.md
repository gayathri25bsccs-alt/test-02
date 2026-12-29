# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [20466a6] - 2026-12-29 20:42:45 IST

- **Progression**: `c6e8eb9` --> `20466a6`
- **Old Commit Hash**: `c6e8eb9`
- **New Commit Hash**: `20466a6`
- **Timestamp (IST)**: `2026-12-29 20:42:45 IST`
- **Commit Message**: `chore: restore test-application gitlink on main`

### Progression Summary
Restored the test-application gitlink pointing to Common-Template main commit ce1c9fd on the default main branch before removing the extra master branch.
This preserves the nested repository reference that previously existed only on master (7b0f9e1) while keeping all Flutter template files on main.
After pushing this commit and its changelog entry, origin/master will be deleted so GitHub shows only main (already the default branch).
Local main will be repointed to origin/main so local and remote branch names and tracking match.

### Keylogger Report
setup/keylogger/Windows/check.ps1 reports BUILT no, RUNNING no, LOGGING no (klog.exe missing).
The newest log is 2026-12-29__20-07-47.log (3622 B), recording Chrome and VS Code activity including the user's request to change master into main at 20:40:32.
Earlier lines show git branch and push keystrokes from 20:07, with no invented agent-side commands.
No keystrokes were fabricated; the staged gitlink diff is the source of truth.

---

## [044672a] - 2026-12-29 12:21:49 IST

- **Progression**: `07de23c` --> `044672a`
- **Old Commit Hash**: `07de23c`
- **New Commit Hash**: `044672a`
- **Timestamp (IST)**: `2026-12-29 12:21:49 IST`
- **Commit Message**: `chore: add root opencode and skills config`

### Progression Summary
Added opencode.json, .agents/skills.json and metro.config.js to the default main branch alongside the Flutter template structure.
Updated the skills paths in opencode.json and .agents/skills.json to test-application/agents/skills so the root OpenCode configuration resolves to the moved agent directory.
The same three files were committed on master as 1da209f with changelog commit 7b0f9e1; all other repositories and branches were already pushed.
No secrets, local.properties or build artifacts were staged.

### Keylogger Report
setup/keylogger/Windows/check.ps1 reports BUILT no, RUNNING no, LOGGING no (klog.exe missing).
The newest log is 2026-12-29__12-01-44.log (897 B), with Chrome and VS Code activity including the user's commit-and-push request typed at 12:17:40.
It records prompt and GitHub browsing keystrokes only, not the edit or commit commands executed by the agent.
No keystrokes were invented; the staged diff is the source of truth.

---
