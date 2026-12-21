# Contributing to Silk UI

Thanks for helping. This repository is the open source home of the **free** Silk UI components.

## How this repository works

The files here are published from the Silk UI source on every release. That keeps this repository, the shadcn registry at `https://silkui.dev/r/` and the live demos on silkui.dev identical. In practice that means:

- **Issues are the best way to contribute.** Bug reports, accessibility problems, browser quirks and component ideas all help.
- **Pull requests are welcome as proposals.** We review them here, then port the change upstream and credit you in the changelog and the commit. Your PR will be closed once the change lands through the next sync rather than merged directly.
- `public/r/*.json` and `registry.json` are generated. Change the source in `registry/silk/` and we regenerate them.

## Before you open a PR

1. `npm install`
2. `npm run check` (typecheck, registry consistency, and a clean install of every component into a fresh Vite app)
3. Keep to the house rules:
   - Colours come from `--silk-*` CSS variables with a fallback.
   - Every animation respects `prefers-reduced-motion`.
   - Every control is reachable and usable by keyboard and has a visible focus style.
   - No new runtime dependencies without discussing them in an issue first.

## Component requests

Use the **Component request** issue template. Tell us the use case, not just the name: it helps us decide what to build.

## Licence of contributions

By contributing you agree that your contribution is licensed under the MIT License of this repository. Do not submit code you do not have the right to license, and do not include third party logos or brand assets.

## Code of conduct

Be kind and specific. Harassment or personal attacks get you blocked.
