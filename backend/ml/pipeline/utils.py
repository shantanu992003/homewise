"""
Load training data, split into grouped LightGBM datasets, train a LambdaMART model,
and save the trained booster to disk.

LambdaMART is lambdarank + Multiple Additive Regression Tree model

This script is invoked by pipeline.py. Adjust CONFIG as needed.
"""

import logging
from pathlib import Path
from typing import Tuple, Dict, Any

import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import GroupShuffleSplit

# === CONFIG ===
TRAINING_CSV        = Path('backend/ml/artifacts/training_data.csv')
MODEL_OUTPUT_PATH   = Path('src/models/lgbm_rec_model.txt')
TEST_SIZE           = 0.2
RANDOM_STATE        = 66
NUM_BOOST_ROUND     = 500
EARLY_STOPPING_ROUNDS = 50

# === IMPLEMENTATION ===

def load_data(csv_path: Path, 
              test_size: float = TEST_SIZE, 
              random_state: int = RANDOM_STATE
             ) -> Tuple[lgb.Dataset, lgb.Dataset]:
    """
    Load CSV into a DataFrame, split by user groups, and return LightGBM Datasets
    with correct grouping for LambdaMART.
    """
    df = pd.read_csv(csv_path)
    feature_cols = [c for c in df.columns if c not in ('userId', 'propertyId', 'label')]

    gss = GroupShuffleSplit(test_size=test_size, random_state=random_state)
    train_idx, val_idx = next(gss.split(df, groups=df['userId']))
    train_df, val_df = df.iloc[train_idx], df.iloc[val_idx]

    train_group = train_df.groupby('userId').size().values
    val_group   = val_df.groupby('userId').size().values

    train_data = lgb.Dataset(
        train_df[feature_cols],
        label=train_df['label'],
        group=train_group
    )
    val_data = lgb.Dataset(
        val_df[feature_cols],
        label=val_df['label'],
        group=val_group,
        reference=train_data
    )

    logging.info(
        "Loaded data: %d train rows (%d groups), %d val rows (%d groups)",
        len(train_df), len(train_group), len(val_df), len(val_group)
    )
    return train_data, val_data


def train_model(params: Dict[str, Any],
                train_data: lgb.Dataset,
                val_data: lgb.Dataset,
                num_boost_round: int = NUM_BOOST_ROUND,
                early_stopping_rounds: int = EARLY_STOPPING_ROUNDS
               ) -> Tuple[lgb.Booster, Dict[str, Any]]:
    """
    Train a LightGBM ranking model with LambdaMART and return the booster
    and the evaluation history.
    """
    evals_result: Dict[str, Any] = {}
    logging.info(
        "Starting training: %d rounds, early stopping %d",
        num_boost_round, early_stopping_rounds
    )
    bst = lgb.train(
        params,
        train_data,
        num_boost_round=num_boost_round,
        valid_sets=[train_data, val_data],
        valid_names=['train', 'valid'],
        callbacks=[
            lgb.record_evaluation(evals_result),
            lgb.log_evaluation(period=10),
            lgb.early_stopping(stopping_rounds=early_stopping_rounds)
        ]
    )
    logging.info(
        "Training complete. Best iteration: %d, Validation NDCG@5: %.5f",
        bst.best_iteration, bst.best_score['valid']['ndcg@5']
    )
    return bst, evals_result


def save_model(bst: lgb.Booster, path: Path) -> None:
    """
    Save the trained LightGBM booster to disk.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    bst.save_model(str(path))
    logging.info("Saved model to %s", path)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )

if __name__ == '__main__':
    main()