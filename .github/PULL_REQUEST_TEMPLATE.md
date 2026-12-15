## What this does

<!-- One or two sentences. -->

## Story

<!-- Link the story file, e.g. stories/F/F-02.md -->

## Definition of done

- [ ] Story's `Owner:` names the person(s) who did the work, as `@github-handle`s, identically in
      the story file and its `stories/README.md` row (D-037)
- [ ] Runs from a clean checkout
- [ ] Has one automated test or one written manual check
- [ ] Completion record filled in on the story file (who, date, PR #, actual hours)
- [ ] **Story `State:` set to `Done` in this PR** — a commit on this branch, not a follow-up —
      **and the matching row in `stories/README.md` updated to `Done` in the same commit.**
      `python3 scripts/check_story_states.py --fix` run and committed too. **This has slipped on
      three consecutive merges already (R-02, R-01, R-03); see D-038.** If an AI assistant is
      finishing this PR, it pushes this commit itself rather than leaving it for whoever merges.
- [ ] CI is green on the last commit. Nothing blocks a merge on a failing check any more (D-087).

See `AGENTS.md` → *Definition of done* for the full rule.
