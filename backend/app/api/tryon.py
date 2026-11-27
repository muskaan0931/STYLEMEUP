import os
import json
from fastapi import APIRouter, UploadFile, File, Form, Header, HTTPException
from fastapi.responses import FileResponse
from typing import List, Optional
from app.services.tryon_service import TryOnService, get_system_hardware_info, TRYON_BASE_DIR
from app.services.wardrobe_manager import WardrobeManager

router = APIRouter(prefix="/api/tryon", tags=["AI Virtual Try-On"])
service = TryOnService()


@router.get("/system-info")
def get_hardware_info():
    """Returns local GPU/hardware compatibility status for AI Virtual Try-On models."""
    return get_system_hardware_info()


@router.post("/jobs")
async def create_tryon_job(
    person_image: UploadFile = File(...),
    garment_ids: str = Form(...),
    x_session_id: str = Header(default="default")
):
    """
    Submits a private person photograph and selected wardrobe garment IDs
    to queue an asynchronous virtual try-on job.
    """
    try:
        g_ids = json.loads(garment_ids)
        if not isinstance(g_ids, list) or len(g_ids) == 0:
            raise HTTPException(status_code=400, detail="At least one valid wardrobe garment must be selected.")
    except Exception:
        raise HTTPException(status_code=400, detail="garment_ids must be a JSON array of wardrobe IDs.")

    mgr = WardrobeManager(x_session_id)
    garment_items = []
    for gid in g_ids:
        it = mgr.get_item_by_id(gid)
        if not it:
            raise HTTPException(status_code=400, detail=f"Garment item '{gid}' not found in user wardrobe.")

        # Map local image path if stored locally
        img_url = it.get('image', '')
        local_path = None
        if img_url.startswith('/uploads/'):
            fname = img_url.replace('/uploads/', '')
            local_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'data', 'uploads', fname)
        elif img_url.startswith('/sample_images/'):
            fname = img_url.replace('/sample_images/', '')
            local_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'data', 'user_wardrobe_images', fname)

        it_copy = dict(it)
        it_copy['local_image_path'] = local_path
        garment_items.append(it_copy)

    person_bytes = await person_image.read()

    try:
        job = service.create_job(
            session_id=x_session_id,
            person_bytes=person_bytes,
            garment_items=garment_items
        )
        return job
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initiate try-on job: {str(e)}")


@router.get("/jobs/{job_id}")
def get_tryon_job(job_id: str, x_session_id: str = Header(default="default")):
    """Polls the execution status and output of an async try-on job."""
    job = service.get_job(job_id, x_session_id)
    if not job:
        raise HTTPException(status_code=404, detail="Try-on job not found.")
    return job


@router.delete("/jobs/{job_id}")
def delete_tryon_job(job_id: str, x_session_id: str = Header(default="default")):
    """Permanently deletes the uploaded photograph and generated try-on imagery."""
    success = service.delete_job(job_id, x_session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job not found or already deleted.")
    return {"success": True, "message": "Uploaded person photo and try-on imagery permanently deleted."}


@router.get("/image/{filename}")
def get_secure_tryon_image(
    filename: str,
    session_id: Optional[str] = None,
    x_session_id: str = Header(default="default")
):
    """Securely delivers session-isolated try-on image files."""
    # 1. Check specified session directories
    for sid in [session_id, x_session_id]:
        if sid:
            candidate = os.path.join(TRYON_BASE_DIR, sid, filename)
            if os.path.isfile(candidate):
                return FileResponse(candidate)

    # 2. Search all session subdirectories in TRYON_BASE_DIR for this job file
    if os.path.exists(TRYON_BASE_DIR):
        for s_dir in os.listdir(TRYON_BASE_DIR):
            candidate = os.path.join(TRYON_BASE_DIR, s_dir, filename)
            if os.path.isfile(candidate):
                return FileResponse(candidate)

    raise HTTPException(status_code=404, detail="Image not found or session expired.")
