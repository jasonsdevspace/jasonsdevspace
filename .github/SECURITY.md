# Security

## Reporting a vulnerability

Please report security issues privately through
[GitHub's private vulnerability reporting](https://github.com/jasonsdevspace/jasonsdevspace/security/advisories/new)
rather than in a public issue.

## Supported versions

Nothing here is published or released. GitHub shows the profile from the default branch, so a fix
lands there and reaches the profile as soon as it merges.

## What is in scope

The repository holds the README, the images under `assets/` that it draws, and the checks that hold
them, which run on a developer's machine and in CI and are never deployed. Reports are welcome,
especially an image that runs script or loads anything from outside the repository, a link that
leads somewhere other than it says, or a way for a pull request to pass the checks while breaking
the rules they hold.

## Dependencies and licenses

Nothing here ships a dependency. Everything the repository installs is a tool for checking it. Among
them, a CSS parser that the test tool brings in is under the Mozilla Public License, accepted for a
tool that runs only in development.
