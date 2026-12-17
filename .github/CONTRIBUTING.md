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
npm runs no install scripts, and the README tests. The tests hold every image to alt text, every
picture to a dark and a light version, every file the README names to one the repository holds,
and every image to a source inside the repository.

## Pull requests

A pull request follows the template. Pull requests are squashed, so the title becomes the commit on
the default branch, and the title and the body both pass the commit message check. The body says
what changed and why, with no counts, no checklist and no notes to the reviewer, and ends with
"Closes #N", or "Part of #N" when the issue has more to do.

## Security

Report a security issue privately, as the [security policy](SECURITY.md) says, not in a public
issue.
