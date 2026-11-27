from fastapi import APIRouter, Header, HTTPException
from typing import Dict, Any
from app.models.schemas import GapAnalysisResponse
from app.services.wardrobe_manager import WardrobeManager
from app.services.gap_analyzer import WardrobeGapAnalyzer

router = APIRouter(prefix="/api/gaps", tags=["Wardrobe Gap Analysis"])


@router.get("/analyze")
def analyze_wardrobe_gaps(x_session_id: str = Header(default="default")):
    mgr=WardrobeManager(x_session_id); gap_analyzer=WardrobeGapAnalyzer(); items = mgr.get_all_items()
    res = gap_analyzer.analyze(items); res["dismissed"] = mgr.get_gap_status(); return res

@router.post("/simulate")
def simulate_item(payload: Dict[str, Any], x_session_id: str = Header(default="default")):
    mgr=WardrobeManager(x_session_id); gap_analyzer=WardrobeGapAnalyzer(); items = mgr.get_all_items(); res = gap_analyzer.analyze(items)
    sim_id = payload.get("sim_id")
    target_sim = next((s for s in res['simulations'] if s['id'] == sim_id), res['simulations'][0] if res['simulations'] else None)
    return {
        "simulation": target_sim,
        "baseline_combos": res['baseline_combos'],
        "potential_combos": target_sim['potentialCombos'] if target_sim else res['baseline_combos'],
        "unlocked_count": (target_sim['potentialCombos'] - res['baseline_combos']) if target_sim else 0
    }

@router.post("/status")
def set_gap_status(payload: Dict[str, Any], x_session_id: str = Header(default="default")):
    gap_id=payload.get("gap_id"); status=payload.get("status")
    if not gap_id or status not in {"dismissed","not_relevant"}: raise HTTPException(status_code=400, detail="gap_id and valid status are required")
    return WardrobeManager(x_session_id).set_gap_status(gap_id,status)

@router.get("/status")
def get_gap_status(x_session_id: str = Header(default="default")):
    return WardrobeManager(x_session_id).get_gap_status()