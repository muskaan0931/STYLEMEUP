import os
import shutil
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from typing import Optional
from app.models.schemas import CVAnalysisResponse
from app.cv.preprocessor import validate_image_file, inspect_image_quality
from app.cv.color_extractor import extract_colors_and_texture
from app.cv.garment_classifier import GarmentClassifier
from app.services.wardrobe_manager import WardrobeManager

router = APIRouter(prefix="/api/cv", tags=["Computer Vision"])

UPLOAD_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    'data', 'uploads'
)
os.makedirs(UPLOAD_DIR, exist_ok=True)

classifier = GarmentClassifier()

@router.post("/analyze", response_model=CVAnalysisResponse)
async def analyze_clothing_image(
    file: UploadFile = File(...),
    x_session_id: str = Header(default="default")
):
    MAX_UPLOAD_BYTES = 8 * 1024 * 1024
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing file name.")
    ext = os.path.splitext(file.filename)[1].lower()
    allowed = {'.jpg','.jpeg','.png','.webp'}
    if ext not in allowed or (file.content_type and file.content_type not in {'image/jpeg','image/png','image/webp'}):
        raise HTTPException(status_code=400, detail="Unsupported image type. Use JPG, PNG, or WEBP.")
    
    unique_filename = f"{uuid.uuid4().hex[:12]}{ext}"
    saved_path = os.path.join(UPLOAD_DIR, unique_filename)
    total = 0
    try:
        with open(saved_path, 'wb') as buffer:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="Image exceeds the 8 MB upload limit.")
                buffer.write(chunk)
    except HTTPException:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise
    except Exception as e:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise HTTPException(status_code=500, detail=f"Failed to save uploaded file: {e}")
        
    valid, msg = validate_image_file(saved_path)
    if not valid:
        os.remove(saved_path)
        raise HTTPException(status_code=400, detail=msg)
        
    color_info = extract_colors_and_texture(saved_path)
    class_info = classifier.classify_image(saved_path)
    quality_info = inspect_image_quality(saved_path)
    
    # Duplicate detection against user's existing wardrobe
    duplicate_warning = None
    try:
        wardrobe_items = WardrobeManager(x_session_id).get_all_items()
        if wardrobe_items:
            norm_emb = classifier.extract_normalized_embedding(saved_path)
            # Find any close matches in user wardrobe
            for item in wardrobe_items:
                item_img = item.get('image', '')
                if item_img and (item_img.startswith('/uploads/') or item_img.startswith('uploads/')):
                    local_img_path = os.path.join(
                        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
                        'data', item_img.lstrip('/')
                    )
                    if os.path.exists(local_img_path):
                        cand_emb = classifier.extract_normalized_embedding(local_img_path)
                        sim = float(norm_emb @ cand_emb)
                        if sim >= 0.88:
                            duplicate_warning = {
                                'duplicate_detected': True,
                                'similar_item_id': item.get('id'),
                                'similar_item_name': item.get('name'),
                                'similarity_score': round(sim, 2),
                                'message': f"Looks {int(sim*100)}% visually similar to your existing '{item.get('name')}'."
                            }
                            break
    except Exception:
        pass

    return {
        'category': class_info['category'],
        'subcategory': class_info['subcategory'],
        'colors': color_info['colors'],
        'hex_code': color_info['dominant_hex'],
        'color_palette': color_info['colors'][0],
        'pattern': color_info['pattern'],
        'style': class_info['style'],
        'formality': class_info['formality'],
        'season': class_info['season'],
        'confidence': class_info['confidence'],
        'material': class_info['material'],
        'suitable_occasions': class_info['occasions'],
        'image_url': f"/uploads/{unique_filename}",
        'visual_features': class_info.get('visual_features'),
        'attribute_sources': class_info.get('attribute_sources', {}),
        'prediction_source': class_info.get('prediction_source', 'trained_model'),
        'duplicate_warning': duplicate_warning,
        'image_quality': quality_info
    }
