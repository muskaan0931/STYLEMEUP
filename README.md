STYLEMEUP — AI-Powered Personal Wardrobe Intelligence Platform
STYLEMEUP is an intelligent personal wardrobe management and outfit recommendation platform built with React, TypeScript, Vite, Tailwind CSS, FastAPI, PyTorch, XGBoost, and Scikit-learn.

The platform combines garment image ingestion, computer-vision processing, perceptual colour analysis, visual embeddings, duplicate detection, a four-model outfit compatibility suite, weather-aware recommendations, 13 occasion profiles, wardrobe gap analysis, and a computer-vision-based virtual try-on preview.
Implementation note: The current virtual try-on implementation is a local computer-vision visualisation preview. It is not a completed photorealistic diffusion-based try-on system.

1. System Architecture
React 18 + TypeScript + Vite + Tailwind CSS
   |
   |-- Dashboard, Wardrobe, Add Clothing, Outfit Studio
   |-- Saved Outfits, Style Insights, Gap Analysis, Virtual Try-On
   |-- Client-side image checks and user interaction
   |
   | HTTP / JSON
   v
FastAPI Backend (Uvicorn)
   |
   |-- API routes: wardrobe, outfits, gaps, weather, CV,
   |   profile, insights, try-on, and health
   |
   |-- Computer Vision
   |   |-- HSV masking + adaptive Otsu segmentation
   |   |-- CIELAB colour extraction and CIE76 Delta-E
   |   |-- Visual embeddings and cosine similarity
   |   |-- Garment attribute inference and duplicate warnings
   |
   |-- Intelligence Services
   |   |-- Logistic Regression
   |   |-- Random Forest
   |   |-- XGBoost
   |   |-- Outfit Transformer (PyTorch)
   |   |-- Outfit recommendation and gap analysis
   |
   |-- Context
   |   |-- Open-Meteo weather and geocoding
   |   |-- 13 occasion profiles and contextual rules
   |
   |-- SQLite persistence and session-scoped application data
Technology Stack
Layer	Technology
Frontend	React 18, TypeScript, Vite
Styling	Tailwind CSS
Backend	Python, FastAPI, Uvicorn
Deep learning	PyTorch
Machine learning	Scikit-learn, XGBoost
Database	SQLite
Weather	Open-Meteo API


2. Computer Vision and Garment Intelligence
The garment-ingestion workflow converts uploaded clothing images into structured wardrobe information.
- Image quality: blur, exposure and resolution checks.
- Foreground segmentation: combined HSV colour masking and adaptive Otsu thresholding.
- Perceptual colour: CIELAB representation with CIE76 Delta-E distance.
- Visual representation: L2-normalised image embeddings.
- Duplicate detection: cosine similarity of at least 0.88 triggers a redundancy warning.
- Garment attributes: category, subcategory, style and season, with predicted and derived provenance distinguished.
A separate garment-classification experiment used 4,000 labelled image records; 3,996 were embedded successfully. The reported test accuracy was 77.33%, with 0.6675 macro-F1.
3. Dataset and Split Disclosure
Polyvore Outfits
The outfit compatibility subsystem uses the Polyvore Outfits dataset and its DISJOINT split.
- Training: 10,000 samples.
- Validation: 2,000 samples.
- Held-out test: 2,000 balanced compatibility pairs.
- The DISJOINT protocol is used to reduce item/outfit leakage across partitions.
Fashion Product Images (Small)
Fashion Product Images (Small) supplies labelled garment records for the garment-classification experiment. Labels are derived from styles.csv.
DeepFashion2
DeepFashion2 is not included, trained, or required by the current project.
4. Four-Model Compatibility Evaluation
The team presentation reports the following accuracy and ROC-AUC values for the held-out Polyvore Outfits DISJOINT evaluation (2,000 balanced pairs).
Model	Accuracy	ROC-AUC
Logistic Regression	65.70%	0.6758
Random Forest (200 trees)	66.20%	0.6808
XGBoost	65.70%	0.6858
Outfit Transformer (PyTorch Attention)	81.20%	0.8670


The Outfit Transformer records the highest accuracy and ROC-AUC among the four models in this comparison. Among the tabular baselines, XGBoost has the highest ROC-AUC, while Random Forest has the highest accuracy.

