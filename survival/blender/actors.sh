#!/bin/bash
# Requires Blender 4.3, ImageMagick with WebP, bash and Node.
set -eu
cd "$(dirname "$0")/.."
mkdir -p art
if [[ $# -eq 0 ]]; then
    render="$(mktemp -d)"
    trap 'rm -rf -- "$render"' EXIT
    blender -b -t 3 -P blender/actors.py -- "$render"
else
    render="$1"
fi
# Build editable contact sheet separately with blender -b -P blender/actors.py -- "$PWD/blender" scene
# Three 20-row pages keep the tallest sheet below 4096 physical pixels.
magick "$render/actors-pilgrim.png" -channel RGB -blur 0x.54 -unsharp 0x.9+1.12+.03 +channel -crop 1344x4000 +repage -quality 82 -define webp:method=4 art/actors-pilgrim-%d.webp
for name in shade brute runner whisper town; do
    magick "$render/actors-$name.png" -channel RGB -blur 0x.52 +channel -filter Lanczos -resize 62.5% -channel RGB -unsharp 0x.72+1+.03 +channel -define webp:method=4 -quality 83 "art/actors-$name.webp"
done
magick "$render/actors-gear.png" -channel RGB -blur 0x.52 +channel -filter Lanczos -resize 75% -channel RGB -unsharp 0x.85+.9+.03 +channel -quality 91 art/actors-gear.webp
magick "$render/actors-tools.png" -channel RGB -blur 0x.52 +channel -quality 92 art/actors-tools.webp
node - "$render/actors-pins.json" <<'JS'
const fs=require('fs');
const path="game.js";
const pins=fs.readFileSync(process.argv[2],"utf8");
const code=fs.readFileSync(path,"utf8");
fs.writeFileSync(path,code.replace(/^var actorSockets=.*;$/m,"var actorSockets="+pins+";"));
JS
