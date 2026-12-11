# GEMINI.md — Project Instructions for Gemini CLI

@./AGENTS.md

## GitHub Projects & Branching Quick Reminder
- **GitHub Projects (Replaces Jira):** All tasks are tracked on **GitHub Projects** (do not use legacy `SCRUM-*` IDs).
- **Never work on `main`** (or commit features directly to `develop`). Always branch fresh from updated `develop`: `git checkout -b feature/<task-id>-<short-description>`.
- **One Task = One Independent Branch:** Every task on GitHub Projects must be implemented independently on **1 singular branch**.
- **Only Allowed Exception:** Tasks may be combined into 1 branch **only** when they are closely related and directly depend on each other.
- **PR Cardinality (Never Overload Features):** Open **1 PR per combined closely-related feature group** or **N PRs for N independent features** into `develop` — never stack or overload unrelated features on top of each other.
- **Frontend Theme & Color Scheme:** Strictly follow Passportly's centralized theme tokens in `frontend/src/app/globals.css` (`Ocean Teal` primary, `Sunset Coral` accent, semantic surface/text/status classes) and `frontend/src/config/theme.ts`, and reuse `@/components/ui` primitives. Never hardcode hex values or raw Tailwind color classes.
- **AI Prompt Log:** Append material AI contributions to `AI_PROMPTS.txt` using the Section 11.1 format.
