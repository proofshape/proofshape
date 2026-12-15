# Contributing

For the project description, the standing rules, the story workflow and the definition of done,
read `AGENTS.md` first, then `stories/README.md`.

## How changes reach `main`

Since D-087 (2026-12-14), `main` has no branch protection: no approval, passing check or
up-to-date branch is required, and the author merges their own pull request. Changes still go
through a pull request, because CI runs only on pull requests. Look at the checks before
merging; nothing stops a merge when one fails.

## Changing `contracts/openapi.yaml`

`contracts/` is the shared surface the capture app and the reconstruction service both build
against. D-031's extra rule for changing it, both other members' approval at a sprint boundary,
ended with the course (D-087).
