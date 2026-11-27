from fastapi import APIRouter, HTTPException, Query, Header
from typing import List, Optional
from app.models.schemas import ClothingItem, ClothingItemCreate, ClothingItemUpdate
from app.services.wardrobe_manager import WardrobeManager

router = APIRouter(prefix="/api/wardrobe", tags=["Wardrobe"])

@router.get("", response_model=List[ClothingItem])
def get_wardrobe(
    category: Optional[str] = Query(None, description="Filter by Category"),
    search: Optional[str] = Query(None, description="Search term in name or style"),
    favorite_only: bool = Query(False, description="Filter favorites only"),
    x_session_id: str = Header(default="default")
):
    mgr = WardrobeManager(x_session_id)
    items = mgr.get_all_items()
    if category and category != 'All':
        items = [i for i in items if i.get('category') == category]
    if search:
        tokens = [t.strip().lower() for t in search.split() if t.strip()]
        if tokens:
            filtered = []
            for i in items:
                colors_str = ' '.join(i.get('colors', [])) if isinstance(i.get('colors'), list) else str(i.get('colors', ''))
                text_blob = f"{i.get('name', '')} {i.get('category', '')} {i.get('subcategory', '')} {i.get('style', '')} {i.get('formality', '')} {i.get('pattern', '')} {colors_str}".lower()
                if all(tok in text_blob for tok in tokens):
                    filtered.append(i)
            items = filtered
    if favorite_only:
        items = [i for i in items if i.get('favorite') is True]
    return items

@router.get("/{item_id}", response_model=ClothingItem)
def get_item(item_id: str, x_session_id: str = Header(default="default")):
    mgr = WardrobeManager(x_session_id)
    it = mgr.get_item_by_id(item_id)
    if not it:
        raise HTTPException(status_code=404, detail=f"Wardrobe item '{item_id}' not found.")
    return it

@router.post("", response_model=ClothingItem)
def create_item(payload: ClothingItemCreate, x_session_id: str = Header(default="default")):
    created = WardrobeManager(x_session_id).add_item(payload.model_dump())
    return created

@router.put("/{item_id}", response_model=ClothingItem)
def update_item(item_id: str, payload: ClothingItemUpdate, x_session_id: str = Header(default="default")):
    updated = WardrobeManager(x_session_id).update_item(item_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail=f"Wardrobe item '{item_id}' not found.")
    return updated

@router.delete("/{item_id}")
def delete_item(item_id: str, x_session_id: str = Header(default="default")):
    success = WardrobeManager(x_session_id).delete_item(item_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Wardrobe item '{item_id}' not found.")
    return {"success": True, "deleted_id": item_id}

@router.post("/{item_id}/favorite", response_model=ClothingItem)
def toggle_favorite(item_id: str, x_session_id: str = Header(default="default")):
    updated = WardrobeManager(x_session_id).toggle_favorite(item_id)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Wardrobe item '{item_id}' not found.")
    return updated
