"""
This file is the microservice of explainers which is real time updated where the explainer gets the SHAP values
of the User Property pair, telling us which features are most important for the ranking decisions there.
"""

from fastapi import FastAPI
from pydantic import BaseModel
from typing import List
import lightgbm as lgb
import shap
import numpy as np
from pathlib import Path
import pandas as pd
import sys
import os
import lightgbm as lgb, sys

# config
MODEL_PATH         = Path("lgbm_rec_model.txt")
FEATURE_NAMES_PATH = Path("feature_names.txt")
BG_PATH            = Path("training_features.npy")
TOP_K              = 3

app = FastAPI()

# === DEBUG ===
print("→ LightGBM version:", lgb.__version__, file=sys.stderr)
print("→ Model header shown above…", file=sys.stderr)
if MODEL_PATH.exists():
    print("→   size:    ", os.path.getsize(MODEL_PATH), file=sys.stderr)
    with open(MODEL_PATH, 'r', errors='ignore') as f:
        for _ in range(3):
            print("→   line:    ", f.readline().rstrip(), file=sys.stderr)

# === CLASS AND VARIABLES ===            
class ExplainRequest(BaseModel):
    data: List[List[float]]

class ExplainResponse(BaseModel):
    shap_top:    List[List[str]]    # Names of the shap values
    shap_values: List[List[float]]  # Raw shap values, representing how important a feature is

bst           = lgb.Booster(model_file=str(MODEL_PATH)) # Boosters
feature_names = FEATURE_NAMES_PATH.read_text().splitlines() # List of feature names


# load & sample a background of 100 rows
full_X = np.load(BG_PATH)            
bg     = full_X[np.random.choice(len(full_X), 100, replace=False)]

# build a TreeExplainer with an intervention background
explainer = shap.TreeExplainer(bst, data=bg, feature_perturbation="interventional")


# === IMPLEMENTATION ===
# Actual explain function, 
@app.post("/explain", response_model=ExplainResponse)
async def explain(req: ExplainRequest):
    """
    Uses the tree explainer to get shap values, which indicate how important a feature is for their decision
    We only want the positive values as we want things that contribute to the improvement of the rank of a property for a user
    """
    X = np.array(req.data, dtype=np.float32)
    shap_vals = explainer.shap_values(X, check_additivity=False)
    if isinstance(shap_vals, list):
        shap_vals = shap_vals[0]

    shap_top = []
    for row in shap_vals:
        # only positive contributions
        pos_idx = np.where(row > 0)[0]
        pos_idx = pos_idx[np.argsort(np.abs(row[pos_idx]))[::-1]]
        keys    = [feature_names[i] for i in pos_idx[:TOP_K]]
        shap_top.append(keys)

    return {"shap_top": shap_top, "shap_values": shap_vals.tolist()}