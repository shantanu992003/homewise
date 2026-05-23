#!/usr/bin/env python3
"""
Plot the top-N feature importances from a LightGBM model.
Basically the factors that are most important for our splits
Saves the chart to the configured output file.
This script is automatically run by pipeline.py.
"""
import logging
from pathlib import Path

import lightgbm as lgb
import matplotlib.pyplot as plt
import numpy as np

# === CONFIG ===
MODEL_FILE       = Path('backend/src/models/lgbm_rec_model.txt')
OUTPUT_FILE      = Path('backend/ml/model_results/feature_importance.png')
TOP_N_FEATURES   = 10
IMPORTANCE_TYPE  = 'gain'      
CHART_TITLE      = f'Top {TOP_N_FEATURES} Feature Importances ({IMPORTANCE_TYPE})'
DPI              = 300
FIGURE_SIZE      = (8, 6)       # width, height in inches


# === IMPLEMENTATION ===
def load_model(path: Path) -> lgb.Booster:
    """
    Load a LightGBM Booster from the given file path.
    Raises FileNotFoundError if the file does not exist.
    """
    if not path.is_file():
        raise FileNotFoundError(f"Model file not found: {path}")
    return lgb.Booster(model_file=str(path))


def plot_importance_chart(
    model: lgb.Booster,
    top_n: int,
    importance_type: str,
    title: str,
) -> plt.Figure:
    """
    Generate a matplotlib Figure containing the feature-importance bar chart.
    Later saved in model results
    """
    ax = lgb.plot_importance(
        model,
        max_num_features=top_n,
        importance_type=importance_type,
        title=title,
    )
    ax.set_xscale('function', functions=(np.sqrt, lambda x: x**2))
    fig = ax.get_figure()
    fig.set_size_inches(*FIGURE_SIZE)
    fig.tight_layout()
    return fig


def save_figure(fig: plt.Figure, path: Path, dpi: int) -> None:
    """
    Save the given Figure to disk at the specified path and DPI.
    Creates parent directories if needed.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=dpi)
    logging.info("Saved feature importance chart to %s", path)


def main() -> None:
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )

    logging.info("Loading model from %s", MODEL_FILE)
    model = load_model(MODEL_FILE)

    logging.info("Generating feature importance chart (top %d, type=%s)",
                 TOP_N_FEATURES, IMPORTANCE_TYPE)
    fig = plot_importance_chart(
        model,
        top_n=TOP_N_FEATURES,
        importance_type=IMPORTANCE_TYPE,
        title=CHART_TITLE
    )
    

    save_figure(fig, OUTPUT_FILE, DPI)


if __name__ == "__main__":
    main()
