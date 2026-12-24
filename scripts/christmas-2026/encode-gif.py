"""Encode the Christmas 2026 header frames into a looping GIF and save the social poster.

Usage: python3 encode-gif.py <frames_dir> <gif_path> <poster_path> <frame_ms>

Frames are rendered at 2x and downsampled for crisp text. Every frame shares one palette, so pixels that
do not change stay identical: Pillow then stores only the changed region and marks the rest transparent.
A fixed grain pattern, the same on every frame, stands in for dithering to keep the glow free of banding
without making static pixels flicker between frames.
"""

import sys
from pathlib import Path

from PIL import Image, ImageChops

GIF_SIZE = (640, 320)
POSTER_SIZE = (1200, 630)

# Brand colours that cover too little area to survive median cut on their own (the purple node, gold, ivory).
RESERVED_COLOURS = [
    (124, 58, 237),
    (139, 92, 246),
    (109, 52, 214),
    (88, 44, 170),
    (64, 34, 122),
    (245, 206, 134),
    (240, 212, 154),
    (233, 201, 139),
    (255, 246, 222),
    (255, 255, 255),
]

# One index is left free so Pillow can use it for transparent, unchanged pixels.
MAX_COLOURS = 255
GRAIN_SIGMA = 2.4


def build_palette(frames: list[Image.Image]) -> Image.Image:
    samples = frames[:: max(1, len(frames) // 10)]
    strip = Image.new("RGB", (GIF_SIZE[0], GIF_SIZE[1] * len(samples)))
    for index, frame in enumerate(samples):
        strip.paste(frame, (0, GIF_SIZE[1] * index))

    sampled = strip.quantize(colors=MAX_COLOURS - len(RESERVED_COLOURS), method=Image.Quantize.MEDIANCUT)
    sampled_colours = sampled.getpalette()[: (MAX_COLOURS - len(RESERVED_COLOURS)) * 3]
    palette = Image.new("P", (1, 1))
    palette.putpalette(sampled_colours + [channel for colour in RESERVED_COLOURS for channel in colour])

    return palette


def main() -> None:
    frames_dir, gif_path, poster_path, frame_ms = Path(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4])
    grain = Image.effect_noise(GIF_SIZE, GRAIN_SIGMA)
    grain_rgb = Image.merge("RGB", (grain, grain, grain))
    frames = [
        ImageChops.add(Image.open(path).convert("RGB").resize(GIF_SIZE, Image.Resampling.LANCZOS), grain_rgb, 1.0, -128)
        for path in sorted(frames_dir.glob("frame-*.png"))
    ]
    palette = build_palette(frames)
    quantized = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]

    quantized[0].save(
        gif_path,
        save_all=True,
        append_images=quantized[1:],
        duration=frame_ms,
        loop=0,
        optimize=True,
        disposal=1,
    )

    poster = Image.open(frames_dir / "poster.png").convert("RGB").resize(POSTER_SIZE, Image.Resampling.LANCZOS)
    poster.save(poster_path, optimize=True)


if __name__ == "__main__":
    main()
