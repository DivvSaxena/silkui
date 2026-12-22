<p align="center">
  <a href="https://silkui.dev">
    <img alt="Silk UI: React UI for you and your AI agents." src="./.github/assets/cover.png" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://github.com/DivvSaxena/silkui/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/DivvSaxena/silkui?style=flat-square&color=111214&label=stars"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111214?style=flat-square"></a>
  <a href="https://github.com/DivvSaxena/silkui/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/DivvSaxena/silkui/ci.yml?branch=main&style=flat-square&label=build"></a>
  <img alt="5 free components" src="https://img.shields.io/badge/free%20components-5-2f6fec?style=flat-square">
  <a href="https://silkui.dev/docs/installation"><img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-111214?style=flat-square"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111214?style=flat-square">
</p>

<p align="center">
  <a href="https://silkui.dev"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://silkui.dev/components"><b>Live demos</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="#use-it-from-your-ai-agent"><b>AI agents</b></a>
  &nbsp;·&nbsp;
  <a href="https://silkui.dev/pro"><b>Pro</b></a>
</p>

**Silk UI** is a library of animated React components for you and your AI agents. Try every component live at [silkui.dev](https://silkui.dev), install it with the shadcn CLI, or let Claude Code, Cursor or Codex find and install it through the Silk UI MCP server. Each component is plain source you own: CSS modules on a small set of `--silk-*` design tokens, [Motion](https://motion.dev) for animation, full keyboard support and a reduced motion path for every animation.

This repository holds the free, MIT licensed part of Silk UI: **5 components**, plus the tokens and motion presets they share.

## Showcase

Recorded live from [silkui.dev](https://silkui.dev). The recordings follow your GitHub theme.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://silkui.dev/components/command-palette"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/command-palette-dark.gif">
<img alt="Command palette: Keyboard first search over grouped actions, opened with a shortcut." src="./.github/assets/showcase/command-palette-light.gif" width="100%">
</picture></a>
<br><a href="https://silkui.dev/components/command-palette"><b>Command palette</b></a> · <a href="https://silkui.dev/demo/command-palette">live demo</a><br>
<sub>Keyboard first search over grouped actions, opened with a shortcut.</sub>
</td>
<td width="50%" valign="top">
<a href="https://silkui.dev/components/billing-switch"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/billing-switch-dark.gif">
<img alt="Billing switch: Monthly and yearly pricing with rolling digits and exact savings." src="./.github/assets/showcase/billing-switch-light.gif" width="100%">
</picture></a>
<br><a href="https://silkui.dev/components/billing-switch"><b>Billing switch</b></a> · <a href="https://silkui.dev/demo/billing-switch">live demo</a><br>
<sub>Monthly and yearly pricing with rolling digits and exact savings.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://silkui.dev/components/notification-stack"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/notification-stack-dark.gif">
<img alt="Notification stack: Stacked notifications that fan out, dismiss with a swipe and undo." src="./.github/assets/showcase/notification-stack-light.gif" width="100%">
</picture></a>
<br><a href="https://silkui.dev/components/notification-stack"><b>Notification stack</b></a> · <a href="https://silkui.dev/demo/notification-stack">live demo</a><br>
<sub>Stacked notifications that fan out, dismiss with a swipe and undo.</sub>
</td>
<td width="50%" valign="top">
<a href="https://silkui.dev/components/logo-rotator"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/logo-rotator-dark.gif">
<img alt="Logo rotator: One tilted logo tile inside a headline, springing to the next every few seconds." src="./.github/assets/showcase/logo-rotator-light.gif" width="100%">
</picture></a>
<br><a href="https://silkui.dev/components/logo-rotator"><b>Logo rotator</b></a> · <a href="https://silkui.dev/demo/logo-rotator">live demo</a><br>
<sub>One tilted logo tile inside a headline, springing to the next every few seconds.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://silkui.dev/components/card-to-dialog-morph"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/card-to-dialog-morph-dark.gif">
<img alt="Card to dialog morph: An editorial card that expands into a full dialog, and drags back into place." src="./.github/assets/showcase/card-to-dialog-morph-light.gif" width="100%">
</picture></a>
<br><a href="https://silkui.dev/components/card-to-dialog-morph"><b>Card to dialog morph</b></a> · <a href="https://silkui.dev/demo/card-to-dialog-morph">live demo</a><br>
<sub>An editorial card that expands into a full dialog, and drags back into place.</sub>
</td>
</tr>
</table>

## Contents

- [Install](#install)
- [Usage](#usage)
- [Use it from your AI agent](#use-it-from-your-ai-agent)
- [Light and dark](#light-and-dark)
- [Components](#components)
- [Repository layout](#repository-layout)
- [Silk UI Pro](#silk-ui-pro)
- [Contributing](#contributing)
- [License](#license)

## Install

**Requirements:** React 19 with TypeScript, Next.js or Vite, the `@/*` import alias, and [motion](https://www.npmjs.com/package/motion) (the CLI installs it). No Tailwind needed.

### With the shadcn CLI

```sh
npx shadcn@latest add https://silkui.dev/r/command-palette.json
```

Or register the `@silk` namespace once in `components.json`:

```json
{
  "registries": {
    "@silk": "https://silkui.dev/r/{name}.json"
  }
}
```

and then:

```sh
npx shadcn@latest add @silk/command-palette
```

Files land in `components/silk`, together with `silk-tokens.css` and `silk-motion.ts`.

### Copy and paste

Copy the files from [`registry/silk`](./registry/silk) into your project: the component, its `.module.css`, `silk-tokens.css` and `silk-motion.ts`. Then `npm install motion`.

## Usage

```tsx
import { CommandPalette, type CommandAction } from '@/components/silk/command-palette';

const actions: CommandAction[] = [
  { id: 'home', label: 'Home', group: 'Navigate', shortcut: ['G', 'H'], onSelect: () => router.push('/') },
  { id: 'settings', label: 'Settings', group: 'Navigate', onSelect: () => router.push('/settings') },
  { id: 'theme', label: 'Toggle theme', group: 'Preferences', keywords: ['dark', 'light'], onSelect: toggleTheme },
];

export function AppCommands() {
  return <CommandPalette actions={actions} hotkey="mod+k" />;
}
```

Every component has a runnable example in [`examples/`](./examples) and full docs, props and keyboard notes at [silkui.dev/components](https://silkui.dev/components).

## Use it from your AI agent

Silk UI ships a read-only MCP server, `llms.txt` and a Markdown version of every page, so your agent can search by what you need and install the right component.

**Claude Code**

```sh
claude mcp add --transport http silk https://silkui.dev/api/mcp
```

**Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "silk": { "url": "https://silkui.dev/api/mcp" }
  }
}
```

**Codex**

```sh
codex mcp add silk --url https://silkui.dev/api/mcp
```

No MCP? Give your agent [`https://silkui.dev/llms.txt`](https://silkui.dev/llms.txt) or any page URL ending in `.md`. Then ask for what you need: *"add a pricing toggle with monthly and yearly plans"*.

## Light and dark

Every component reads `--silk-*` CSS variables with built in fallbacks. Dark mode follows the system, or set `data-theme="dark"` (or `light`) on `<html>`. Override any token globally or per component:

```css
:root {
  --silk-accent: #7c3aed;
  --silk-radius: 14px;
}
```

<table>
<tr>
<td width="50%"><img alt="Billing switch in light mode" src="./.github/assets/showcase/billing-switch-light.gif" width="100%"><br><sub>Light</sub></td>
<td width="50%"><img alt="Billing switch in dark mode" src="./.github/assets/showcase/billing-switch-dark.gif" width="100%"><br><sub>Dark</sub></td>
</tr>
</table>

## Components

| Component | What it does | Live demo | Install |
| --- | --- | --- | --- |
| [Command palette](https://silkui.dev/components/command-palette) | Keyboard first search over grouped actions, opened with a shortcut. | [Try it](https://silkui.dev/demo/command-palette) | `npx shadcn@latest add https://silkui.dev/r/command-palette.json` |
| [Billing switch](https://silkui.dev/components/billing-switch) | Monthly and yearly pricing with rolling digits and exact savings. | [Try it](https://silkui.dev/demo/billing-switch) | `npx shadcn@latest add https://silkui.dev/r/billing-switch.json` |
| [Notification stack](https://silkui.dev/components/notification-stack) | Stacked notifications that fan out, dismiss with a swipe and undo. | [Try it](https://silkui.dev/demo/notification-stack) | `npx shadcn@latest add https://silkui.dev/r/notification-stack.json` |
| [Logo rotator](https://silkui.dev/components/logo-rotator) | One tilted logo tile inside a headline, springing to the next every few seconds. | [Try it](https://silkui.dev/demo/logo-rotator) | `npx shadcn@latest add https://silkui.dev/r/logo-rotator.json` |
| [Card to dialog morph](https://silkui.dev/components/card-to-dialog-morph) | An editorial card that expands into a full dialog, and drags back into place. | [Try it](https://silkui.dev/demo/card-to-dialog-morph) | `npx shadcn@latest add https://silkui.dev/r/card-to-dialog-morph.json` |

## Repository layout

```
registry/silk/     component source, tokens and motion presets (MIT)
examples/          one runnable example per component
public/r/          shadcn registry items, identical to https://silkui.dev/r/
registry.json      registry index
scripts/           registry consistency and clean install checks
```

This repository is published from the Silk UI source on every release, so it always matches the registry and the live demos.

## Silk UI Pro

Want more than the free core? **Silk UI Pro** adds premium blocks and complete screens (dashboards, AI chat, analytics and more) with every future release included. Try the Pro previews live on [silkui.dev/blocks](https://silkui.dev/blocks).

<p>
  <a href="https://silkui.dev/pro?utm_source=github&utm_medium=readme&utm_campaign=github-repo"><b>See what's in Pro →</b></a>
  &nbsp;&nbsp;
  <a href="https://silkui.dev/?utm_source=github&utm_medium=readme&utm_campaign=github-repo#waitlist"><b>Join the waitlist →</b></a>
</p>

## Contributing

Bug reports, accessibility issues and component ideas are very welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).

If Silk UI saves you time, a ⭐ helps other developers find it.

## License

The component source is [MIT](./LICENSE). The Silk UI name and logo, and any third party logos shown in demos, are not covered by the MIT license; see [TRADEMARKS.md](./TRADEMARKS.md).
