#!/usr/bin/env python3
"""
Convert a trained LightGBM ranking model to ONNX format.
ONNX format is the standardised format allowing the model to be used with different ecosystems pretty much.

This script is invoked by pipeline.py.
"""
import logging
from pathlib import Path
from typing import List

import lightgbm as lgb
import onnxmltools
from onnxmltools.convert.common.data_types import FloatTensorType
from onnx import ModelProto

# === CONFIG ===
LGBM_MODEL_FILE      = Path('backend/src/models/lgbm_rec_model.txt')
FEATURE_NAMES_FILE   = Path('backend/ml/artifacts/feature_names.txt')
OUTPUT_ONNX_FILE     = Path('backend/src/models/ranker_CURRENT.onnx')
INPUT_TENSOR_NAME    = 'float_input'

# === IMPLEMENTATION ===
def load_feature_names(path: Path) -> List[str]:
    """
    Read feature names from the file, one per line.
    Raises FileNotFoundError if the file is missing.
    """
    if not path.is_file():
        raise FileNotFoundError(f"Feature names file not found: {path}")
    return [line.strip() for line in path.read_text(encoding='utf-8').splitlines() if line.strip()]


def load_lgbm_model(path: Path) -> lgb.Booster:
    """
    Load and return a LightGBM Booster from the given file.
    Raises FileNotFoundError if the file is missing.
    """
    if not path.is_file():
        raise FileNotFoundError(f"LGBM model file not found: {path}")
    return lgb.Booster(model_file=str(path))


def convert_model_to_onnx(
    model: lgb.Booster,
    num_features: int,
    input_name: str
) -> ModelProto:
    """
    Convert a LightGBM Booster to an ONNX ModelProto.
    """
    initial_type = [(input_name, FloatTensorType([None, num_features]))]
    logging.info(
        "Converting LGBM model to ONNX with input shape [None, %d] named '%s'",
        num_features, input_name
    )
    return onnxmltools.convert_lightgbm(model, initial_types=initial_type)


def save_onnx_model(onnx_model: ModelProto, path: Path) -> None:
    """
    Serialize and save the ONNX model to disk.
    Creates parent directories if they do not exist.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('wb') as f:
        f.write(onnx_model.SerializeToString())
    logging.info("Saved ONNX model to %s", path)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s'
    )

    # Load artifacts
    logging.info("Loading feature names from %s", FEATURE_NAMES_FILE)
    feature_names = load_feature_names(FEATURE_NAMES_FILE)

    logging.info("Loading LightGBM model from %s", LGBM_MODEL_FILE)
    lgbm_model = load_lgbm_model(LGBM_MODEL_FILE)

    # Convert
    onnx_model = convert_model_to_onnx(
        model=lgbm_model,
        num_features=len(feature_names),
        input_name=INPUT_TENSOR_NAME
    )

    # Save
    save_onnx_model(onnx_model, OUTPUT_ONNX_FILE)


if __name__ == '__main__':
    main()
