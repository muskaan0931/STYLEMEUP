import argparse
import json
import os
import sys
import pickle
import time
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix
)
from xgboost import XGBClassifier

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from datasets.polyvore_loader import PolyvoreOutfitsLoader

MODEL_DIR = os.path.join(backend_dir, 'app', 'ml')
RF_MODEL_PATH = os.path.join(MODEL_DIR, 'rf_compatibility.pkl')
LR_MODEL_PATH = os.path.join(MODEL_DIR, 'lr_compatibility.pkl')
XGB_MODEL_PATH = os.path.join(MODEL_DIR, 'xgb_compatibility.pkl')
TRANSFORMER_MODEL_PATH = os.path.join(MODEL_DIR, 'outfit_transformer.pt')


def evaluate_model(model, X, y, model_path=None):
    """Computes comprehensive evaluation metrics on held-out dataset."""
    start_time = time.perf_counter()
    pred = model.predict(X)
    prob = model.predict_proba(X)[:, 1]
    inference_time_ms = (time.perf_counter() - start_time) * 1000.0 / max(1, len(X))

    model_size_kb = 0.0
    if model_path and os.path.exists(model_path):
        model_size_kb = round(os.path.getsize(model_path) / 1024.0, 2)

    return {
        'accuracy': round(float(accuracy_score(y, pred)), 4),
        'precision': round(float(precision_score(y, pred, zero_division=0)), 4),
        'recall': round(float(recall_score(y, pred, zero_division=0)), 4),
        'f1_macro': round(float(f1_score(y, pred, average='macro', zero_division=0)), 4),
        'roc_auc': round(float(roc_auc_score(y, prob)), 4),
        'pr_auc': round(float(average_precision_score(y, prob)), 4),
        'confusion_matrix': confusion_matrix(y, pred).tolist(),
        'inference_time_ms_per_sample': round(inference_time_ms, 4),
        'model_size_kb': model_size_kb
    }


def run_training(max_train=None, max_valid=None, max_test=None):
    loader = PolyvoreOutfitsLoader()
    if not loader.is_dataset_available():
        raise RuntimeError(
            'Polyvore DISJOINT compatibility files and metadata are required locally. '
            'Expected disjoint/compatibility_{train,valid,test}.txt and polyvore_item_metadata.json.'
        )

    print('Extracting Polyvore DISJOINT pairs...')
    Xtr, ytr = loader.generate_compatibility_pairs('train', max_train)
    Xv, yv = loader.generate_compatibility_pairs('valid', max_valid)
    Xt, yt = loader.generate_compatibility_pairs('test', max_test)
    print(f'Usable samples: train={len(ytr)}, validation={len(yv)}, test={len(yt)}')

    # 1. Train Random Forest (200 Trees)
    print('Training Random Forest (200 Trees)...')
    rf = RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42, n_jobs=-1, class_weight='balanced')
    rf.fit(Xtr, ytr)
    with open(RF_MODEL_PATH, 'wb') as f:
        pickle.dump(rf, f)

    # 2. Train Logistic Regression
    print('Training Logistic Regression Baseline...')
    lr = LogisticRegression(max_iter=2000, class_weight='balanced', random_state=42)
    lr.fit(Xtr, ytr)
    with open(LR_MODEL_PATH, 'wb') as f:
        pickle.dump(lr, f)

    # 3. Train XGBoost Classifier
    print('Training XGBoost (Gradient Boosted Decision Trees)...')
    xgb = XGBClassifier(
        n_estimators=150,
        max_depth=5,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        tree_method='hist',
        random_state=42,
        eval_metric='logloss'
    )
    xgb.fit(Xtr, ytr)
    with open(XGB_MODEL_PATH, 'wb') as f:
        pickle.dump(xgb, f)

    print('Evaluating all models on held-out validation and test sets...')
    val_rf = evaluate_model(rf, Xv, yv, RF_MODEL_PATH)
    val_lr = evaluate_model(lr, Xv, yv, LR_MODEL_PATH)
    val_xgb = evaluate_model(xgb, Xv, yv, XGB_MODEL_PATH)

    test_rf = evaluate_model(rf, Xt, yt, RF_MODEL_PATH)
    test_lr = evaluate_model(lr, Xt, yt, LR_MODEL_PATH)
    test_xgb = evaluate_model(xgb, Xt, yt, XGB_MODEL_PATH)

    metrics = {
        'dataset': 'Polyvore Outfits',
        'split': 'DISJOINT',
        'samples': {
            'train': len(ytr),
            'validation': len(yv),
            'test': len(yt)
        },
        'validation': {
            'RandomForest': val_rf,
            'LogisticRegression': val_lr,
            'XGBoost': val_xgb
        },
        'test': {
            'RandomForest': test_rf,
            'LogisticRegression': test_lr,
            'XGBoost': test_xgb
        }
    }

    out_metrics = os.path.join(backend_dir, 'data', 'evaluation_metrics.json')
    with open(out_metrics, 'w') as f:
        json.dump(metrics, f, indent=2)

    print('=' * 65)
    print('HELD-OUT TEST SET MODEL COMPARISON REPORT (POLYVORE DISJOINT):')
    print('=' * 65)
    print(f"{'Model':<20} | {'Accuracy':<8} | {'Precision':<9} | {'Recall':<7} | {'F1 Macro':<8} | {'ROC-AUC':<7} | {'PR-AUC':<7}")
    print('-' * 75)
    for name, m in metrics['test'].items():
        print(f"{name:<20} | {m['accuracy']:<8.4f} | {m['precision']:<9.4f} | {m['recall']:<7.4f} | {m['f1_macro']:<8.4f} | {m['roc_auc']:<7.4f} | {m['pr_auc']:<7.4f}")
    print('=' * 65)
    print(f'Model artifacts and comparative metrics successfully saved to {out_metrics}')
    return metrics


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Train and evaluate compatibility models on Polyvore DISJOINT.')
    parser.add_argument('--max-train', type=int, default=None)
    parser.add_argument('--max-valid', type=int, default=None)
    parser.add_argument('--max-test', type=int, default=None)
    args = parser.parse_args()
    run_training(args.max_train, args.max_valid, args.max_test)
