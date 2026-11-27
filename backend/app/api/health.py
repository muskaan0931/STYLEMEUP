from fastapi import APIRouter, Header
from app.services.wardrobe_manager import WardrobeManager
from app.ml.compatibility_model import RF_MODEL_PATH, LR_MODEL_PATH, SYNTHETIC_RF_PATH
from app.cv.garment_classifier import MODEL_PATH as CV_MODEL_PATH
import os

router = APIRouter(prefix="/api", tags=["Health"])

@router.get("/health")
def health_check(x_session_id: str = Header(default="default")):
    items = WardrobeManager(x_session_id).get_all_items()
    return {
        "status": "healthy",
        "app": "STYLEMEUP Wardrobe Intelligence API",
        "version": "2.0.0",
        "wardrobe_items_count": len(items),
        "models": {
            "random_forest_compatibility": os.path.exists(RF_MODEL_PATH),
            "logistic_regression_compatibility": os.path.exists(LR_MODEL_PATH),
            "synthetic_fallback_compatibility": os.path.exists(SYNTHETIC_RF_PATH),
            "cv_garment_classifier": os.path.exists(CV_MODEL_PATH)
        }
    }
