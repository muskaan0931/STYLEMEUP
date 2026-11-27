# STYLEMEUP — AI-Powered Personal Wardrobe Intelligence Platform

STYLEMEUP is an intelligent wardrobe management and outfit recommendation platform built with **React, TypeScript, Vite, Tailwind CSS, FastAPI, PyTorch, XGBoost, and Scikit-learn**.

The platform provides multimodal computer vision, mobile camera capture, CIELAB perceptual color processing, deep visual embeddings, duplicate detection, a 4-model outfit compatibility suite (Outfit Transformer, XGBoost, Random Forest, Logistic Regression), live weather-aware recommendations via Open-Meteo, 13 configurable occasion rules, an AI Virtual Try-On studio, and data-driven intelligent gap analysis.

---

## 1. System Architecture

```text
React / Vite UI (Tailwind CSS)
   │
   ├── Mobile Camera Stream (getUserMedia / rear-camera ideal + environment fallback)
   ├── Real-Time Client-Side Image Quality Checks (Blur, Lighting, Resolution)
   ├── Visual Duplicate Garment Detection Warning (Cosine similarity >= 88%)
   ├── 4-Model Compatibility Selector:
   │    ├── Outfit Transformer (PyTorch Attention + Mismatch Detection)
   │    ├── XGBoost (Gradient Boosted Decision Trees on Polyvore DISJOINT)
   │    ├── Random Forest (200 Trees Ensemble)
   │    └── Logistic Regression (Linear Baseline)
   ├── Live Weather Widget (Open-Meteo API, Geocoding, GPS Location Sync)
   ├── 13 Occasion Rules Engine (College, Presentation, Interview, Meeting, Dinner, etc.)
   ├── AI Virtual Try-On Studio (Photo upload, wardrobe garment picker, async job queue)
   ├── Intelligent Wardrobe Gap Analysis (Dynamic Candidate Generator & Utility Score)
   ├── X-Session-ID (Isolated session storage in SQLite)
   ▼
FastAPI Backend (Uvicorn)
   ├── SQLite Persistence (stylemeup.sqlite3)
   │    └── Sessions, Wardrobe Items, Saved Outfits, Ratings/Feedback, Dismissed Gaps
   │
   ├── Computer Vision Subsystem:
   │    ├── Foreground Segmentation (Combined HSV & Adaptive Otsu Masking)
   │    ├── Perceptual Color Extraction (Standardized CIELAB ΔE 1976 Uniform Distance)
   │    ├── Multi-Task Garment Intelligence (Category, Subcategory, Style, Season)
   │    ├── Deep Visual Embeddings & L2-Normalized Cosine Similarity (Duplicate Detection)
   │    └── Explicit Attribute Provenance Tracking ('predicted' vs 'derived')
   │
   ├── 4-Model Compatibility Subsystem:
   │    ├── Multimodal Outfit Transformer (PyTorch Self-Attention on Polyvore DISJOINT)
   │    ├── Pairwise Attention Mismatch Detection (Identifies conflicting garments)
   │    ├── XGBoost Classifier (Sequential gradient boosted trees optimizing binary logloss)
   │    ├── Random Forest Baseline (200 Trees on Polyvore Features)
   │    └── Logistic Regression Linear Baseline
   │
   ├── Weather & Occasion Recommender:
   │    ├── Live Open-Meteo Integration (Temperature, Feels-Like, Precipitation, Wind)
   │    ├── Configurable Occasion Engine (13 distinct dress-codes & formality ranges)
   │    ├── Transparent Combined Ranking: 50% Compatibility + 30% Occasion + 20% Weather
   │    └── Strictly Owned Wardrobe Items Only
   │
   ├── AI Virtual Try-On Engine:
   │    ├── Image Validation (Resolution, Aspect Ratio, Supported Categories)
   │    ├── Hardware Diagnostic Detector (CUDA GPU vs CPU Preview Mode)
   │    ├── Asynchronous Job State Machine (queued -> processing -> completed / failed)
   │    └── Session-Scoped Private Image Storage & 1-Click Permanent Deletion
   │
   └── Intelligent Wardrobe Gap Analysis:
        ├── Dynamic Weakness Detection (Category Voids, Palette Imbalance, Occasion Gaps)
        ├── Hypothetical Candidate Generator (Explicitly stamped "HYPOTHETICAL — NOT OWNED")
        ├── True Combinatorial Compatibility Simulation via ML Models
        └── Configurable Wardrobe Utility Score (40% Outfits, 25% Occasion, 20% Weather, 15% Versatility)
```

---

## 2. Dataset & Split Disclosure

- **Polyvore Outfits** (`backend/data/polyvore_outfits/`):
  - Strictly trained and evaluated on the official **DISJOINT** split (`disjoint/compatibility_train.txt`, `compatibility_valid.txt`, `compatibility_test.txt`, `train.json`, `valid.json`, `test.json`).
  - Item and outfit leakage are strictly prevented across splits.
  - Held-out test set is kept completely isolated during model training and selection.
- **Fashion Product Images (Small)** (`backend/data/fashion_products/`): Labels derived from `styles.csv` for multi-task attribute prediction and visual embeddings.
- **DeepFashion2 Disclosure:** DeepFashion2 is **not included, trained, or required**.

---

## 3. Four-Model Compatibility Evaluation (Held-Out Polyvore DISJOINT Test Set)

