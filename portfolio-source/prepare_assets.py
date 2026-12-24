#!/usr/bin/env python3
"""Extract local assets once for production; strip EXIF/IPTC/GPS while preserving artwork and watermarks.

Images retain their proportions, transparent backgrounds and original source metadata.
Run when adding or replacing source photographs / assets. Production builds require
only Node.js, not Pillow.
"""
import base64, io, json, re, shutil
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "web-assets"
OUT.mkdir(exist_ok=True)

def optimise(blob, name, max_side=1600, quality=85):
    with Image.open(io.BytesIO(blob)) as image:
        image = ImageOps.exif_transpose(image)
        image.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        image = image.convert("RGBA" if image.mode in ("RGBA", "LA") or "transparency" in image.info else "RGB")
        file = name + ".webp"
        image.save(OUT / file, "WEBP", quality=quality, method=6, exif=b"", xmp=b"")
        return dict(src=file, width=image.width, height=image.height)

assets = json.loads((ROOT/"assets.js").read_text().removeprefix("const assets=").strip().removesuffix(";"))
for name, asset in assets.items():
    assert re.fullmatch(r"[A-Za-z0-9-]+", name), name
    mime, raw = asset["src"].split(",", 1)
    assert mime.startswith("data:image/") and ";base64" in mime
    asset.update(optimise(base64.b64decode(raw, validate=True), name, 480 if name.startswith("logo-") else 1600, 93 if name.startswith("logo-") else 87))
portrait = optimise((ROOT/"portrait.jpg").read_bytes(), "portrait", 1400, 88)
gallery = json.loads((ROOT/"gallery.json").read_text())
for item in gallery:
    file = Path(item["file"])
    assert file.name == str(file) and file.suffix == ".webp"
    item.update(optimise((ROOT/"gallery"/file).read_bytes(), file.stem.replace("_","-"), 1400, 86))
for f in (ROOT/"fonts").iterdir():
    if f.is_file(): shutil.copyfile(f, OUT/f.name)
(OUT/"manifest.json").write_text(json.dumps({"assets":assets,"portrait":portrait,"gallery":gallery},ensure_ascii=False,indent=2)+"\n")
print("Optimised", len(assets)+len(gallery)+1, "images;", sum(f.stat().st_size for f in OUT.iterdir()),"bytes including fonts")
