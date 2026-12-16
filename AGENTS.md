# CampusX: Agent Rules

## Environment
- OS is Windows, shell is Windows PowerShell 5.1. There is NO grep, head, tail, sed, `&&`, `||`, heredoc `<<<`, or `2>/dev/null`.
- Chain commands with `;`. Search files with `Select-String` or `rg` if installed. Use `Get-ChildItem` instead of `ls -la`.
- Run every command in the foreground with a timeout. Never wait on background tasks. Kill leftover node processes first.
- Jest: `npx jest --runInBand --forceExit` (one file at a time if a suite hangs).

## Security (hard rules)
- Never print, echo, log, or write any token, password, API key or secret to the terminal, files, commit messages or summaries.
- If `gh` is not authenticated, STOP and ask me to run `gh auth login`. NEVER extract tokens from the git credential manager or any other store.
- Never commit .env files, credentials, or test scripts that contain secrets.

## Project
- CampusX: MERN-style marketplace for Chitkara University. Node/Express + Prisma + PostgreSQL, React + Vite + Tailwind, Redis, MinIO (S3), Python FastAPI only for AI. Docker Compose for everything.
- Monorepo: client/, server/, ai-service/, docker/, docs/.
- Access tokens live in memory only on the client. No `window.__` debug hooks.
- College email must end with @chitkara.edu.in (exact domain match).

## Workflow (every task)
- Branch per task: feature/<name>. Small conventional commits.
- Push, open a PR with `gh pr create`, wait for CI, merge only if green (squash, delete branch), then `git checkout main; git pull`.
- Never merge a red build. Never skip a requested step silently: if blocked, STOP and say exactly what blocked you.
- Final report must be honest: list what is done, what is not, and real test counts.