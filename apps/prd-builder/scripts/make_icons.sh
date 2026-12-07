#!/bin/bash
# Renders build/icon.svg into the app's icon files: build/icon.png (1024 px), build/icon.icns (macOS, 16–1024 px)
# and build/icon.ico (Windows, 16–256 px). Uses Playwright's Chromium (a dev dependency) to draw each size from
# the vector, iconutil (macOS) for the .icns, and Python's standard library for the .ico.
# Run from apps/prd-builder:  bash scripts/make_icons.sh
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat > "$work/render.mjs" <<'JS'
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
const [work] = process.argv.slice(2)
const svg = readFileSync('build/icon.svg', 'utf8')
const full = svg.replace('viewBox="0 0 1024 1024"', 'viewBox="100 100 824 824"')  // Windows icons fill their square
const browser = await chromium.launch()
const page = await browser.newPage()
async function shot(markup, size, out) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;background:transparent">${markup.replace(/width="1024" height="1024"/, `width="${size}" height="${size}"`)}</body></html>`)
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
}
for (const s of [16, 32, 64, 128, 256, 512, 1024]) await shot(svg, s, `${work}/mac_${s}.png`)
for (const s of [16, 24, 32, 48, 64, 128, 256]) await shot(full, s, `${work}/win_${s}.png`)
await browser.close()
JS
cp "$work/render.mjs" ./.make-icons-render.mjs
trap 'rm -rf "$work" ./.make-icons-render.mjs' EXIT
node ./.make-icons-render.mjs "$work"
cp "$work/mac_1024.png" build/icon.png
if command -v iconutil >/dev/null; then
  mkdir "$work/icon.iconset"
  for pair in 16:icon_16x16 32:icon_16x16@2x 32:icon_32x32 64:icon_32x32@2x 128:icon_128x128 256:icon_128x128@2x \
              256:icon_256x256 512:icon_256x256@2x 512:icon_512x512 1024:icon_512x512@2x; do
    cp "$work/mac_${pair%%:*}.png" "$work/icon.iconset/${pair#*:}.png"
  done
  iconutil -c icns "$work/icon.iconset" -o build/icon.icns
else
  echo "iconutil not found (it ships with macOS): build/icon.icns left as it is" >&2
fi
python3 - "$work" <<'PY'
import pathlib, struct, sys
work = pathlib.Path(sys.argv[1]); sizes = [16, 24, 32, 48, 64, 128, 256]
pngs = [(work / f'win_{s}.png').read_bytes() for s in sizes]
entries, offset = b'', 6 + 16 * len(sizes)
for s, data in zip(sizes, pngs):
    entries += struct.pack('<BBBBHHII', s % 256, s % 256, 0, 0, 1, 32, len(data), offset); offset += len(data)
pathlib.Path('build/icon.ico').write_bytes(struct.pack('<HHH', 0, 1, len(sizes)) + entries + b''.join(pngs))
PY
echo "build/icon.png, build/icon.icns, build/icon.ico written from build/icon.svg"
