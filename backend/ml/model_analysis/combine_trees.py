#!/usr/bin/env python3
"""
Collate a folder of tree PNGs into a single grid image.
Output is saved in 'backend/ml/model_results/all_trees_collated.png'.
This file is automatically run with pipeline.py.
"""
import logging
import math
from pathlib import Path
from typing import List, Tuple

from PIL import Image

# === CONFIG ===
INPUT_FOLDER = Path('backend/ml/model_analysis/trees')
OUTPUT_FILE = Path('backend/ml/model_results/all_trees_collated.png')
CANVAS_COLOR = 'white'


# === IMPLEMENTATION ===

def gather_images(folder: Path) -> List[Path]:
    """
    Given folder, return list of image paths
    """
    images = sorted(folder.glob('*.png'))
    if not images:
        raise FileNotFoundError(f"No PNGs found in {folder}")
    return images


def compute_grid(n: int) -> Tuple[int, int]:
    """
    Given num of images, we return square dimensions that fit these images
    """
    cols = math.ceil(math.sqrt(n))
    rows = math.ceil(n / cols)
    return cols, rows


def make_collage(image_paths: List[Path], cols: int, rows: int) -> Image.Image:
    """
    Load each image and paste them into squarish canvas from the compute grid function
    Assumes all images are the same size.
    """
    # Open the first image to get width and height
    first_img = Image.open(image_paths[0])
    w, h = first_img.size

    # Create an empty canvas
    canvas = Image.new('RGB', (w * cols, h * rows), CANVAS_COLOR)

    for idx, img_path in enumerate(image_paths):
        img = Image.open(img_path)
        x = (idx % cols) * w
        y = (idx // cols) * h
        canvas.paste(img, (x, y))

    return canvas


def main() -> None:
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s',
    )

    logging.info("Gathering images from %s", INPUT_FOLDER)
    image_paths = gather_images(INPUT_FOLDER)

    cols, rows = compute_grid(len(image_paths))
    logging.info("Arranging %d images into %d cols × %d rows", len(image_paths), cols, rows)

    collage = make_collage(image_paths, cols, rows)

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    collage.save(OUTPUT_FILE)
    logging.info("Saved collage to %s", OUTPUT_FILE)


if __name__ == '__main__':
    main()
