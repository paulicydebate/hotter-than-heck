#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false
target=https://hotter-than-heck.paulicydebate.workers.dev
cf=(npx --yes wrangler@4.176.0)
verify() {
  curl -fsS "$target/" | cmp - dist/index.html
  for asset in dist/assets/*.js dist/assets/*.css; do
    curl -fsS "$target/${asset#dist/}" | cmp - "$asset"
  done
  test "$(curl -sS -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -H 'Origin: https://example.org' -d '{}' "$target/api/arena")" = 403
}
case "${1:-}" in
  redirect)
    verify
    dir=$(mktemp -d)
    trap 'rm -rf "$dir"' EXIT
    printf '/* %s/ 302\n' "$target" > "$dir/_redirects"
    printf 'Hotter Than Heck has moved.\n' > "$dir/404.html"
    "${cf[@]}" pages deploy "$dir" --project-name=99percent --branch=main
    exit ;;
  check|deploy) ;;
  *) echo "Use check, deploy, or redirect" >&2; exit 2 ;;
esac
node -e "const b=require('./src/data/question-bank.json'); if(b.questions.length!==6058 || b.categories.length!==91) throw Error('Expected the approved private bank with 6058 questions and 91 categories')"
git check-ignore -q src/data/question-bank.json
npm ci
npm run build
for suite in scripts/*.mjs; do node "$suite"; done
test ! -e .wrangler/arena-assets/_redirects
args=(deploy --config wrangler.production.jsonc --name hotter-than-heck)
"${cf[@]}" "${args[@]}" --dry-run
if [[ $1 = deploy ]]; then
  "${cf[@]}" "${args[@]}"
  verify
fi
