#!/usr/bin/env python3
"""Optimiza copias locales del catálogo conservando nombres/formato. Requiere Pillow.
Revisar diffs y resultado visual antes de commitear. No modifica PNG original grande sin --apply.
"""
import argparse
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1] / "public" / "img"
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--apply",action="store_true")
    args=parser.parse_args()
    for path in sorted(ROOT.glob("*")):
        if path.suffix.lower() not in {".jpg",".png",".webp",".avif"}:
            continue
        with Image.open(path) as source:
            img=ImageOps.exif_transpose(source)
            limit=(1200,800) if path.stem=="huerto" else (256,256) if path.stem=="logo" else (640,640)
            img.thumbnail(limit,Image.Resampling.LANCZOS)
            output=BytesIO()
            fmt=source.format
            if fmt=="JPEG":
                img.convert("RGB").save(output,"JPEG",quality=82,optimize=True,progressive=True)
            elif fmt=="PNG":
                img.save(output,"PNG",optimize=True)
            elif fmt=="WEBP":
                img.save(output,"WEBP",quality=82,method=6)
            else:
                print(path.name,"omitido: formato",fmt)
                continue
        data=output.getvalue()
        old=path.stat().st_size
        print(path.name,old,"->",len(data),"bytes",img.size)
        if args.apply and len(data)<old:
            tmp=path.with_suffix(path.suffix+".tmp")
            tmp.write_bytes(data)
            tmp.replace(path)
if __name__=="__main__":
    main()
