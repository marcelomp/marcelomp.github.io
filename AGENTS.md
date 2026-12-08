# AGENTS.md

Guidance for AI agents (and humans) working on this repo.

## Project

Personal site for Marcelo ([uifab.dev](https://uifab.dev)) — a Hugo static
site with custom layouts (no theme). Single-page home (hero / work /
writing / about) plus post and archive pages. Deployed to GitHub Pages
via `.github/workflows/hugo.yaml` on every push to `main`.

## Commit style

Use [Conventional Commits](https://www.conventionalcommits.org/):
`type(scope)?: description`.

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`,
  `build`, `ci`, `chore`. Pick the most specific one (`style` for
  visual-only changes, `perf` for performance work).
- Scope is optional but encouraged (`nav`, `css`, `hero`, `theme`).
- Examples: `feat(nav): add light/dark/system segmented control`,
  `fix(css): raise hero text contrast`, `style(nav): theme control icons`.

## Workflow

- **Do not commit or push without explicit go-ahead.** Iterate locally
  and verify first. Exception: when working with the user in a remote
  session where they cannot see localhost, pushing to `main` (deploying)
  is how they review — push each approved iteration.
- Never commit local tooling: `.claude/` is gitignored — keep it that way.
  Do not use `git add -A` without checking `git status` first.
- Never force-push without confirming the target commit is your own
  recent push (use `--force-with-lease`).

## Build

- Hugo binary is not committed; CI pins `HUGO_VERSION` in the workflow.
- CSS is **precompiled Tailwind**, not a runtime script. After changing
  any Tailwind classes in `layouts/` or rules in `tailwind/input.css`,
  rebuild:

  ```sh
  npx tailwindcss@3.4.17 -c tailwind/tailwind.config.js \
    -i tailwind/input.css -o assets/css/site.css --minify
  ```

  Output goes to `assets/` (not `static/`) so Hugo fingerprints it for
  cache-busting (`site.<sha>.css`).
- Verify a production build before pushing:
  `hugo --gc --minify --baseURL "https://uifab.dev/" -d /tmp/build-test`
- Deploy after push: check `gh run list` / `gh run view <id> --json
  conclusion` and confirm the change is actually served at uifab.dev.

## Design conventions

- Accent color: desaturated slate blue (`accent.light`/`accent.dark` in
  `tailwind/tailwind.config.js`). No saturated greens.
- The decorative backdrop (`.backdrop` in `tailwind/input.css`) must
  stay static and subtle — no mouse-follow or continuously-running
  animations on it.
- All motion must be gated behind `prefers-reduced-motion`; prefer
  CSS scroll-driven animations with `@supports` over JS listeners.
- Theme: class-based dark mode with a light/dark/system control
  persisted to `localStorage` (in-memory fallback), default `system`.
