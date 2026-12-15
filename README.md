**Engineering Leader · Staff Software Engineer**

I lead teams and still ship code, for government, enterprise, and startup work. U.S. Air Force veteran.

I lead cross-functional teams of engineers, QA and UX, and I hire and grow them, while staying close to the code. I build with AI coding tools every day, and I brought my teams onto an AI-assisted planning and review workflow. Leading or coding, my focus is the same: reduce complexity, make the next change safe, and help the team ship work they are proud of.

> To talk about a role, email [jasonsdevspace@gmail.com](mailto:jasonsdevspace@gmail.com). Based in Austin, TX. Open to remote, hybrid or on-site.

## How I can help your team

**Leading a team.** Cross-functional teams of engineers, QA and UX. Hiring, 1:1s, roadmaps and delivery. [How I lead](https://jasonsdevspace.com/how-i-work/)

**Building it myself.** Full stack, front end to database to cloud, in whatever the team runs. Most recently TypeScript, PostgreSQL and AWS. Decisions written down, with what each one cost. [Projects and decisions](https://jasonsdevspace.com/projects/)

## Projects

Each link opens the project live in your browser, and the code for each is in my pinned repositories.

### inventory-reservations

Keeps two customers from buying the last unit. [Demo](https://jasonsdevspace.com/inventory-reservations/) · [Code](https://github.com/jasonsdevspace/inventory-reservations)

**The problem.** Two shoppers order the last unit at the same moment. With no protection, both see "1 left" and both orders go through.

**The fix.** The database gives out one lock per item, like a single key to the stockroom. Whoever holds it checks the shelf, and everyone else waits at the door.

**The result.** The first shopper gets the unit. The second then sees the real count, 0, and the order is refused.

```mermaid
sequenceDiagram
    accTitle: Two shoppers order the last unit
    accDescr: The database locks the item for shopper A, so shopper B waits, then sees 0 left and is refused.
    participant A as Shopper A
    participant B as Shopper B
    participant D as Database
    A->>D: Order last unit
    B->>D: Same moment
    Note over D: Locked for A
    rect rgba(128, 128, 128, 0.15)
        Note over B,D: B waits for the lock
        Note over D: 1 left becomes 0, saved
        D-->>A: Order placed
        Note over D: Lock released
    end
    Note over D: B's turn, 0 left
    D-->>B: Refused, 0 left
```

1. Shopper A and shopper B order the last unit at the same moment.
2. The database locks the item for A, and B waits.
3. A's order saves, 1 left becomes 0, and the lock is released.
4. B then reads 0 left, and the order is refused.

The demo runs this code against PostgreSQL in your browser.

### ShelfLens

A product search engine and its store. It forgives typos, knows synonyms and explains why each result ranks where it does. [Demo](https://jasonsdevspace.com/shelflens/) · [Code](https://github.com/jasonsdevspace/shelflens)

### design-kit

A design system published on npm and used by my site, the ShelfLens store, Game Table Tally and the inventory-reservations demo. A test holds its intended color pairings to WCAG AA contrast. [Live](https://design-kit.dev) · [Code](https://github.com/jasonsdevspace/design-kit)

### Game Table Tally

A card game scorekeeper that runs on one phone passed around the table. Each round of Flip 7, Skyjo or Wizard takes a few taps, the app applies the game's scoring rules, and once installed it works with no connection. [Live](https://gametabletally.com) · [Code and decision records](https://github.com/jasonsdevspace/gametabletally)

For ShelfLens, inventory-reservations and design-kit, the problem each one solves and the decisions behind it, with what each turned down or cost, are on [Projects](https://jasonsdevspace.com/projects/).

## What I work with

`TypeScript` `React` `Node.js` `PostgreSQL` `AWS` `Docker` `Playwright`

- **Languages:** TypeScript, JavaScript, SQL, Python
- **Front end:** React, React Native, Next.js, Vite, Tailwind CSS, progressive web apps (PWAs), design systems, accessibility
- **Back end and data:** Node.js, Fastify, Express, GraphQL, REST APIs, PostgreSQL
- **Cloud and delivery:** AWS, Lambda, Docker, CI/CD, GitHub Actions, feature flags, LaunchDarkly, blue/green deploys, preview environments
- **Observability:** Datadog, CloudWatch, New Relic
- **Testing:** Vitest, Jest, Playwright, Testing Library, axe, Lighthouse
- **AI coding tools:** Claude Code, Cursor, Codex, GitHub Copilot, MCP connections, sub-agents and agent skills
- **LLM development:** prompt design, tool calling, structured outputs, evals, handling model failures and hallucinations, engineering agents with human approval, semantic search and embedding-based retrieval, product matching, helping build an MCP server, GitHub Actions AI review of PRs, including Dependabot and Renovate updates

## How I work

- **Clarity over cleverness**, in code and in conversation.
- **Decisions written down** as decision records, so they can be revisited rather than argued again.
- **Reviews that ask two questions:** what problem is this solving, and is this a good way to solve it.
- **Automated tests and lint rules** the team builds against, and accessibility from the start, keyboard first and audited in CI.
- **1:1s for the engineer**, not for the status report.

<details>
<summary>How I run delivery</summary>

```mermaid
flowchart TD
    accTitle: How I run delivery
    accDescr: Idea, scope with product and design, a decision written down, plan and estimate, build, review with QA and UX, release, then a retro that improves the next plan.
    I[Idea] --> S[Scope with product and design]
    S --> W[Decision written down]
    W --> P[Plan and estimate]
    P --> B[Build]
    B --> R[Review, QA and UX check]
    R --> L[Release]
    L --> T[Retro]
    T -. improves the next plan .-> P
```

Design and planning come before code. QA and UX review the work before it ships, and every retro improves the next plan.

</details>

The leadership habits, each with the moment that taught it, are on [How I lead](https://jasonsdevspace.com/how-i-work/).
