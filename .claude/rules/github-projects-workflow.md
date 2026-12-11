# GitHub Projects, Branching & PR Workflow (Claude Code Rule)

This modular rule complements the root [`CLAUDE.md`](../../CLAUDE.md) (which Claude Code loads automatically for architecture, security, concurrency, and verification standards).

## 1. Task Tracking (GitHub Projects)
- All project tasks and issues are tracked on **GitHub Projects** (replacing Jira).
- Do **not** use legacy `SCRUM-*` identifiers in new branch names, commit messages, or pull requests.

## 2. Branch Isolation Rules
- **Never work on `main`**, and never commit feature changes directly to `develop`.
- Always cut a fresh branch from an up-to-date `develop`:
  ```bash
  git checkout develop
  git pull origin develop
  git checkout -b feature/<task-id>-<short-description>
  ```
- **One Task = One Independent Branch (Default Rule):** Every task on GitHub Projects **must** be implemented independently on **1 singular branch**.
- **Sole Permitted Exception:** Combining multiple tasks into a single branch is allowed **only** when those tasks are **closely related and directly depend on each other** (cannot reasonably be implemented or reviewed in isolation).

## 3. Pull Request Cardinality (Never Overload Features)
- **N independent features/tasks → N independent branches → N separate PRs** into `develop`.
- **1 combined group of closely related, dependent tasks → 1 single branch → 1 single PR** into `develop` (covering only that tightly coupled group).
- **Never** stack, chain, or overload unrelated features on top of each other in a single branch or PR.

## 4. Commits, Linking, Cleanup & AI Logging
- Use Conventional Commits referencing the GitHub Issue/Task ID (e.g., `feat(flights): implement search (#44)`).
- Reference all covered GitHub tasks in the PR description (`Closes #<task-id>`, or `Closes #<id1>, Closes #<id2>` for a valid combined dependent group) so GitHub Projects updates task status automatically.
- Delete merged feature branches so only `main` and `develop` remain long-lived.
- Append material AI contributions to `AI_PROMPTS.txt` using the Section 11.1 template.
