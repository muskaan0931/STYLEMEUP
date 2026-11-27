import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import health, wardrobe, cv, outfits, gaps, profile, insights, weather, tryon

app = FastAPI(
    title="STYLEMEUP API",
    description="End-to-end AI-Powered Personal Wardrobe Intelligence & Outfit Recommendation System",
    version="2.0.0"
)

# CORS middleware for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file directories for images
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
UPLOADS_DIR = os.path.join(DATA_DIR, 'uploads')
SAMPLE_IMG_DIR = os.path.join(DATA_DIR, 'user_wardrobe_images')

os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(SAMPLE_IMG_DIR, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")
app.mount("/sample_images", StaticFiles(directory=SAMPLE_IMG_DIR), name="sample_images")

# Register API routes
app.include_router(health.router)
app.include_router(wardrobe.router)
app.include_router(cv.router)
app.include_router(outfits.router)
app.include_router(gaps.router)
app.include_router(profile.router)
app.include_router(insights.router)
app.include_router(weather.router)
app.include_router(tryon.router)

@app.get("/")
def root():
    return {
        "message": "Welcome to STYLEMEUP — AI-Powered Personal Wardrobe Intelligence System API",
        "docs_url": "/docs",
        "health_check": "/api/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
