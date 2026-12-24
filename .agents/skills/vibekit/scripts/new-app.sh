#!/usr/bin/env bash
set -euo pipefail

repo_name="${1:?Usage: new-app.sh repo-name}"
if [[ ! "$repo_name" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ || "$repo_name" == *.git ]]; then
    echo "Use letters, digits, dots, underscores or hyphens for the repo name." >&2
    exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
template_dir="$(cd "$script_dir/../../../.." && pwd -P)"
source_repo="${VIBEKIT_TEMPLATE_URL:-https://github.com/prayangshuuu/vibekit.js.git}"

if [[ -f "$template_dir/drizzle.config.ts" ]] && git -C "$template_dir" rev-parse --verify HEAD >/dev/null 2>&1; then
    source_repo="${VIBEKIT_TEMPLATE_URL:-$template_dir}"
fi

if [[ -e "$repo_name" || -L "$repo_name" ]]; then
    echo "A file or folder named $repo_name already exists." >&2
    exit 1
fi

git clone --single-branch --branch main -- "$source_repo" "$repo_name"
git -C "$repo_name" remote remove origin
(cd "$repo_name" && pwd -P)
