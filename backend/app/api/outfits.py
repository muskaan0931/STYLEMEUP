from fastapi import APIRouter, HTTPException, Header
from typing import List
from app.models.schemas import (
    Outfit,
    OutfitGenerateRequest,
    OutfitScoreRequest,
    OutfitScoreResponse,
    FeedbackRequest
)
from app.services.wardrobe_manager import WardrobeManager
from app.services.recommender import OutfitRecommender
from app.ml.compatibility_model import OutfitCompatibilityModel

router = APIRouter(prefix="/api/outfits", tags=["Outfits"])

compat_model = OutfitCompatibilityModel()
recommender = OutfitRecommender(compat_model)

@router.post("/generate", response_model=List[Outfit])
def generate_outfits(req: OutfitGenerateRequest, x_session_id: str = Header(default="default")):
    mgr = WardrobeManager(x_session_id)
    items = mgr.get_all_items(); feedback = mgr.get_feedback()
    results = recommender.generate_recommendations(
        wardrobe_items=items,
        occasion=req.occasion,
        style=req.style or 'Any',
        season=req.season or 'Any',
        weather=req.weather or 'Mild',
        model_type=req.model_type or 'rf',
        user_feedback=feedback,
        max_outfits=req.max_outfits or 10
    )
    return results

@router.post("/score", response_model=OutfitScoreResponse)
def score_custom_outfit(req: OutfitScoreRequest, x_session_id: str = Header(default="default")):
    mgr = WardrobeManager(x_session_id)
    items = [mgr.get_item_by_id(iid) for iid in req.item_ids]
    valid_items = [it for it in items if it is not None]

    if not valid_items:
        raise HTTPException(status_code=400, detail="No valid clothing items provided for scoring.")

    top = next((i for i in valid_items if i.get('category') == 'Tops'), None)
    bottom = next((i for i in valid_items if i.get('category') == 'Bottoms'), None)
    dress = next((i for i in valid_items if i.get('category') == 'Dresses'), None)
    shoes = next((i for i in valid_items if i.get('category') == 'Footwear'), None)
    outer = next((i for i in valid_items if i.get('category') == 'Outerwear'), None)

    # Allow dress as top
    if dress and not shoes:
        raise HTTPException(status_code=400, detail='A dress outfit requires an owned footwear item.')
    if not dress and (not top or not bottom or not shoes):
        raise HTTPException(status_code=400, detail='Score a complete owned-item outfit: top + bottom + footwear, or dress + footwear.')
    primary_top = top or dress
    primary_bot = bottom if top else None
    primary_shoes = shoes

    res = compat_model.predict_compatibility(
        top=primary_top,
        bottom=primary_bot,
        footwear=primary_shoes,
        outerwear=outer,
        occasion=req.occasion,
        style=req.style or 'Any',
        weather=req.weather or 'Mild',
        model_type=req.model_type or 'rf'
    )

    return {
        "score": res['score'],
        "factors": res['factors'],
        "whyItWorks": res['whyItWorks'],
        "reasons": res['reasons'],
        "model_used": res['model_used']
    }

@router.get("/saved", response_model=List[Outfit])
def get_saved_outfits(x_session_id: str = Header(default="default")):
    return WardrobeManager(x_session_id).get_saved_outfits()

@router.post("/save", response_model=Outfit)
def save_outfit(outfit: Outfit, x_session_id: str = Header(default="default")):
    saved = WardrobeManager(x_session_id).save_outfit(outfit.model_dump())
    return saved

@router.delete("/saved/{outfit_id}")
def delete_saved_outfit(outfit_id: str, x_session_id: str = Header(default="default")):
    success = WardrobeManager(x_session_id).delete_saved_outfit(outfit_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Outfit '{outfit_id}' not found.")
    return {"success": True, "deleted_id": outfit_id}

@router.post("/saved/{outfit_id}/favorite", response_model=Outfit)
def toggle_outfit_favorite(outfit_id: str, x_session_id: str = Header(default="default")):
    updated = WardrobeManager(x_session_id).toggle_outfit_favorite(outfit_id)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Outfit '{outfit_id}' not found.")
    return updated

@router.post("/feedback")
def submit_feedback(fb: FeedbackRequest, x_session_id: str = Header(default="default")):
    WardrobeManager(x_session_id).record_feedback(fb.item_ids, fb.is_liked, fb.outfit_id)
    return {"success": True, "message": "Feedback recorded for personalization signals."}
