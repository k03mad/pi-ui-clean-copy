#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
repo=$PWD

home=$(mktemp -d "${TMPDIR:-/tmp}/pi-demo.XXXXXXXX")
trap 'rm -rf -- "$home"' EXIT
export HOME="$(cd "$home" && pwd -P)"
export PI_CODING_AGENT_DIR="$HOME/.pi/agent"
unset PI_SESSION_TEMP PI_SESSION_DIR
mkdir -p "$PI_CODING_AGENT_DIR" "$HOME/project"
printf '%s\n' '{"theme":"dark","quietStartup":true,"tuiMode":"fullscreen","fullscreenCopyOnSelect":true,"fullscreenExitOutput":"resume-hint"}' > "$PI_CODING_AGENT_DIR/settings.json"
cd "$HOME/project"

args=(--offline --model openai/gpt-5 --no-extensions --no-mcp --no-approve --no-skills
  --no-context-files --no-prompt-templates --fork "$repo/demo/session.jsonl")
if [[ ${1:-} != --before ]]; then
  args+=(-e "$repo/index.ts")
fi
pi "${args[@]}"
