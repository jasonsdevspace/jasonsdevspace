<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg">
<img alt="Jason Poteet, Engineering Leader · Staff Software Engineer. I lead teams and still ship code. Enterprise eCommerce, data platforms, startups, U.S. Air Force veteran." src="assets/header-light.svg" width="100%">
</picture></p>

<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/stats-dark.svg">
<img alt="Three figures: more than 20 years building software, more than 10 years as tech lead shipping production code, and infinite years as a computer nerd" src="assets/stats-light.svg" width="100%">
</picture></p>

## From engineer to manager, still in the code

I've led and managed teams without stepping away from building.

<p><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/timeline-dark.svg">
<img alt="A career drawn as a git graph, from engineer to tech lead to manager, with the code line running unbroken from 20+ years ago to now" src="assets/timeline-light.svg" width="360">
</picture></p>

## How I can help your team

### Leading a team

More than 20 years building software, more than 10 of them as a tech lead still shipping production
code.

I lead cross-functional teams of engineers, QA and UX, and I hire and grow them. I run 1:1s,
roadmaps and delivery, and I brought my teams onto an AI-assisted planning and review workflow.

[How I lead](https://jasonsdevspace.com/how-i-work/) · [Career
history](https://jasonsdevspace.com/career/)

### Building it myself

Full stack, front end to database to cloud, in whatever the team runs. Most recently TypeScript,
PostgreSQL and AWS.

[Projects and decisions](https://jasonsdevspace.com/projects/)

To talk about a role, email [jasonsdevspace@gmail.com](mailto:jasonsdevspace@gmail.com). U.S. Air
Force veteran, based in Austin, TX. Open to remote, or hybrid and on-site in Austin. My career
history is at [jasonsdevspace.com/career](https://jasonsdevspace.com/career/).

## Projects

Each project runs live in your browser, with how it works and its code linked beside it.

### inventory-reservations

Keeps two customers from buying the last unit.\
[Demo](https://jasonsdevspace.com/inventory-reservations/) · [How it
works](https://jasonsdevspace.com/projects/inventory-reservations/) ·
[Code](https://github.com/jasonsdevspace/inventory-reservations)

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

<table>
<thead>
<tr>
<td width="50%">
<a href="https://jasonsdevspace.com/shelflens/"><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/shelflens-dark.webp">
<img alt="The ShelfLens demo, its store listing products beside filters by category and brand" src="assets/shelflens-light.webp" width="100%">
</picture></a><br>
<strong>ShelfLens</strong><br>
Search that forgives typos and explains its ranking.<br>
<a href="https://jasonsdevspace.com/shelflens/">Demo</a> · <a href="https://jasonsdevspace.com/projects/shelflens/">How it works</a> · <a href="https://github.com/jasonsdevspace/shelflens">Code</a>
</td>
<td width="50%">
<a href="https://design-kit.dev"><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/design-kit-dark.webp">
<img alt="design-kit.dev, the kit's home page with a light and a dark panel of its controls" src="assets/design-kit-light.webp" width="100%">
</picture></a><br>
<strong>design-kit</strong><br>
A design system on npm, used by every project here.<br>
<a href="https://design-kit.dev">Site</a> · <a href="https://jasonsdevspace.com/projects/design-kit/">How it works</a> · <a href="https://github.com/jasonsdevspace/design-kit">Code</a>
</td>
</tr>
</thead>
<tbody>
<tr>
<td width="50%">
<a href="https://gametabletally.com"><picture>
<source media="(prefers-color-scheme: dark)" srcset="assets/gametabletally-dark.webp">
<img alt="gametabletally.com, the app's home page with buttons to start or install it beside a photo of cards on a table" src="assets/gametabletally-light.webp" width="100%">
</picture></a><br>
<strong>Game Table Tally</strong><br>
A card game scorekeeper that works offline.<br>
<a href="https://gametabletally.com">App</a> · <a href="https://jasonsdevspace.com/projects/gametabletally/">How it works</a> · <a href="https://github.com/jasonsdevspace/gametabletally">Code</a>
</td>
<td width="50%">
Every project, the problem each one solves and the decisions behind it.<br>
<a href="https://jasonsdevspace.com/projects/">Projects</a>
</td>
</tr>
</tbody>
</table>

## What I work with

`TypeScript` `React` `Node.js` `PostgreSQL` `AWS` `Docker` `Playwright`

**AI coding tools:** Claude Code, Cursor, Codex, GitHub Copilot, MCP connections, sub-agents and
agent skills

<details>
<summary><strong>Full skills list</strong></summary>

- **Languages:** TypeScript, JavaScript, SQL, Python
- **Front end:** React, React Native, Next.js, Vite, Tailwind CSS, progressive web apps (PWAs),
  design systems, accessibility
- **Back end and data:** Node.js, Fastify, Express, GraphQL, REST APIs, PostgreSQL
- **Cloud and delivery:** AWS, Lambda, Docker, CI/CD, GitHub Actions, feature flags, LaunchDarkly,
  blue/green deploys, preview environments
- **Observability:** Datadog, CloudWatch, New Relic
- **Testing:** Vitest, Jest, Playwright, Testing Library, axe, Lighthouse
- **LLM development:** prompt design, tool calling, structured outputs, evals, handling model
  failures, agents with human approval, embedding-based search, building an MCP server, and AI
  review of pull requests in GitHub Actions

</details>

## How I work

- **Clarity over cleverness**, in code and in conversation.
- **Decisions written down**, so they can be revisited rather than argued again.
- **Reviews that ask** what problem this solves and whether this is a good way to solve it.
- **Tests, lint rules and accessibility** from the start, checked in CI.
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
