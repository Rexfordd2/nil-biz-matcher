# Agent mode (computer use inside NIL Roster)

Agent mode lets a signed-in athlete type a goal ("open my deals and show what
is due next") and watch NIL Roster work its own screens: it reads the page,
picks one action, highlights the target, and clicks, types, picks from a list,
scrolls or opens another `/app` page. It repeats until the goal is reached, it
needs the athlete, or 25 steps have run. It is the same design as Athlete
Houze's Agent mode, adapted for NIL Roster's Vite app and Vercel functions.

It only drives NIL Roster's own `/app` screens in the athlete's own tab, with
their own session. It cannot reach other sites, other tabs or their device.

## Built for athletes who are minors

Many NIL Roster athletes are under 18, so these hold for everyone:

- **The athlete's own steps are never pressed.** Send, submit, sign, accept,
  agree, pay, apply, share, publish, invite, connect, delete, upload and any
  form submit (other than Search or Filter) are handed off: the panel
  highlights the button, says it is theirs to press, and stops. The browser
  checks this again right before every click.
- **Saves and other in-app changes wait for Allow** (save, add, update, mark,
  archive and similar).
- **Typed text is not sent to the model.** The snapshot sends each field's
  label and "(filled in)" when it has text, never the text itself.
- **Settings, sign-in, account, billing and debug pages are off limits**, and
  so are password, payment, code, token and pairing fields.
- The prompt tells the model never to give legal, tax or eligibility rulings,
  and to point to Learn pages, the school compliance office or a parent.

## Guidance so athletes don't get stuck

`src/agentMode/guide.ts` lists each area with a one-line purpose and three goal
ideas. The panel shows ideas for the current page, "What next?" ideas after a
run, and "Take the tour" (or typing "tour", "show me around", "guide me"),
which walks Today, Athlete Passport, Recruiting, Opportunities and Learn in
menu order. Network and Career Studio are left out of the tour until they are
built. Only paths that exist in `src/routes/appRoutes.ts` are used, so the
tour and the planner's page map follow route changes.

## Switches and keys

| Variable | Where | What it does |
| --- | --- | --- |
| `VITE_AGENT_MODE_ENABLED` | build time, optional | Shows the Agent mode button without asking the server |
| `AGENT_MODE_ENABLED` | server | Lets `POST /api/agent-mode/step` plan steps and `GET` answer `{ enabled: true }` so the button shows; otherwise 404 |
| `CLOUDFLARE_ACCOUNT_ID` | server | Cloudflare account that runs Workers AI |
| `CLOUDFLARE_AI_TOKEN` | server | API token with the Workers AI permission only (`CLOUDFLARE_API_TOKEN` also works) |
| `AGENT_MODE_MODEL` | server, optional | Workers AI model id; default `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |

Both switches are off unless set to `true` (case, spaces and quotes are ignored). The button shows when either
switch is on: the page asks `GET /api/agent-mode/step` after it loads, so the server switch alone is enough.

The goal box has a mic button. It uses the browser's own speech recognition (Safari and Chrome), puts the
words in the box and never starts a goal by itself; NIL Roster keeps no audio. Where the browser can't listen,
the athlete is pointed to the mic on their keyboard. With the switches on but no
Cloudflare keys, every goal ends with a harmless "test model" message.

## Model and cost

`api/_lib/agentModeModel.ts` calls the Workers AI REST API with plain `fetch`
(no new packages), the same model family Athlete Houze uses. Workers AI gives
10,000 neurons a day free per Cloudflare account, shared with Houze if it is
the same account; past that it is $0.011 per 1,000 neurons on Workers Paid,
and on the Free plan calls fail until 00:00 UTC, which shows as "The AI
couldn't plan the next step". A step is roughly 2,000 input and 150 output
tokens, about a tenth of a cent on Llama 3.3 70B fast (an estimate).

## How a step works

1. The browser builds a snapshot (`src/agentMode/snapshot.ts`): path, title,
   headings and visible controls, each tagged `data-agent-ref="eN"`. Anything
   inside `[data-agent-private]` or the panel (`[data-agent-ignore]`) is left out.
2. `POST /api/agent-mode/step` (`api/_lib/agentModeStep.ts`) checks the switch,
   the Supabase session (Bearer token) and a best-effort limit of 30 steps a
   minute per user.
3. The planner (`src/agentMode/plan.ts`) asks the model for one action. Page
   text is fenced as untrusted page content (`prompt.ts`).
4. The policy (`policy.ts`) vets it against the snapshot and marks it plain,
   Allow first, or hand-off.
5. The panel shows the step and acts (`executor.ts`), checking the target
   again first.

Nothing is stored and no athlete data is read on the server. The step list
lives in the tab only.

## Making pages agent-friendly

- Give buttons and fields real labels (`aria-label` or `<label>`).
- Wrap content that must never reach the model in `data-agent-private`.
- Real `<a href>` links let the agent see where they go.

## Known limits

- Not yet tried with a real model on a real account.
- The hand-off and Allow checks go by button wording; a vague label ("Go")
  that sends something is only caught if it is a form submit.
- The rate limit is kept per server instance, so it is approximate.
