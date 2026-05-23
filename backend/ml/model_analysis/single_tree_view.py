#!/usr/bin/env python3
"""
We generate a PNG for each tree from the model
This is run automatically by pipeline.py
"""
import logging
from pathlib import Path
from typing import Optional

import lightgbm as lgb

# === CONFIG ===

# Model Path
MODEL_FILE = Path('backend/src/models/lgbm_rec_model.txt')

# Directory where PNGs will be written (will be cleared first).
OUTPUT_DIR = Path('backend/ml/model_analysis/trees')

# Graphviz settings:
DPI = 300             # resolution in dots-per-inch
WIDTH = 6.0           # minimum canvas width (in inches)
HEIGHT = 4.0          # minimum canvas height (in inches)
SHOW_INFO = ["split_gain", "internal_count", "leaf_count"]

# === IMPLEMENTATION ===

def clear_output_dir(dir_path: Path) -> None:
    """
    Remove all existing .png files in the given directory
    Allows us to rerun model without worrying about differing tree counts
    """
    logging.info("Clearing existing PNGs in %s …", dir_path)
    dir_path.mkdir(parents=True, exist_ok=True)
    for png in dir_path.glob("*.png"):
        try:
            png.unlink()
            logging.debug("Removed %s", png)
        except Exception as e:
            logging.warning("Failed to remove %s: %s", png, e)


def render_all_trees(
    model_file: Path,
    output_dir: Path,
    dpi: int,
    width: float,
    height: float,
    show_info: Optional[list] = None,
) -> None:
    """
    Load the LightGBM model and render each tree into output_dir as tree_{idx}.png.
    """
    show_info = show_info or SHOW_INFO
    logging.info("Loading model from %s …", model_file)
    bst = lgb.Booster(model_file=str(model_file))

    num_trees = bst.num_trees()
    logging.info("Model has %d trees; rendering to %s …", num_trees, output_dir)

    for idx in range(num_trees):
        graph = lgb.create_tree_digraph(
            bst,
            tree_index=idx,
            show_info=show_info,
            graph_attr={
                "dpi": str(dpi),
                "rankdir": "LR",
                "pad": "1",
                "size": f"{width},{height}!",
                "ratio": "fill",
            },
            node_attr={
                "shape": "box",
                "style": "rounded,filled",
                "fillcolor": "#E8F6FF",
                "color": "#333333",
                "fontname": "Helvetica",
                "fontsize": "10",
            },
            edge_attr={
                "color": "#666666",
                "arrowsize": "0.6",
                "fontname": "Helvetica",
                "fontsize": "8",
            },
        )

        out_path = output_dir / f"tree_{idx}.png"
        graph.render(filename=str(out_path.with_suffix('')), format="png", cleanup=True)
        logging.debug("Rendered tree %d → %s", idx, out_path)


def main():
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
    )
    clear_output_dir(OUTPUT_DIR)
    render_all_trees(
        model_file=MODEL_FILE,
        output_dir=OUTPUT_DIR,
        dpi=DPI,
        width=WIDTH,
        height=HEIGHT,
    )
    logging.info("All trees rendered successfully.")


if __name__ == "__main__":
    main()
