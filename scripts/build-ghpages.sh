#!/bin/bash
# Build the GitHub Pages static export (admin dashboard + storefront).
# The Next.js static export cannot include API routes, so they are moved
# out temporarily, the app is built with BUILD_TARGET=github-pages, the
# output is copied into docs/, API routes are restored, and the pure-HTML
# storefront (docs/index.html) is regenerated from the live API data.
set -e

cd /home/z/my-project
API_URL="${NEXT_PUBLIC_API_URL:-https://temporary-snappy-beryl-va7pr0z.vercel.app}"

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

# 3. Replace Next.js export artifacts in docs/ WITHOUT deleting other files
#    (docs/download/images and logo.jpg must survive).
#    _next/ and admin/ are replaced wholesale so stale chunks (which may
#    contain old credentials) never linger on the live site.
echo "Copying export to docs/..."
rm -rf docs/_next docs/admin
cp -r out/_next docs/_next
cp -r out/admin docs/admin
# other export artifacts (txt manifests etc.)
for f in out/*.txt; do
  [ -e "$f" ] && cp "$f" docs/
done

# 4. Regenerate the pure-HTML storefront (overwrites docs/index.html)
echo "Rebuilding static storefront..."
python3 scripts/build-static.py

echo "GitHub Pages build complete."
