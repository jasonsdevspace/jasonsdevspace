<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg">
<img alt="Jason Poteet, Engineering Leader · Staff Software Engineer. I lead teams and still ship code. Enterprise eCommerce, data platforms, startups, U.S. Air Force veteran." src="assets/header-light.svg" width="100%">
</picture></p>

<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/stats-dark.svg">
<img alt="Three figures: more than 20 years building software, more than 10 years as tech lead shipping production code, and 89 decisions written down, with costs" src="assets/stats-light.svg" width="100%">
</picture></p>

### From engineer to manager, still in the code

I've led and managed teams without stepping away from building.

<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/timeline-dark.svg">
<img alt="A career drawn as a git graph, from engineer to tech lead to manager, with the code line running unbroken from 20+ years ago to now" src="assets/timeline-light.svg" width="360">
</picture></p>

## How I can help your team

I have built software for more than 20 years, more than 10 of them as a tech lead still shipping
production code. My teams bring engineers, QA and UX together, and I hire and grow the people on
them. I build with AI coding tools every day, and I brought my teams onto an AI-assisted planning
and review workflow. Leading or coding, I work to reduce complexity, make the next change safe, and
help the team ship work they are proud of.

**Leading a team.** Cross-functional teams of engineers, QA and UX. Hiring, 1:1s, roadmaps and
delivery. I led the UI and analytics for an ad platform that ran in more than 70 countries.\
[How I lead](https://jasonsdevspace.com/how-i-work/)

**Building it myself.** Full stack, front end to database to cloud, in whatever the team runs. Most
recently TypeScript, PostgreSQL and AWS. [89 decisions written
down](https://jasonsdevspace.com/projects/), each with what it cost, counting those behind my
[shared build tools](https://github.com/jasonsdevspace/tooling/tree/main/docs/decisions). Every
page I ship needs a Lighthouse accessibility score of 100.\
[Projects and decisions](https://jasonsdevspace.com/projects/)

> To talk about a role, email [jasonsdevspace@gmail.com](mailto:jasonsdevspace@gmail.com). U.S. Air
> Force veteran, based in Austin, TX. Open to remote, or hybrid and on-site in Austin. My career
> history is at [jasonsdevspace.com/career](https://jasonsdevspace.com/career/).

## Projects

Each project runs live in your browser, with its code linked beside it.

For ShelfLens, inventory-reservations and design-kit, the problem each one solves and the decisions
behind it, with what each decision turned down or cost, are on
[Projects](https://jasonsdevspace.com/projects/).

### inventory-reservations

Keeps two customers from buying the last unit.\
[Demo](https://jasonsdevspace.com/inventory-reservations/) ·
[Code](https://github.com/jasonsdevspace/inventory-reservations) ·
[Decisions](https://github.com/jasonsdevspace/inventory-reservations/tree/main/docs/decisions)

**The problem.** Two buyers order the last unit at the same moment. With no protection, both see
"1 available" and both orders go through.

**The fix.** The database gives out one lock per item, like a single key to the stockroom. Whoever
holds it checks the shelf, and everyone else waits at the door.

**The result.** The first buyer gets the unit. The second then reads the real count, 0 available,
and is refused.

<p><a href="https://jasonsdevspace.com/inventory-reservations/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/race-dark.svg">
<img alt="The race between buyer A and buyer B in four numbered steps, opening the inventory-reservations demo" src="assets/race-light.svg" width="400">
</picture>
</a></p>

1. Buyer A and buyer B order the last unit at the same moment.
2. The database locks the item for A, and B waits.
3. A's order saves, 1 available becomes 0, and the lock is released.
4. B then reads 0 available, and the order is refused.

The demo runs the service's own code against PostgreSQL in your browser. To step through this race,
choose "Row lock" under "Two buyers, one unit", then press "Next step" until it ends.

### ShelfLens

<p><a href="https://jasonsdevspace.com/shelflens/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/shelflens-dark.webp">
<img alt="The ShelfLens store listing its products beside filters by category and brand, opening the ShelfLens demo" src="assets/shelflens-light.webp" width="720">
</picture>
</a></p>

A product search engine and its store. It forgives typos, knows synonyms and explains why each
result ranks where it does.\
[Demo](https://jasonsdevspace.com/shelflens/) ·
[Code](https://github.com/jasonsdevspace/shelflens) ·
[Decisions](https://github.com/jasonsdevspace/shelflens/tree/main/docs/decisions)

### design-kit

<p><a href="https://design-kit.dev">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/design-kit-dark.webp">
<img alt="The design kit's home page with a light and a dark panel of its controls, opening design-kit.dev" src="assets/design-kit-light.webp" width="720">
</picture>
</a></p>

A design system published on npm and used by my site, the ShelfLens store, Game Table Tally and the
inventory-reservations demo. A test holds its intended color pairings to WCAG AA contrast.\
[Site](https://design-kit.dev) ·
[Code](https://github.com/jasonsdevspace/design-kit) ·
[Decisions](https://github.com/jasonsdevspace/design-kit/tree/main/docs/decisions)

### Game Table Tally

<p><a href="https://gametabletally.com">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/gametabletally-dark.webp">
<img alt="Game Table Tally's home page, with buttons to start or install the app beside a photo of cards and tokens on a table, opening gametabletally.com" src="assets/gametabletally-light.webp" width="720">
</picture>
</a></p>

A card game scorekeeper that runs on one phone passed around the table. Each round of Flip 7, Skyjo
or Wizard takes a few taps, the app applies the game's scoring rules, and once installed it works
with no connection.\
[App](https://gametabletally.com) ·
[Code](https://github.com/jasonsdevspace/gametabletally) ·
[Decisions](https://github.com/jasonsdevspace/gametabletally/tree/main/docs/decisions)

## What I work with

`TypeScript` `React` `Node.js` `PostgreSQL` `AWS` `Docker` `Playwright`

- **Languages:** TypeScript, JavaScript, SQL, Python
- **Front end:** React, React Native, Next.js, Vite, Tailwind CSS, progressive web apps (PWAs),
  design systems, accessibility
- **Back end and data:** Node.js, Fastify, Express, GraphQL, REST APIs, PostgreSQL
- **Cloud and delivery:** AWS, Lambda, Docker, CI/CD, GitHub Actions, feature flags, LaunchDarkly,
  blue/green deploys, preview environments
- **Observability:** Datadog, CloudWatch, New Relic
- **Testing:** Vitest, Jest, Playwright, Testing Library, axe, Lighthouse
- **AI coding tools:** Claude Code, Cursor, Codex, GitHub Copilot, MCP connections, sub-agents and
  agent skills
- **LLM development:** prompt design, tool calling, structured outputs, evals, handling model
  failures and hallucinations, engineering agents with human approval, semantic search and
  embedding-based retrieval, product matching, helping build an MCP server, GitHub Actions AI review
  of PRs, including Dependabot and Renovate updates

## How I work

- **Clarity over cleverness**, in code and in conversation.
- **Decisions written down** as decision records, so they can be revisited rather than argued again.
- **Reviews that ask two questions**, what problem this solves and whether this is a good way to
  solve it.
- **Automated tests and lint rules** the team builds against, and accessibility from the start,
  keyboard first and audited in CI.
- **1:1s for the engineer**, not for the status report.

The leadership habits, each with the moment that taught it, are on
[How I lead](https://jasonsdevspace.com/how-i-work/).

<details>
<summary><strong>How I run delivery</strong></summary>

```mermaid
flowchart TD
    accTitle: Delivery loop, from idea to retro
    accDescr: Idea, scope with product and design, a decision written down, plan and estimate, build, review with QA and UX, release, then a retro that improves the next plan.
    I[Idea] --> S[Scope with product and design]
    S --> W[Decision written down]
    W --> P[Plan and estimate]
    P --> B[Build]
    B --> R[Review with QA and UX]
    R --> L[Release]
    L --> T[Retro]
    T -.-> P
```

Work starts from an agreed scope and a written decision. QA and UX review it before it ships, and
each retro improves the next plan.

</details>
