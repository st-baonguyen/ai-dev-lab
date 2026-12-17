#!/usr/bin/env bash
# Create or update GitHub labels with the team's standard colors.
# Usage: ensure-labels.sh <label> [<label> ...]
# Known labels: feature task bug chore develop staging main master
# Unknown labels are rejected so a typo never creates a stray label.
set -eu

color_for() {
  case "$1" in
    feature|task) echo "0e8a16" ;;
    bug)          echo "d93f0b" ;;
    chore)        echo "bfd4f2" ;;
    develop)      echo "1d76db" ;;
    staging)      echo "5319e7" ;;
    main|master)  echo "d93f0b" ;;
    *) return 1 ;;
  esac
}

desc_for() {
  case "$1" in
    feature) echo "New feature" ;;
    task)    echo "Planned task (refactor, perf, test, docs)" ;;
    bug)     echo "Bug fix" ;;
    chore)   echo "Maintenance, tooling, config" ;;
    develop|staging|main|master) echo "PR targets the $1 branch" ;;
  esac
}

[ "$#" -gt 0 ] || { echo "usage: $0 <label>..." >&2; exit 2; }

for name in "$@"; do
  if ! color=$(color_for "$name"); then
    echo "unknown label '$name' (expected: feature task bug chore develop staging main master)" >&2
    exit 1
  fi
  # --force updates color/description if the label already exists
  gh label create "$name" --color "$color" --description "$(desc_for "$name")" --force
done
