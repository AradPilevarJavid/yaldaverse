#!/usr/bin/env bash
# Unknown changes must run verification. Only explicitly designated docs are excluded.
set -euo pipefail

report() {
  printf 'relevant=%s\n' "$1" >> "$GITHUB_OUTPUT"
}

case "$GITHUB_EVENT_NAME" in
  pull_request) base="${BASE_SHA:-}" ;;
  push) base="${BEFORE_SHA:-}" ;;
  *) report true; exit 0 ;;
esac

head="${GITHUB_SHA:-}"
if [[ ! "$base" =~ ^[0-9a-f]{40}$ || ! "$head" =~ ^[0-9a-f]{40}$ ]]; then
  report true
  exit 0
fi

changed_files=$(mktemp)
trap 'rm -f "$changed_files"' EXIT
# Compare the checked-out commit to its event base. Disable rename detection so
# moving production files into an ignored directory still triggers verification.
if ! git diff --name-only --no-renames -z "$base" "$head" -- > "$changed_files"; then
  echo 'Unable to compare commits; running full verification.' >&2
  report true
  exit 0
fi

while IFS= read -r -d '' path; do
  case "$path" in
    docs/*|assets/*|.github/ISSUE_TEMPLATE/*|.github/PULL_REQUEST_TEMPLATE/*|.github/PULL_REQUEST_TEMPLATE.md|.github/pull_request_template.md|.github/agents/*|.github/instructions/*|.github/copilot-instructions.md)
      continue ;;
    */*) ;; # All other nested paths, including production Markdown assets.
    *.md) continue ;; # Root-level documentation, including AGENTS.md.
  esac
  report true
  exit 0
done < "$changed_files"

report false
