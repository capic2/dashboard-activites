#!/usr/bin/env bash
set -euo pipefail

export NX_DAEMON=false

validation_targets=(build lint type-check)
validation_targets_csv=$(IFS=,; echo "${validation_targets[*]}")
test_targets=(test test-storybook)
test_targets_csv=$(IFS=,; echo "${test_targets[*]}")
projects_json=$(pnpm exec nx show projects --exclude=e2e --json)
projects=$(node -e 'console.log(JSON.parse(process.argv[1]).join(","))' "$projects_json")

if [[ -z "$projects" ]]; then
  echo "Nx found no projects to validate."
  exit 1
fi

project_count=$(node -e 'console.log(process.argv[1].split(",").filter(Boolean).length)' "$projects")
echo "Nx found $project_count project(s) to validate."

echo "Running ${validation_targets[*]} on the selected Nx projects: $projects"
# Validate every project while reusing only task results with matching Nx input hashes.
pnpm exec nx run-many --targets="$validation_targets_csv" --projects="$projects" --parallel=5 --outputStyle=stream

echo "Running ${test_targets[*]} on every selected Nx project: $projects"
# Keep Vitest and its browser workers on this runner instead of distributing them through Nx Cloud.
export NX_NO_CLOUD=true
pnpm exec nx run-many --targets="$test_targets_csv" --projects="$projects" --parallel=1 --outputStyle=stream
