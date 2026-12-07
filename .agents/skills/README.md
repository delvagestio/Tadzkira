# Project Agent Skills — Tadzkira

On-demand agent skill registry used alongside [GEMINI.md](../../GEMINI.md) during development and maintenance of **Tadzkira**.

| Skill | When Activated | Responsibility in Tadzkira |
| :--- | :--- | :--- |
| `chrome-extensions` | Updating `manifest.json`, Service Worker, Offscreen Document, or MV3 messaging | Enforces stateless `chrome.alarms` scheduling, `chrome.offscreen` audio isolation, minimal permissions, and MV3 CSP compliance |
| `frontend-tailwind` | Designing or refining Popup & Options UI | Maintains semantic light/dark design tokens, `tabular-nums`, accessible contrast, and Tailwind CSS v4 hygiene |
| `responsive-design` | Adjusting Popup (`400px`) or desktop/tablet Options layouts | Prevents clipping, horizontal overflow, and undersized touch/click targets (`>= 44px` controls) |
| `clean-code` | Writing or refactoring `src/core/`, `src/background/`, or `src/offscreen/` | Enforces small single-purpose modules, early returns, and zero duplicated rule logic |
| `unit-testing` | Adding tests for schedule fallback, Tarhiim constraints, or Doa payloads | Keeps Vitest suites deterministic and free of brittle external network dependencies |
| `security-basics` | Validating stream URLs, file uploads, and storage boundaries | Enforces strict `https:` validation, `15 MB` upload caps, and zero hardcoded secrets |
| `local-prd-kanban` | Updating or tracking local PRD task execution | Synchronizes `.kanban/` task tracking with `docs/PRD.md` milestones |
| `bikinpakeai` | Indexing or syncing repository memory with BikinPakeAI | Manages workspace repo sync via `./bikinpakeai/SKILL.md` when requested |

Any project-specific standalone skill added in the future should be placed under `.agents/skills/<skill-name>/SKILL.md`.
