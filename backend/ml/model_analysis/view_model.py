#!/usr/bin/env python3
"""
Load an ONNX model and print its graph to stdout (or optionally save to a file).
This script is designed to be run as part of pipeline.py. Adjust CONFIG as needed.
"""
import logging
from pathlib import Path
from typing import Optional
import onnx
from onnx import ModelProto

# ─── CONFIGURATION ─────────────────────────────────────────────────────────────
MODEL_FILE   = Path('backend/src/models/ranker_CURRENT.onnx')
OUTPUT_FILE  = Path('backend/ml/model_results/ranker_graph.txt')
# ────────────────────────────────────────────────────────────────────────────────

def load_model(path: Path) -> ModelProto:
    """
    Load and return an ONNX model from disk.
    Raises FileNotFoundError if the file is missing.
    """
    if not path.is_file():
        raise FileNotFoundError(f"ONNX model not found: {path}")
    return onnx.load(str(path))


def get_graph_text(model: ModelProto) -> str:
    """
    Return a human-readable representation of the ONNX graph.
    """
    return onnx.helper.printable_graph(model.graph)


def save_text(text: str, path: Path) -> None:
    """
    Save the given text to `path`, creating parent dirs if necessary.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8')
    logging.info("Saved graph text to %s", path)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )

    logging.info("Loading ONNX model from %s", MODEL_FILE)
    model = load_model(MODEL_FILE)

    logging.info("Extracting printable graph")
    graph_text = get_graph_text(model)

    # Print to stdout
    print(graph_text)

    # Optionally save to file
    if OUTPUT_FILE:
        save_text(graph_text, OUTPUT_FILE)


if __name__ == '__main__':
    main()
