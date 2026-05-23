#!/usr/bin/env python3
"""
python3 backend/ml/pipeline.py to run the whole model trainign process
Orchestrate the end-to-end ML pipeline by running each step in sequence:
 1. Generate training data
 2. Hyperparameter search
 3. Train LightGBM model
 4. Visualize a single tree
 5. Collate all trees
 6. Plot feature importance

Adjust the CONFIG block as needed. Ensure Docker is up for Node steps.
"""
import logging
import subprocess
import sys
from pathlib import Path
from typing import List, Tuple

# === CONFIG ===
# Each tuple is (description, command list)
PIPELINE_STEPS: List[Tuple[str, List[str]]] = [
    ("Generating training data…",       ["docker-compose", "exec", "backend", "node", "ml/pipeline/generate_training_data.js"]),
    ("Running hyperparameter search…",  ["python3",                "backend/ml/pipeline/hyperparam_search.py", "--trials", "100"]),
    ("Training LightGBM model…",        ["python3",                "backend/ml/pipeline/train_lgbm.py"]),
    ("Visualizing a single tree…",      ["python3",                "backend/ml/model_analysis/single_tree_view.py"]),
    ("Collating all trees…",            ["python3",                "backend/ml/model_analysis/combine_trees.py"]),
    ("Visualizing feature importance…", ["python3",                "backend/ml/model_analysis/view_importance_chart.py"]),
]

# === IMPLEMENTATION ===
def run_step(description: str, cmd: List[str]) -> None:
    """
    Execute a single pipeline step, aborting on error.
    """
    logging.info(description)
    try:
        subprocess.run(cmd, check=True)
    except subprocess.CalledProcessError as e:
        logging.error("Step failed [%s]: %s", description, " ".join(cmd))
        sys.exit(e.returncode)


def main() -> None:
    # Configure structured logging
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s"
    )

    logging.info("Starting ML pipeline with %d steps", len(PIPELINE_STEPS))
    for desc, cmd in PIPELINE_STEPS:
        run_step(desc, cmd)
    logging.info("Pipeline complete!")

    
if __name__ == "__main__":
    main()
