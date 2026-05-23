#!/usr/bin/env python3
"""
Model Training steps:
 1. Load best hyperparameters
 2. Extract feature names
 3. Train LightGBM ranking model
 4. Save model and stats
 5. Compute SHAP top-3 per instance
 6. Plot NDCG curve
 7. Export model to ONNX

Pipeline.py auto runs this
"""
import json
import logging
from pathlib import Path
from typing import Dict, List

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import lightgbm as lgb
import shap
import onnxmltools
from onnxmltools.convert.common.data_types import FloatTensorType

from utils import load_data, train_model  # adjust import to your module

# === CONFIG ===
# Paths
ARTIFACTS_DIR       = Path('backend/ml/artifacts')
TRAINING_CSV        = ARTIFACTS_DIR / 'training_data.csv'
BEST_PARAMS_PATH    = ARTIFACTS_DIR / 'best_params.json'
FEATURE_NAMES_PATH  = ARTIFACTS_DIR / 'feature_names.txt'
FEATURE_STATS_PATH  = ARTIFACTS_DIR / 'feature_stats.json'
SHAP_TOP3_PATH      = ARTIFACTS_DIR / 'shap_top3.csv'

MODEL_DIR           = Path('backend/src/models')
LGBM_MODEL_TXT      = MODEL_DIR / 'lgbm_rec_model.txt'
ONNX_MODEL_PATH     = MODEL_DIR / 'ranker_CURRENT.onnx'

NDCG_CURVE_PATH     = Path('backend/ml/model_results/ndcg_curve.png')

# Numeric features for stats
NUMERIC_FEATURES = [
    'capitalGrowthPotential',
    'rentalYield',
    'schoolProximity',
    'transportProximity',
]

# matplotlib figure size
FIG_SIZE            = (8, 5)


def load_hyperparameters(path: Path) -> Dict[str, any]:
    """
    Load and ensure ranking objective & metric in best_params.json.
    """
    params = json.loads(path.read_text(encoding='utf-8'))
    params.update({
        'objective': 'lambdarank',
        'metric':    'ndcg',
        'verbose':   -1
    })
    logging.info("Loaded hyperparameters from %s", path)
    return params


def write_feature_names(df: pd.DataFrame, path: Path) -> List[str]:
    """
    Extract feature columns and put in feature_names.txt.
    """
    feature_cols = [c for c in df.columns if c not in ('userId', 'propertyId', 'label')]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('\n'.join(feature_cols) + '\n', encoding='utf-8')
    logging.info("Wrote %d feature names to %s", len(feature_cols), path)
    return feature_cols


def train_and_save_lgbm(params: Dict[str, any],
                        feature_cols: List[str],
                        csv_path: Path) -> (lgb.Booster, Dict[str, any]):
    """
    Load data, train model with early stopping, save the model,
    and return both the Booster and the evaluation history.
    """
    train_data, val_data = load_data(csv_path)
    bst, evals_result    = train_model(params, train_data, val_data)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    bst.save_model(str(LGBM_MODEL_TXT))
    logging.info("Saved LightGBM model to %s (best iteration: %d)",
                 LGBM_MODEL_TXT, bst.best_iteration)
    return bst, evals_result


def write_feature_stats(df: pd.DataFrame, path: Path) -> None:
    """
    Compute mean/std for numeric features and write to JSON.
    """
    stats: Dict[str, Dict[str, float]] = {
        f: {"min": float(df[f].min()), "max": float(df[f].max())}
        for f in NUMERIC_FEATURES
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(stats, indent=2), encoding='utf-8')
    logging.info("Wrote feature stats to %s", path)


def compute_and_save_shap_top3(df: pd.DataFrame,
                               feature_cols: List[str],
                               bst: lgb.Booster,
                               out_path: Path) -> None:
    """
    Compute SHAP values for each row in df[feature_cols], pick top-3 features by |SHAP|,
    and save those feature names to CSV.
    """
    logging.info("Computing SHAP values on %d rows…", len(df))
    explainer   = shap.TreeExplainer(bst)
    X           = df[feature_cols]
    shap_values = explainer.shap_values(X)  # shape: [n_rows, n_features]

    top3 = []
    for row in shap_values:
        idxs = np.argsort(np.abs(row))[::-1][:3]
        top3.append([feature_cols[i] for i in idxs])

    shap_df = pd.DataFrame(top3, columns=['shap1','shap2','shap3'])
    out_path.parent.mkdir(parents=True, exist_ok=True)
    shap_df.to_csv(out_path, index=False)
    logging.info("Wrote SHAP top-3 CSV to %s", out_path)


def plot_ndcg(evals: Dict[str, any], best_iter: int, out_path: Path) -> None:
    """
    Plot NDCG curves for train/valid and mark best iteration.
    """
    plt.figure(figsize=FIG_SIZE)
    for ds, metrics in evals.items():
        for name, vals in metrics.items():
            plt.plot(vals, label=f"{ds} {name}")
    plt.axvline(best_iter, linestyle='--', label=f"Best iter: {best_iter}")
    plt.xlabel('Boosting Round')
    plt.ylabel('NDCG')
    plt.title('LightGBM Evaluation Metrics')
    plt.legend()
    plt.tight_layout()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(out_path)
    plt.close()
    logging.info("Saved NDCG curve to %s", out_path)


def export_to_onnx(feature_cols: List[str], lgbm_txt: Path, out_path: Path) -> None:
    """
    Reload model as regression, convert to ONNX, and save.
    This circumvents lambdarank-specific operators.
    """
    lines = lgbm_txt.read_text(encoding='utf-8').splitlines()
    modified = [
        'objective=regression' if ln.startswith('objective=') else ln
        for ln in lines
    ]
    model_str = '\n'.join(modified) + '\n'

    bst_reg      = lgb.Booster(model_str=model_str)
    initial_type = [('float_input', FloatTensorType([None, len(feature_cols)]))]
    onnx_model   = onnxmltools.convert_lightgbm(bst_reg, initial_types=initial_type)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open('wb') as f:
        f.write(onnx_model.SerializeToString())
    logging.info("Exported ONNX model to %s", out_path)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )

    # 0) Load the full DataFrame once
    df = pd.read_csv(TRAINING_CSV)

    # 1) Hyperparams → params
    params = load_hyperparameters(BEST_PARAMS_PATH)

    # 2) Extract & write feature names
    feature_cols = write_feature_names(df, FEATURE_NAMES_PATH)

    # 2.5) feature npy file for background info data
    logging.info("Saving npy training features file.")
    X = df[feature_cols].to_numpy(dtype=np.float32)
    np.save(ARTIFACTS_DIR / 'training_features.npy', X)

    # 3) Train & save LightGBM
    bst, evals_result = train_and_save_lgbm(params, feature_cols, TRAINING_CSV)

    # 4) Write normalization stats
    write_feature_stats(df, FEATURE_STATS_PATH)

    # 5) Compute SHAP top-3 explanations
    compute_and_save_shap_top3(df, feature_cols, bst, SHAP_TOP3_PATH)

    # 6) Plot NDCG curve
    # Determine best iteration
    valid_ndcg = evals_result['valid']['ndcg@5']
    best_iter = (max(valid_ndcg.keys())
                 if isinstance(valid_ndcg, dict)
                 else valid_ndcg.index(max(valid_ndcg)))
    plot_ndcg(evals_result, best_iter, NDCG_CURVE_PATH)

    # 7) Export to ONNX
    export_to_onnx(feature_cols, LGBM_MODEL_TXT, ONNX_MODEL_PATH)

    logging.info("Pipeline complete.")


if __name__ == '__main__':
    main()
