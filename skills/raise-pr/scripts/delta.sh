#!/usr/bin/env bash
# Lines added, removed and net in a diff, leaving out lockfiles, generated, snapshot and binary files.
# Usage: delta.sh [git diff args]   (default: origin/HEAD...HEAD)
set -euo pipefail
x=':(exclude,glob)**/'
skip=(
  ':(exclude,attr:linguist-generated)' ':(exclude,attr:linguist-generated=true)'
  "$x"{bun.lock,bun.lockb,package-lock.json,npm-shrinkwrap.json,yarn.lock,pnpm-lock.yaml}
  "$x"{Cargo.lock,go.sum,poetry.lock,uv.lock,Pipfile.lock,Gemfile.lock,composer.lock,flake.lock,Package.resolved,pubspec.lock,mix.lock}
  "$x"{_generated,__generated__,generated,__snapshots__}"/**"
  "$x*."{snap,min.js,min.css,map} "$x*.generated.*"
)
git diff --numstat "${@:-origin/HEAD...HEAD}" -- . "${skip[@]}" |
  awk '$1 != "-" { a += $1; r += $2; n++ }
    END { printf "+%d -%d net %+d across %d files\n", a, r, a - r, n }'
