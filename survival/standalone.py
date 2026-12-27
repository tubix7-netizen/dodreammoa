"""Export only this game as a self-contained HTML file for offline play."""
import base64
import json
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
renderer = "\n".join((here / name).read_text(encoding="utf-8") for name in ("handlight.js", "relief.js", "wilds.js", "lantern.js", "prologue.js"))
models = {f.stem: base64.b64encode(f.read_bytes()).decode("ascii")
          for f in sorted((here / "art" / "night").glob("*.svm"))}
js = (here / 'game.js').read_text(encoding='utf-8')
css = (here / 'game.css').read_text(encoding='utf-8')
portal = (here.parent / 'index.html').read_text(encoding='utf-8')
verses, _ = json.JSONDecoder().raw_decode(portal.split('window.REVV=', 1)[1])
ending = [v for v in verses if (v[0], v[1]) in {(2,10), (7,14), (7,16), (7,17)}]

def embed(path):
    return "data:image/webp;base64," + base64.b64encode(path.read_bytes()).decode("ascii")

assets = {f.stem: embed(f) for f in (here / "art").glob("*.webp")}
assets.pop("valley", None)  # Portal selection card only.
assets.pop("fp-props", None)  # All field objects use geometry in first person.
# The first-person characters now use articulated geometry drawn in game.js.
for name in ("archer", "brute", "close", "runner", "shade", "town", "whisper"):
    assets.pop("fp-" + name, None)
for name in ("brute", "runner", "shade", "whisper"):
    assets.pop("actors-" + name, None)
for name in ('gate', 'profiles', 'sanctuary', 'shutter', 'morning'):
    css = css.replace('art/' + name + '.webp', assets.pop(name))
# Sound files travel inside the page too; game.js reads window.SV_AUDIO first.
credits = "\n\n".join(p.read_text(encoding="utf-8") for p in (
    here / "audio" / "CREDITS.txt", here / "blender" / "MATERIALS.md"
)).replace("</", r"<\/")
audio = {f.relative_to(here / "audio").with_suffix("").as_posix():
         "data:audio/mpeg;base64," + base64.b64encode(f.read_bytes()).decode("ascii")
         for f in sorted((here / "audio").rglob("*.mp3"))
         if f.parent.name != "amb" or f.stem not in {"rainroom", "sea"}}  # Retired title ambiences.
js = js.replace('"survival/art/actors-"+key+".webp"', 'embeddedArt["actors-"+key]')
for stem in assets:
    js = js.replace(f'"survival/art/{stem}.webp"', f'embeddedArt[{json.dumps(stem)}]')
# The portal and standalone game deliberately have independent saves.
js = js.replace('="dm-surv-', '="offline-surv-')
renderer = renderer.replace('"survival/art/night/"', '""')
assert 'survival/art/' not in js+renderer
page = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>환난에서 살아남기 · 드림모아</title>
<style>
*{{box-sizing:border-box}}
body{{margin:0;background:#071419}}
button{{font:inherit}}
button:disabled{{opacity:.45}}
button.w{{width:100%}}
{css}
#sv .sv-back{{display:none}}
</style>
</head>
<body><main id="sv"></main>
<script>
window.REVV={json.dumps(ending,ensure_ascii=False)};
const embeddedArt={json.dumps(assets)};
window.SV_AUDIO={json.dumps(audio)};
window.SV_MODELS={json.dumps(models)};
{renderer}
{js}
survInit();
</script>
<script type="text/plain" id="credits">
{credits}
</script>
</body></html>"""
output = Path(sys.argv[1] if len(sys.argv) > 1 else "Survival.html")
output.write_text(page, encoding="utf-8")
print(output, output.stat().st_size)
