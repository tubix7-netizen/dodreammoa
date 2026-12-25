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
# Four 20-row pages, 126 × 150 pixels per frame, below 4096 px per texture.
for name in pilgrim tunic cloak; do
    magick "$render/actors-$name.png" -channel RGB -blur 0x.44 +channel -crop 1344x4000 +repage -filter Lanczos -resize 75% -channel RGB -unsharp 0x.76+1.06+.03 +channel -quality 86 -define webp:method=4 "art/actors-$name-%d.webp"
done
# Falling, rising, kneeling, drinking and breathing: two more pages each.
for name in pilgrim tunic cloak; do
    magick "$render/actors-$name-more.png" -channel RGB -blur 0x.44 +channel -crop 1344x4000 +repage -filter Lanczos -resize 75% -channel RGB -unsharp 0x.76+1.06+.03 +channel -quality 86 -define webp:method=4 -scene 4 "art/actors-$name-%d.webp"
done
# Weapon work: lunge, stab, pound, rise, reap and swing, pages 6 and 7.
for name in pilgrim tunic cloak; do
    magick "$render/actors-$name-arms.png" -channel RGB -blur 0x.44 +channel -crop 1344x4000 +repage -filter Lanczos -resize 75% -channel RGB -unsharp 0x.76+1.06+.03 +channel -quality 86 -define webp:method=4 -scene 6 "art/actors-$name-%d.webp"
done
for name in shade brute runner whisper town legion informer legion-fall informer-fall; do
    magick "$render/actors-$name.png" -channel RGB -blur 0x.52 +channel -filter Lanczos -resize 62.5% -channel RGB -unsharp 0x.72+1+.03 +channel -define webp:method=4 -quality 83 "art/actors-$name.webp"
done
magick "$render/actors-gear.png" -channel RGB -blur 0x.52 +channel -filter Lanczos -resize 75% -channel RGB -unsharp 0x.85+.9+.03 +channel -quality 91 art/actors-gear.webp
magick "$render/actors-tools.png" -channel RGB -blur 0x.52 +channel -quality 92 art/actors-tools.webp
node - "$render/actors-pins.json" "$render/actors-pins-more.json" "$render/actors-pins-arms.json" <<'JS'
const fs=require('fs');
const path="game.js";
const pins=JSON.stringify(process.argv.slice(2,5).flatMap(f=>JSON.parse(fs.readFileSync(f,"utf8"))));
const code=fs.readFileSync(path,"utf8");
fs.writeFileSync(path,code.replace(/^var actorSockets=.*;$/m,"var actorSockets="+pins+";"));
JS
