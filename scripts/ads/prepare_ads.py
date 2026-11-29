#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
NOYS ad image preparer
Reads original image files from _ads-source and writes responsive
WebP variants (and animated GIF/WebP variants when supported) to generated/.
Original files are never modified or deleted.
"""
from pathlib import Path

try:
    from PIL import Image, ImageOps, ImageSequence, features
except ImportError:
    print("کتابخانه Pillow نصب نیست. فایل run.bat را اجرا کنید تا نصب شود.")
    raise SystemExit(1)

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parents[1]
SOURCE_DIR = ROOT / "_ads-source"
OUTPUT_DIR = ROOT / "assets" / "img" / "ads" / "generated"

# اندازه‌های خروجی پیشنهادی برای اجزای تصویری تبلیغات.
# هر اندازه دو نسخه دارد: fit (بدون برش) و crop (پرکردن قاب با برش مرکزی).
PRESETS = {
    "desktop": (1200, 600),
    "mobile": (640, 480),
    "square": (800, 800),
}
SUPPORTED = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".gif"}
WEBP_QUALITY = 86
WEBP_METHOD = 6


def safe_stem(path: Path) -> str:
    return "".join(c if c.isalnum() or c in "-_." else "-" for c in path.stem).strip("-") or "ad"


def prepare_static(image: Image.Image, target: tuple[int, int], mode: str) -> Image.Image:
    image = ImageOps.exif_transpose(image).convert("RGBA")
    if mode == "crop":
        return ImageOps.fit(image, target, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    return ImageOps.contain(image, target, method=Image.Resampling.LANCZOS)


def save_still(source: Path, out_base: str) -> int:
    with Image.open(source) as original:
        frame = ImageOps.exif_transpose(original).convert("RGBA")
        count = 0
        for preset, size in PRESETS.items():
            for mode in ("fit", "crop"):
                result = prepare_static(frame, size, mode)
                destination = OUTPUT_DIR / f"{out_base}-{preset}-{mode}.webp"
                result.save(destination, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
                count += 1
        return count


def resized_frames(source: Path, target: tuple[int, int], mode: str):
    with Image.open(source) as im:
        durations = []
        frames = []
        for frame in ImageSequence.Iterator(im):
            durations.append(frame.info.get("duration", im.info.get("duration", 100)))
            rgba = frame.convert("RGBA")
            if mode == "crop":
                rgba = ImageOps.fit(rgba, target, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
            else:
                rgba = ImageOps.contain(rgba, target, method=Image.Resampling.LANCZOS)
            frames.append(rgba)
        loop = im.info.get("loop", 0)
    return frames, durations, loop


def save_animated(source: Path, out_base: str) -> int:
    count = 0
    webp_anim = features.check("webp_anim")
    for preset, size in PRESETS.items():
        for mode in ("fit", "crop"):
            frames, durations, loop = resized_frames(source, size, mode)
            if not frames:
                continue
            if webp_anim:
                destination = OUTPUT_DIR / f"{out_base}-{preset}-{mode}.webp"
                frames[0].save(
                    destination, "WEBP", save_all=True, append_images=frames[1:],
                    duration=durations, loop=loop, quality=WEBP_QUALITY,
                    method=WEBP_METHOD
                )
            # GIF is also retained as a widely compatible animated format.
            gif_destination = OUTPUT_DIR / f"{out_base}-{preset}-{mode}.gif"
            gif_frames = []
            for frame in frames:
                rgba = frame.convert("RGBA")
                alpha = rgba.getchannel("A")
                rgb = Image.new("RGB", rgba.size, (255, 255, 255))
                rgb.paste(rgba, mask=alpha)
                pal = rgb.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
                palette = pal.getpalette() or []
                palette += [0] * (768 - len(palette))
                pal.putpalette(palette[:768])
                transparent = alpha.point(lambda value: 255 if value < 128 else 0)
                pal.paste(255, mask=transparent)
                pal.info["transparency"] = 255
                gif_frames.append(pal)
            gif_frames[0].save(
                gif_destination, "GIF", save_all=True, append_images=gif_frames[1:],
                duration=durations, loop=loop, optimize=True, disposal=2,
                transparency=255
            )
            count += 1 + (1 if webp_anim else 0)
    if not webp_anim:
        print("  هشدار: نسخه Pillow این سیستم از WebP متحرک پشتیبانی نمی‌کند؛ خروجی GIF ساخته شد.")
    return count


def main() -> int:
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    sources = sorted(
        p for p in SOURCE_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED and not p.name.startswith(".")
    )
    if not sources:
        print("فایلی برای پردازش پیدا نشد.")
        print(f"لطفاً عکس یا GIF را داخل این پوشه قرار دهید:\n{SOURCE_DIR}")
        return 0

    print("NOYS | آماده‌سازی خودکار تصاویر تبلیغاتی")
    print(f"تعداد فایل‌های ورودی: {len(sources)}")
    print(f"پوشه خروجی: {OUTPUT_DIR}\n")
    total = 0
    for source in sources:
        out_base = safe_stem(source)
        try:
            with Image.open(source) as im:
                animated = getattr(im, "is_animated", False) and getattr(im, "n_frames", 1) > 1
            if animated:
                made = save_animated(source, out_base)
            else:
                made = save_still(source, out_base)
            total += made
            print(f"✓ {source.name}: {made} خروجی ساخته شد.")
        except Exception as exc:
            print(f"✗ خطا در فایل {source.name}: {exc}")

    print(f"\nپایان پردازش. تعداد خروجی‌های ساخته‌شده: {total}")
    print("فایل‌های اصلی پوشه source بدون تغییر باقی مانده‌اند.")
    print("برای استفاده در سایت، خروجی مناسب را بعداً در تنظیمات کمپین معرفی کنید.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
