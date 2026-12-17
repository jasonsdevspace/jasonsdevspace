# Contributing

This repository holds the GitHub profile README, its images and the checks that hold them. Everyone
taking part follows the [code of
conduct](https://github.com/jasonsdevspace/.github/blob/main/CODE_OF_CONDUCT.md).

## Setting up and running the checks

You need [Node.js 24](https://nodejs.org/) and Git. The version is in `.nvmrc`, so `nvm use` picks
it.

```bash
git clone https://github.com/jasonsdevspace/jasonsdevspace.git
cd jasonsdevspace
npm ci
npm run prepare
npm run verify
```

`npm run prepare` sets up two hooks, one that lints and formats the staged files and one that holds
each commit message to the house style. It runs by name, since the `.npmrc` turns npm's install
scripts off and npm skips `prepare` with them.

`npm run verify` runs what CI runs on every pull request: the type check, the lint rules, the
formatting, a prose check, a check that everything names the Node version in `.nvmrc`, a check that
npm runs no install scripts and fetches no package from git or an address, and the README tests. The
tests hold every image to alt text, every picture to a dark and a light version, every file the
README names to one the repository holds, every image to a source inside the repository, and every
screenshot to its byte budget.

## Retaking the screenshots

The pictures of ShelfLens, design-kit and Game Table Tally are screenshots of each live site in its
light and dark theme, taken by a script and committed. CI never takes them, so they change only when
someone retakes them after a site changes the way it looks.

```bash
npx playwright install chromium
npm run screenshots
```

The first command downloads the browser the script drives. It runs once, since installing the
packages leaves the browser out. The second takes every picture in one run and writes them to
`assets`. Look at each before committing, then run `npm run verify`, whose README tests hold each
picture to its byte budget.

## Drawing the images

The header card, stats band, career timeline and race are drawn by a script in `draw`, from the
design kit's tokens with the portfolio's brand colors over them, in the portfolio's own fonts with
every letter drawn as a path. `npm run draw` redraws every image into `assets`, and a test fails
when a committed image is not what the script draws. The decision records each public repository
holds are counted by `npm run decisions` into `draw/decisions.json`, which the stats band and the
README's text are held to, so the tests never need the network. Run it, then `npm run draw`, when a
repository adds a record.

## Writing

Every file is held to one style, which the prose check enforces: no em dashes, no semicolons joining
clauses, American spelling, no issue numbers in comments, and no notes about the process, such as a
list of what is left to do, in anything a reader sees. A commit message says what changed and why in
plain sentences, held to the same prose rules, and names the work rather than whatever tool wrote
it, which the prose check's `check-commit-message` command enforces. CI runs it on a pull request's
title and body.

## Issues

Issues follow the repository's templates, for a piece of work, a parent issue that holds several,
and a bug. Each piece of work says what is wrong or missing, what is already settled, and criteria a
test or a look can check. A bug says what happens, what should happen, how to see it and where.

## Pull requests

A pull request follows the template. Pull requests are squashed, so the title becomes the commit on
the default branch, and the title and the body both pass the commit message check. The body says
what changed and why, with no counts, no checklist and no notes to the reviewer, and ends with
"Closes #N", or "Part of #N" when the issue has more to do. "Closes" is repeated before each issue a
pull request finishes, since GitHub reads only the first otherwise.

## Security

Report a security issue privately, as the [security policy](SECURITY.md) says, not in a public
issue.
