#!/bin/bash
# Build only the public storefront for GitHub Pages. The management app lives on Vercel.
# The Next.js static export cannot include API routes, so they are moved
# out temporarily, the app is built with BUILD_TARGET=github-pages, the
# output is copied into docs/, API routes are restored, and the pure-HTML
# storefront (docs/index.html) is regenerated from the live API data.
set -e

cd /home/z/my-project
API_URL="${NEXT_PUBLIC_API_URL:-https://pixelwire-inv.vercel.app}"

API_DIR="src/app/api"
TMP_DIR="$(mktemp -d)"

restore() {
  if [ -d "$TMP_DIR/api" ]; then
    rm -rf "$API_DIR"
    mv "$TMP_DIR/api" "$API_DIR"
  fi
}
trap restore EXIT

# 1. Move API routes out of the build
if [ -d "$API_DIR" ]; then
  mv "$API_DIR" "$TMP_DIR/api"
fi

# 2. Static export build
echo "Building Next.js static export (API backend: $API_URL)..."
BUILD_TARGET=github-pages NEXT_PUBLIC_API_URL="$API_URL" npx next build

# 3. Publish only storefront assets. Never copy the old Next.js admin export.
#    Existing customer images and the logo in docs/ are preserved.
echo "Copying storefront assets to docs/..."
rm -rf docs/_next docs/admin
cp -r out/_next docs/_next
mkdir -p docs/admin
cat > docs/admin/index.html <<'ADMIN_REDIRECT'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta http-equiv="refresh" content="0;url=https://pixelwire-inv.vercel.app/admin">
  <title>PixelWire Admin moved</title>
  <script>window.location.replace("https://pixelwire-inv.vercel.app/admin");</script>
</head>
<body>
  <p>The old GitHub Pages admin has been retired.</p>
  <p><a href="https://pixelwire-inv.vercel.app/admin">Continue to PixelWire Admin</a></p>
</body>
</html>
ADMIN_REDIRECT
# other export artifacts (txt manifests etc.)
for f in out/*.txt; do
  [ -e "$f" ] && cp "$f" docs/
done

# 4. Regenerate the pure-HTML storefront (overwrites docs/index.html)
echo "Rebuilding static storefront..."
python3 scripts/build-static.py

echo "GitHub Pages build complete."
