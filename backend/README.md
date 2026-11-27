# STYLEMEUP Backend

FastAPI API, computer vision pipeline, Polyvore compatibility training, recommender, gap analysis, SQLite persistence, and tests.

## Commands

```powershell
pip install -r requirements.txt
python tests/run_all_tests.py
python training/train_cv.py --dataset-dir data/fashion_products --max-samples 8000
python training/train_compatibility.py
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The active CV dataset is Fashion Product Images (Small). The active compatibility dataset is Polyvore DISJOINT. DeepFashion2 is not used.