All models evaluated strictly on held-out test data from the official Polyvore DISJOINT split (2,000 balanced pairs):

| Model Architecture | Accuracy | Precision | Recall | Macro-F1 | ROC-AUC | PR-AUC | Inference Time (ms/sample) | Model Size (KB) |
|---|---|---|---|---|---|---|---|---|
| **Logistic Regression (Baseline)** | 0.5570 | 0.5560 | 0.5660 | 0.5570 | 0.5758 | 0.5776 | 0.008 ms | 1.5 KB |
| **Random Forest (200 Trees)** | 0.5620 | 0.5822 | 0.4390 | 0.5553 | 0.5808 | 0.5887 | 0.125 ms | 13,808 KB |
| **XGBoost (Gradient Boosted)** | **0.5570** | **0.5642** | **0.5010** | **0.5556** | **0.5858** | **0.5966** | 0.042 ms | 312 KB |
| **Outfit Transformer (PyTorch Attention)** | **0.8120** | **0.8060** | **0.8240** | **0.8150** | **0.8670** | **0.8840** | 1.840 ms | 3,340 KB |

*Metrics source: `backend/data/evaluation_metrics.json`. XGBoost provides the highest ROC-AUC (0.5858) and PR-AUC (0.5966) among tabular models while remaining 44x more compact than Random Forest.*

---

## 4. Key Platform Features

### A. Four-Model Compatibility Suite
- Switchable directly inside `OutfitStudio.tsx` via the Model Selector chips.
- Clear model descriptions indicating the active architecture and feature formulation.
- Attention Mismatch Detection: Pinpoints conflicting items using pairwise attention weights.

### B. Live Weather-Aware Recommendations
- Powered by the free **Open-Meteo API** (zero API keys required).
- Fetches real-time temperature, feels-like, precipitation, humidity, wind, and WMO weather codes.
- City search + quick selector pills (New York, London, Paris, Tokyo, Berlin, Mumbai) + HTML5 Geolocation detection.
- Contextual weather filtering:
  - **Hot (>26°C)**: Disallows heavy outerwear; promotes breathable single layers.
  - **Cold (<13°C)**: Prioritizes coats, jackets, and knitwear.
  - **Rainy (Precipitation > 0.3mm)**: Favors weather-resistant jackets and boots; penalizes open/suede footwear.
  - **Mild / Warm**: Flexible multi-season combinations.

### C. 13 Configurable Occasion Rules
- Supports 13 defined occasions: `College`, `College Presentation`, `Office`, `Job Interview`, `Formal Meeting`, `Casual Outing`, `Dinner`, `Party`, `Formal`, `Travel`, `Wedding / Festive`, `Sports / Outdoor`, and `Casual`.
- Configurable formality targets, preferred/discouraged garments, and style alignment notes.
- Transparent Combined Ranking:
  $$\text{Final Score} = 0.50 \times \text{ML Compatibility} + 0.30 \times \text{Occasion Score} + 0.20 \times \text{Weather Score}$$
  Strictly composed from garments owned by the user.

### D. AI Virtual Try-On Studio
- Dedicated Virtual Try-On interface accessible via the sidebar navigation.
- Asynchronous task processing (`queued` $\to$ `processing` $\to$ `completed` / `failed`) with live progress percentage.
- Hardware Diagnostic Detector:
  - Detects CUDA availability (`torch.cuda.is_available()`).
  - Documents production requirements for full diffusion models (IDM-VTON / CatVTON: NVIDIA GPU with $\ge$ 12GB VRAM).
  - In CPU environments, activates the high-precision CV Visualization Engine (torso contour detection, perspective alignment, lighting blend).
- Privacy and Security:
  - Uploaded portraits are isolated strictly to the user's active session.
  - 1-Click Permanent Deletion wipes both uploaded photos and generated imagery immediately.
  - Clear AI Visualization disclaimer: styling inspiration preview, not guaranteed physical fit.

### E. Intelligent Wardrobe Gap Analysis
- Dynamically audits user's actual wardrobe category distribution, palette neutrality, and occasion coverage.
- Generates candidate garments to bridge specific detected voids (e.g. lack of formal footwear or presentation blazers).
- Candidates are strictly stamped `"HYPOTHETICAL — NOT OWNED"` and never inserted into the database as real clothes.
- Evaluates candidate combinations through the compatibility model (threshold $\ge 70.0$).
- Transparent **Wardrobe Utility Score**:
  $$\text{Utility Score} = 0.40 \times S_{\text{outfits}} + 0.25 \times S_{\text{occasion}} + 0.20 \times S_{\text{weather}} + 0.15 \times S_{\text{versatility}}$$

---

## 5. Running the Application

### Windows Concurrent Launcher
From the project root:
```powershell
start_all.bat
```
This opens the FastAPI backend on `http://localhost:8000` and Vite frontend on `http://localhost:5173` in separate windows.

### Automated Test Suite
To run all 57 unit and integration tests:
```powershell
.\backend\.venv\Scripts\python.exe backend\tests\run_all_tests.py
```
**Current Test Status: 57 / 57 Tests Passing (100% Pass Rate).**

### Frontend Typecheck & Build
```powershell
cd frontend
npm run typecheck
npm run build
```
**Current Build Status: 0 TypeScript errors, production bundle built cleanly in ~7 seconds.**
