import json
import time
import urllib.request
import urllib.parse
from typing import Dict, Any, Optional

# In-memory weather cache: key -> (timestamp, data)
_WEATHER_CACHE: Dict[str, tuple[float, Dict[str, Any]]] = {}
CACHE_TTL_SECONDS = 600.0  # 10 minutes

# WMO Weather Interpretation Codes (WW)
WMO_CODE_MAP = {
    0: ("Clear sky", "Clear", "Warm"),
    1: ("Mainly clear", "Partly Cloudy", "Mild"),
    2: ("Partly cloudy", "Partly Cloudy", "Mild"),
    3: ("Overcast", "Overcast", "Mild"),
    45: ("Foggy", "Foggy", "Cold"),
    48: ("Depositing rime fog", "Foggy", "Cold"),
    51: ("Light drizzle", "Light Rain", "Rainy"),
    53: ("Moderate drizzle", "Rainy", "Rainy"),
    55: ("Dense drizzle", "Rainy", "Rainy"),
    61: ("Slight rain", "Rainy", "Rainy"),
    63: ("Moderate rain", "Rainy", "Rainy"),
    65: ("Heavy rain", "Heavy Rain", "Rainy"),
    71: ("Slight snowfall", "Snowy", "Cold"),
    73: ("Moderate snowfall", "Snowy", "Cold"),
    75: ("Heavy snowfall", "Snowy", "Cold"),
    80: ("Slight rain showers", "Showers", "Rainy"),
    81: ("Moderate rain showers", "Showers", "Rainy"),
    82: ("Violent rain showers", "Heavy Rain", "Rainy"),
    95: ("Thunderstorm", "Thunderstorm", "Rainy"),
}

DEFAULT_LOCATIONS = {
    "New York": (40.7128, -74.0060),
    "London": (51.5074, -0.1278),
    "Paris": (48.8566, 2.3522),
    "Tokyo": (35.6762, 139.6503),
    "Mumbai": (19.0760, 72.8777),
    "Sydney": (-33.8688, 151.2093),
    "San Francisco": (37.7749, -122.4194),
    "Berlin": (52.5200, 13.4050),
}


def geocode_city(city_name: str) -> Optional[tuple[float, float, str]]:
    """Geocode city name using Open-Meteo Geocoding API with fallback to common defaults."""
    clean_city = city_name.strip()
    if clean_city in DEFAULT_LOCATIONS:
        lat, lon = DEFAULT_LOCATIONS[clean_city]
        return lat, lon, clean_city

    try:
        url = f"https://geocoding-api.open-meteo.com/v1/search?name={urllib.parse.quote(clean_city)}&count=1&language=en&format=json"
        req = urllib.request.Request(url, headers={"User-Agent": "STYLEMEUP-Weather/2.0"})
        with urllib.request.urlopen(req, timeout=3.5) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            results = data.get("results")
            if results and len(results) > 0:
                first = results[0]
                matched_name = f"{first.get('name')}, {first.get('country_code', '')}".strip(', ')
                return float(first["latitude"]), float(first["longitude"]), matched_name
    except Exception:
        pass

    # Fallback to London coordinates if unknown
    return 51.5074, -0.1278, clean_city


def get_current_weather(city: str = "New York", lat: Optional[float] = None, lon: Optional[float] = None) -> Dict[str, Any]:
    """
    Fetches real-time weather from Open-Meteo API.
    Handles network failures gracefully by providing realistic fallback data.
    """
    resolved_city = city.strip() or "New York"
    cache_key = f"{resolved_city}_{lat}_{lon}"
    now = time.time()

    if cache_key in _WEATHER_CACHE:
        ts, cached = _WEATHER_CACHE[cache_key]
        if now - ts < CACHE_TTL_SECONDS:
            return cached

    # Resolve coordinates if not provided
    if lat is None or lon is None:
        coords = geocode_city(resolved_city)
        if coords:
            lat, lon, resolved_city = coords
        else:
            lat, lon = 40.7128, -74.0060

    url = (
        f"https://api.open-meteo.com/v1/forecast?"
        f"latitude={lat:.4f}&longitude={lon:.4f}&"
        f"current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m"
    )

    try:
        req = urllib.request.Request(url, headers={"User-Agent": "STYLEMEUP-Weather/2.0"})
        with urllib.request.urlopen(req, timeout=4.0) as resp:
            raw = json.loads(resp.read().decode('utf-8'))
            cur = raw.get("current", {})
            temp = float(cur.get("temperature_2m", 20.0))
            feels_like = float(cur.get("apparent_temperature", temp))
            humidity = int(cur.get("relative_humidity_2m", 50))
            precipitation = float(cur.get("precipitation", 0.0))
            wind = float(cur.get("wind_speed_10m", 5.0))
            wmo_code = int(cur.get("weather_code", 1))

            condition_desc, condition_short, weather_tag = WMO_CODE_MAP.get(
                wmo_code, ("Mainly clear", "Clear", "Mild")
            )

            # Categorize weather for recommendation logic
            if precipitation > 0.3 or "Rain" in condition_short:
                category = "Rainy"
            elif temp >= 27.0:
                category = "Hot"
            elif temp <= 12.0:
                category = "Cold"
            elif temp >= 20.0:
                category = "Warm"
            else:
                category = "Mild"

            result = {
                "city": resolved_city,
                "latitude": lat,
                "longitude": lon,
                "temperature": round(temp, 1),
                "feels_like": round(feels_like, 1),
                "humidity": humidity,
                "precipitation": round(precipitation, 2),
                "wind_speed": round(wind, 1),
                "condition": condition_short,
                "description": condition_desc,
                "category": category,
                "source": "open_meteo",
                "is_cached": False,
                "timestamp": now,
            }
            _WEATHER_CACHE[cache_key] = (now, result)
            return result
    except Exception as err:
        # Graceful fallback: return reasonable baseline
        fallback_temp = 21.0
        fallback_cat = "Mild"
        return {
            "city": resolved_city,
            "latitude": lat or 40.7128,
            "longitude": lon or -74.0060,
            "temperature": fallback_temp,
            "feels_like": fallback_temp,
            "humidity": 55,
            "precipitation": 0.0,
            "wind_speed": 7.0,
            "condition": "Mild / Clear",
            "description": "Clear and pleasant",
            "category": fallback_cat,
            "source": "offline_fallback",
            "is_cached": False,
            "timestamp": now,
            "note": "Using conservative defaults due to network timeout."
        }
