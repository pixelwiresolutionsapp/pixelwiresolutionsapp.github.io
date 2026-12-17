#!/bin/bash
# Snapshot the inventory app + database to /tmp (survives sandbox recycles).
# Run after each batch of edits to /home/z/my-project/inventory-app.
set -e
SRC=/home/z/my-project/inventory-app
DST=/tmp/my-project
STAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$DST"
# Mirror code (without heavy build dirs)
rsync -a --delete --exclude node_modules --exclude .next "$SRC/" "$DST/inventory-app/"
# Mirror the database + backups
if [ -d /home/z/my-project/db ]; then
  cp -a /home/z/my-project/db/custom.db "$DST/db/custom.db" 2>/dev/null || { mkdir -p "$DST/db"; cp -a /home/z/my-project/db/custom.db "$DST/db/custom.db"; }
fi
[ -d /home/z/my-project/live-backup ] && cp -a /home/z/my-project/live-backup "$DST/" 2>/dev/null || true
# Rolling tarball backup (keep the last one, named by stamp)
tar -czf "/tmp/inventory-app-$STAMP.tgz" --exclude node_modules --exclude .next -C /home/z/my-project inventory-app db 2>/dev/null || true
# Keep only the 3 most recent tarballs
ls -1t /tmp/inventory-app-*.tgz 2>/dev/null | tail -n +4 | xargs -r rm -f
echo "snapshot ok ($STAMP): code -> $DST/inventory-app, tarball -> /tmp/inventory-app-$STAMP.tgz"
