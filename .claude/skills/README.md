# Claude Code skills for this repo

Claude Code loads these project skills automatically when it works in this repo. They help it design better-looking pages. They add no packages, no hooks and no background network calls.

**The repo's own code and conventions come first.** This repo has no written design rules yet, so treat what a skill suggests as advice and keep changes consistent with the screens around them. When you decide to restyle NIL Roster, a short `DESIGN.md` with the new direction (the `learn-taste` skill can help write one) keeps every session working toward the same look.

## What is here

| Skill | Source | What it does |
| --- | --- | --- |
| `design-taste-frontend` | Taste Skill 2.6.0, compact release ZIP from github.com/Leonxlnx/taste-skill (SHA-256 `9b7262eb51a2d6c08e924ccf037743f3dc72870dd9405ddf4d73c56a29e67c02`), MIT | Art direction and anti-generic design rules for pages and dashboards, plus local Node scripts for style picks and a responsive browser check |
| `emil-design-eng`, `animate`, `animation-performance`, `animation-vocabulary`, `apple-design`, `break-ui`, `choreograph`, `find-animation-opportunities`, `fix-layout-shift`, `gestures`, `improve-animations`, `interrupt-ui`, `learn-taste`, `mobile-native`, `pick-ui-library`, `prototype`, `remove-animations`, `review-animations`, `ui-research` | github.com/emilkowalski/skills at `82d613b`, MIT | Design-engineering guidance: motion, interaction, layout shift, worst-case data, mobile feel. Markdown only |

Each folder keeps its upstream `LICENSE`.

## Left out on purpose

- **Full Taste Skill kit** (122 MB, 3,500 files): its Claude Stop hook runs a browser check automatically for up to 10 minutes, and some scripts fetch from outside hosts. The compact release above has neither.
- **Emil's `write-swift`, `animate-expo`, `ask-sonner`, `ask-emil`**: Swift, React Native and a toast library this repo doesn't use, and a router over skills that aren't installed.
- **Impeccable** (pbakaus/impeccable): its installer adds an edit hook that runs outside approval, the skill downloads an engine binary into `~/.impeccable/bin`, runs a daily update check and, unless turned off, sends anonymous design-choice telemetry. Install it per machine if you want it: `/plugin marketplace add pbakaus/impeccable` in Claude Code, and set `IMPECCABLE_OFFLINE=1` to block its network calls.
- **`playwright-cli`**: the browser-check skill ships inside Playwright 1.60 and later, and this repo pins Playwright 1.57, which has no `playwright cli` command. It can be added once Playwright is updated here. The existing Playwright tests (`npm run test:smoke`) still work as before.
- **Figma MCP**: needs your own Figma sign-in, so it isn't stored in the repo. Connect it per machine (see below).

## Using them

- Ask for design work as usual ("polish the athlete profile header"). Claude picks the matching skill, or name one: `/emil-design-eng`, `/design-taste-frontend`.
- To look at a page: `npm run dev`, then open the address Vite prints.
- Taste Skill's scripts need Node 22+ and Chrome or Edge for the browser check. Their output goes in `.taste-skill/` (git-ignored).

## Figma MCP (per machine)

Figma's hosted MCP server is `https://mcp.figma.com/mcp`. In Claude Code run:

```bash
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

Then start a new Claude Code session, run `/mcp`, pick `figma`, choose **Authenticate** and allow access in the browser page that opens. Add `--scope user` to the command to have it in every project. Figma also offers a plugin that bundles the server with its own skills: `claude plugin install figma@claude-plugins-official`.

Once connected, paste a Figma frame link in a prompt and Claude can read that design. Nothing about Figma is stored in this repo.
