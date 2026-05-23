"""
Automated hyperparameter optimization for LightGBM ranking using Optuna, using Bayesian Optimisation.
This script runs a study to maximize NDCG@5 on a validation set,
and writes the best hyperparameters to disk. 
This script is also autorun by pipeline.py.
"""
import json
import logging
from pathlib import Path
from typing import Any, Dict, Tuple

import optuna
from optuna.study import Study
from optuna.trial import Trial

from utils import load_data, train_model

# === CONFIG ===
TRAINING_DATA_PATH = Path('backend/ml/artifacts/training_data.csv')
BEST_PARAMS_PATH   = Path('backend/ml/artifacts/best_params.json')
N_TRIALS           = 100
N_JOBS             = 4


# === IMPLEMENTATION ===
def objective(trial):
    """
    Optuna objective function: samples LightGBM hyperparameters,
    trains on the training set, and returns validation NDCG@5.
    """
    params: Dict[str, Any] = {
        'objective': 'lambdarank',
        'metric': 'ndcg',
        #––– learning rate: not too tiny (so splits happen early), not too large
        'learning_rate': trial.suggest_loguniform('learning_rate', 1e-3, 1e-1),

        #––– tree complexity: allow up to ~100 leaves
        'num_leaves': trial.suggest_int('num_leaves', 31, 512),
        'max_depth':  trial.suggest_int('max_depth', 3, 15),

        #––– leaf data: ensures splits but not over fragmentation
        'min_data_in_leaf': trial.suggest_int('min_data_in_leaf', 1, 100),

        #––– only split when there’s a bit of gain
        'min_gain_to_split': trial.suggest_uniform('min_gain_to_split', 1e-4, 1.0),

        #––– feature/bagging fractions: standard randomization to reduce overfit
        'feature_fraction': trial.suggest_uniform('feature_fraction', 0.4, 1.0),
        'bagging_fraction': trial.suggest_uniform('bagging_fraction', 0.4, 1.0),
        'bagging_freq':     trial.suggest_int('bagging_freq', 0, 10),

        #––– regularization: avoid extremes but allow both L1/L2 smoothing
        'lambda_l1': trial.suggest_loguniform('lambda_l1', 1e-6, 10.0),
        'lambda_l2': trial.suggest_loguniform('lambda_l2', 1e-6, 10.0),

        'verbose': -1
    }
    logging.debug("Trial %d parameters: %s", trial.number, params)

    # Load data and train
    train_data, val_data = load_data(TRAINING_DATA_PATH)
    bst, _ = train_model(params, train_data, val_data)

    # Return validation metric
    score = bst.best_score['valid']['ndcg@5']
    logging.info("Trial %d NDCG@5 = %.5f", trial.number, score)
    return score


def run_study() -> Tuple[Study, Dict[str, Any]]:
    """
    Create and execute an Optuna study, returning the study object
    and the best hyperparameters.
    """
    study = optuna.create_study(
        direction='maximize',
        sampler=optuna.samplers.TPESampler(),
        pruner=optuna.pruners.SuccessiveHalvingPruner()
    )
    logging.info("Starting optimization: %d trials, %d parallel jobs", N_TRIALS, N_JOBS)
    study.optimize(objective, n_trials=N_TRIALS, n_jobs=N_JOBS)
    best_params = study.best_trial.params
    logging.info("Best trial: #%d with NDCG@5=%.5f", study.best_trial.number, study.best_value)
    return study, best_params


def save_best_params(params: Dict[str, Any], path: Path) -> None:
    """
    Serialize and save the best parameters as JSON.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8') as f:
        json.dump(params, f, indent=2)
    logging.info("Saved best parameters to %s", path)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )
    try:
        study, best_params = run_study()
        save_best_params(best_params, BEST_PARAMS_PATH)
    except Exception as e:
        logging.exception("Optimization failed: %s", e)
        exit(1)


if __name__ == '__main__':
    main()