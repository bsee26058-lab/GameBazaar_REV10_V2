#!/bin/bash
# Bundles React + the app + the compiled Tailwind CSS into ONE html file with no outside dependencies.
set -e
cd "$(dirname "$0")"
mkdir -p dist ../public
node tw-build.mjs
NODE_PATH=/opt/npm-tools/node_modules /opt/npm-tools/node_modules/.bin/esbuild src/entry.js --bundle --minify --format=iife --target=es2019 --outfile=dist/app.js --define:process.env.NODE_ENV='"production"' --log-level=warning
python3 - <<'PY'
js = open('dist/app.js', encoding='utf-8').read().replace('</script', '<\\/script')
css = open('dist/tw.css', encoding='utf-8').read().replace('</style', '<\\/style')
t = open('template.html', encoding='utf-8').read()
open('../public/index.html', 'w', encoding='utf-8').write(t.replace('/*CSS*/', css).replace('/*APP*/', js))
PY
ls -la ../public/index.html
