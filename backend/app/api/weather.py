from fastapi import APIRouter, Query, HTTPException
from typing import Optional, Dict, Any
from app.services.weather_service import get_current_weather

router = APIRouter(prefix="/api/weather", tags=["Weather"])


@router.get("/current")
def get_weather(
    city: Optional[str] = Query(default="New York"),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None)
) -> Dict[str, Any]:
    """
    Returns current live weather conditions via Open-Meteo for the requested city or coordinates.
    """
    try:
        weather_data = get_current_weather(city=city or "New York", lat=lat, lon=lon)
        return weather_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve weather: {str(e)}")
