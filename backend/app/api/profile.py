from fastapi import APIRouter, Header
from typing import Dict, Any
from app.services.wardrobe_manager import WardrobeManager

router = APIRouter(prefix="/api/profile", tags=["User Profile"])

@router.get("")
def get_user_profile(x_session_id: str = Header(default="default")):
    return WardrobeManager(x_session_id).get_profile()

@router.put("")
def update_user_profile(payload: Dict[str, Any], x_session_id: str = Header(default="default")):
    return WardrobeManager(x_session_id).update_profile(payload)
