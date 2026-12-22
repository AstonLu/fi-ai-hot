# Cold read

A second model reads only a pull request's diff, writes its own summary, and compares it with the
PR title and description. A mismatch, or a review that could not run, fails the check.

This folder is the one copy. Other repositories call it from here (this repository is public).

## Add it to a repository

1. Add the repository secret `COLD_READ_ANTHROPIC_KEY` (an Anthropic API key).
2. Save this as `.github/workflows/cold-read.yml`. Replace `<sha>` with a commit of this
   repository that has this folder, so a later change here never runs unreviewed there.

```yaml
name: Cold read
on:
  pull_request:
    types: [opened, synchronize, reopened, edited, ready_for_review]
  workflow_dispatch:
    inputs:
      pr:
        description: Pull request number whose branch this run is started on
        required: true
permissions:
  contents: read
  pull-requests: write
concurrency:
  group: cold-read-${{ github.event.pull_request.number || inputs.pr }}
  cancel-in-progress: true
jobs:
  cold-read:
    if: github.event_name == 'workflow_dispatch' || github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: AstonLu/fi-ai-hot/.github/actions/cold-read@<sha>
        with:
          anthropic-key: ${{ secrets.COLD_READ_ANTHROPIC_KEY }}
          pr: ${{ inputs.pr }}
```

3. To block merges, require the status check `cold-read` on the default branch (a ruleset).

The job id `cold-read` is the check name. This is a step, not a reusable workflow, so the check
keeps that name instead of becoming "caller / called".

A pull request opened by a workflow with the built-in token starts no `pull_request` run. Start
the check by hand on its branch: `gh workflow run cold-read.yml --ref <branch> -f pr=<n>`.