Metric scope: The presentation supplies revised accuracy and ROC-AUC values only. Precision, recall, macro-F1, PR-AUC, inference latency and model-size figures are not re-estimated here. Do not infer revised values for those measures from the accuracy/ROC-AUC table.
5. Key Platform Features
A. Four-Model Compatibility Suite
- Switchable model selection in Outfit Studio.
- Logistic Regression as a linear baseline.
- Random Forest as a 200-tree ensemble.
- XGBoost as a gradient-boosted tree model.
- Outfit Transformer as a PyTorch attention-based model.
- Pairwise attention-based mismatch analysis is documented for identifying potentially conflicting garments.
B. Weather-Aware Recommendations
Open-Meteo provides weather and geocoding information, including temperature, feels-like temperature, precipitation, humidity, wind and weather codes.

Documented contextual rules include:
- Hot (above 26°C): disallow heavy outerwear and promote breathable layers.
- Cold (below 13°C): prioritise coats, jackets and knitwear.
- Rainy (precipitation above 0.3 mm): favour weather-resistant jackets and boots; penalise open or suede footwear.
- Mild / warm: allow flexible multi-season combinations.
C. Thirteen Occasion Profiles
The occasion engine supports:

College, College Presentation, Office, Job Interview, Formal Meeting, Casual Outing, Dinner, Party, Formal, Travel, Wedding / Festive, Sports / Outdoor, and Casual.

The profiles define formality targets, preferred or discouraged garment types, and style-alignment notes.

The documented recommendation score is:

Final Score = 0.50 × ML Compatibility + 0.30 × Occasion Score + 0.20 × Weather Score

Standard outfit recommendations are composed from garments in the user's active wardrobe. Hypothetical items are kept separate in Gap Analysis.
D. Wardrobe Gap Analysis
- Audits category, colour-palette and occasion coverage.
- Simulates hypothetical garments against the owned wardrobe.
- Ranks candidates by the combinations and utility they could unlock.
- Clearly labels candidates HYPOTHETICAL — NOT OWNED.
The documented Wardrobe Utility Score is:

Utility = 0.40 × Outfit Score + 0.25 × Occasion Score + 0.20 × Weather Score + 0.15 × Versatility Score
E. Virtual Try-On Preview
The current implementation provides a local computer-vision visualisation workflow, including torso contour detection, perspective alignment and lighting blend.
- Image validation and supported-category checks.
- Asynchronous job states: queued → processing → completed / failed.
- Session-scoped handling of uploaded and generated imagery.
- Deletion controls and a disclaimer that the result is a styling preview, not a guaranteed fit simulation.
Full diffusion-based virtual try-on (for example, IDM-VTON or CatVTON) remains a future enhancement and is not represented as a completed production feature.
F. Persistence and Session Handling
SQLite stores structured application data such as sessions, wardrobe items, saved outfits, feedback and dismissed gap records. The project documentation describes session-scoped data handling using an X-Session-ID header.
6. Running the Application
Windows
From the project root, run:
start_all.bat
The launcher starts the FastAPI backend and Vite frontend in separate terminal windows. The documented local addresses are:
- Backend: http://localhost:8000
- Frontend: http://localhost:5173
Backend tests
Run the consolidated test suite using the project's configured Python environment:
.\backend\.venv\Scripts\python.exe backend\tests\run_all_tests.py
The supplied test execution recorded 57 passed, 0 failed, 0 errors and 0 skipped.
Frontend typecheck and build
cd frontend
npm run typecheck
npm run build
7. Repository Structure
STYLEMEUP/
├── backend/
├── frontend/
├── README.md
├── MASTER_PROJECT_DOSSIER.md
├── run_backend.bat
├── run_frontend.bat
└── start_all.bat
The repository may contain additional project-specific data, model and test directories beneath backend/ and frontend/.
8. Limitations and Future Work
- Improve class-wise garment classification, especially for visually similar or under-represented categories.
- Expand real-user evaluation and personalised preference learning.
- Add stronger load, browser-compatibility and security testing.
- Improve try-on realism with pose handling, cloth deformation and advanced generative models.
- Continue strengthening production data persistence and privacy controls.
9. Project Summary
STYLEMEUP brings computer vision, outfit compatibility learning and contextual decision logic into one wardrobe-centred application. It aims to help users make better use of garments they already own through structured wardrobe data, compatibility evaluation, weather- and occasion-aware recommendations, and utility-based gap analysis.
