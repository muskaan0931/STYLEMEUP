import os
import sys
import json

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from datasets.deepfashion2_loader import DeepFashion2Loader
from datasets.polyvore_loader import PolyvoreOutfitsLoader

def main():
    print("=" * 70)
    print("STYLEMEUP — DATASET VERIFICATION & PREPARATION UTILITY")
    print("=" * 70)

    # 1. DeepFashion2 Check
    print("\n[Dataset 1: DeepFashion2]")
    df2_loader = DeepFashion2Loader()
    doc_df2 = df2_loader.get_dataset_documentation()
    print(f"Target Path : {doc_df2['local_dir']}")
    print(f"Available   : {doc_df2['is_available']}")
    if doc_df2['is_available']:
        items = df2_loader.load_annotations('train', max_items=5)
        print(f"[OK] Found and parsed {len(items)} sample DeepFashion2 annotations.")
    else:
        print("[INFO] DeepFashion2 raw annotations not present locally.")
        print(f"       Instructions: {doc_df2['setup_instructions']}")
        print("       (The application uses transfer-learned visual feature extraction as standard).")

    # 2. Polyvore Outfits Check
    print("\n[Dataset 2: Polyvore Outfits]")
    poly_loader = PolyvoreOutfitsLoader()
    doc_poly = poly_loader.get_dataset_documentation()
    print(f"Target Path : {doc_poly['local_dir']}")
    print(f"Available   : {doc_poly['is_available']}")
    if doc_poly['is_available']:
        outfits = poly_loader.load_outfits('train', max_outfits=10)
        train_o, test_o = poly_loader.create_leakage_aware_splits(outfits)
        print(f"[OK] Found Polyvore dataset. Created leakage-aware split: {len(train_o)} train, {len(test_o)} test.")
    else:
        print("[INFO] Polyvore raw files not present locally.")
        print(f"       Instructions: {doc_poly['setup_instructions']}")
        print("       (The application utilizes the Polyvore-schema prototype feature pipeline).")

    # 3. Model Weights Check
    print("\n[ML Model Checkpoints]")
    rf_path = os.path.join(backend_dir, 'app', 'ml', 'rf_compatibility.pkl')
    lr_path = os.path.join(backend_dir, 'app', 'ml', 'lr_compatibility.pkl')
    cv_path = os.path.join(backend_dir, 'app', 'ml', 'cv_model.pkl')
    metrics_path = os.path.join(backend_dir, 'data', 'evaluation_metrics.json')

    print(f"Random Forest Weights       : {'[FOUND]' if os.path.exists(rf_path) else '[MISSING]'}")
    print(f"Logistic Regression Weights : {'[FOUND]' if os.path.exists(lr_path) else '[MISSING]'}")
    print(f"Computer Vision Weights     : {'[FOUND]' if os.path.exists(cv_path) else '[MISSING]'}")
    print(f"Evaluation Metrics JSON     : {'[FOUND]' if os.path.exists(metrics_path) else '[MISSING]'}")

    if os.path.exists(metrics_path):
        with open(metrics_path, 'r', encoding='utf-8') as f:
            m = json.load(f)
            rf_acc = m.get('RandomForest', {}).get('accuracy', 0)
            rf_auc = m.get('RandomForest', {}).get('auc', 0)
            print(f"\nModel Performance Benchmark -> RF Accuracy: {rf_acc*100:.2f}%, AUC: {rf_auc:.4f}")

    print("\n" + "=" * 70)
    print("VERIFICATION COMPLETED")
    print("=" * 70)

if __name__ == "__main__":
    main()
