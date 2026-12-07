#!/bin/sh
set -eu

PREFIX=/home/andrsyza/.local
PROJECT=/home/andrsyza/.config/volume-osd

for node_bin in "$HOME"/.nvm/versions/node/*/bin; do
  if [ -x "$node_bin/node" ]; then
    PATH="$node_bin:$PATH"
  fi
done
export PATH="$PREFIX/bin:$PROJECT/node_modules/.bin:$PATH"
export GI_TYPELIB_PATH="$PREFIX/lib64/girepository-1.0:$PREFIX/lib/girepository-1.0${GI_TYPELIB_PATH:+:$GI_TYPELIB_PATH}"
export LD_LIBRARY_PATH="$PREFIX/lib64:$PREFIX/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"

cd "$PROJECT"
exec "$PREFIX/bin/ags" run "$PROJECT/app.ts"
