from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field

Category = Literal[
    'Tops',
    'Bottoms',
    'Dresses',
    'Outerwear',
    'Footwear',
    'Accessories',
]

Pattern = Literal[
    'Solid',
    'Striped',
    'Plaid',
    'Floral',
    'Geometric',
    'Textured',
]

Style = Literal[
    'Casual',
    'Minimalist',
    'Smart Casual',
    'Formal',
    'Bohemian',
    'Streetwear',
    'Classic',
    'Contemporary',
]

Formality = Literal['Relaxed', 'Casual', 'Smart Casual', 'Formal', 'Black Tie']

Season = Literal['Spring', 'Summer', 'Autumn', 'Winter', 'All Season']

Occasion = Literal[
    'Casual',
    'College',
    'College Presentation',
    'Office',
    'Job Interview',
    'Formal Meeting',
    'Casual Outing',
    'Dinner',
    'Party',
    'Formal',
    'Travel',
    'Wedding / Festive',
    'Sports / Outdoor',
    'Festive',
    'Work',
]

class ClothingItem(BaseModel):
    id: str
    name: str
    image: str
    category: Category
    subcategory: Optional[str] = None
    colors: List[str]
    hex_code: Optional[str] = None
    pattern: Pattern = 'Solid'
    style: Style = 'Casual'
    formality: Formality = 'Casual'
    season: Season = 'All Season'
    dateAdded: str
    favorite: bool = False
    versatility: int = 70
    compatibleWith: List[str] = Field(default_factory=list)
    timesUsed: int = 0
    confidence: Optional[float] = 1.0
    is_user_corrected: bool = False
    material: Optional[str] = None
    occasions: Optional[List[Occasion]] = None

class ClothingItemCreate(BaseModel):
    name: Optional[str] = None
    image: str
    category: Category
    subcategory: Optional[str] = None
    colors: List[str]
    hex_code: Optional[str] = None
    pattern: Pattern = 'Solid'
    style: Style = 'Casual'
    formality: Formality = 'Casual'
    season: Season = 'All Season'
    favorite: bool = False
    confidence: Optional[float] = 1.0
    is_user_corrected: bool = False
    material: Optional[str] = None

class ClothingItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[Category] = None
    subcategory: Optional[str] = None
    colors: Optional[List[str]] = None
    hex_code: Optional[str] = None
    pattern: Optional[Pattern] = None
    style: Optional[Style] = None
    formality: Optional[Formality] = None
    season: Optional[Season] = None
    favorite: Optional[bool] = None
    is_user_corrected: Optional[bool] = None

class ScoreFactor(BaseModel):
    label: str
    score: int
    note: Optional[str] = ''
    note: str

class Outfit(BaseModel):
    id: str
    name: str
    occasion: Occasion
    style: Style
    season: Season
    items: List[str]
    score: float
    factors: List[ScoreFactor]
    whyItWorks: str
    saved: bool = False
    favorite: bool = False
    created_at: Optional[str] = None

class OutfitGenerateRequest(BaseModel):
    occasion: Occasion = 'Casual'
    style: Optional[str] = 'Any'
    season: Optional[str] = 'Any'
    weather: Optional[str] = 'Mild'
    model_type: Optional[str] = 'rf'
    max_outfits: Optional[int] = 10

class OutfitScoreRequest(BaseModel):
    item_ids: List[str]
    occasion: Occasion = 'Casual'
    style: Optional[str] = 'Any'
    weather: Optional[str] = 'Mild'
    model_type: Optional[str] = 'rf'

class OutfitScoreResponse(BaseModel):
    score: float
    factors: List[ScoreFactor]
    whyItWorks: str
    reasons: List[str]
    model_used: str

class GapInsight(BaseModel):
    id: str
    category: Category
    title: str
    explanation: str
    existingItemIds: List[str] = Field(default_factory=list)
    impact: str
    severity: Literal['Low', 'Moderate', 'Notable']
    additional_combinations: int = 0
    priority: str = 'Medium'

class SimItem(BaseModel):
    id: str
    name: str
    image: Optional[str] = None
    category: Category
    colors: List[str]
    style: Style
    formality: Formality
    reason: str
    currentCombos: int
    potentialCombos: int
    unlocks: List[Dict[str, Any]] = Field(default_factory=list)

class GapAnalysisResponse(BaseModel):
    summary: str
    category_counts: Dict[str, int]
    formality_distribution: Dict[str, int]
    total_items: int
    baseline_combos: int
    baseline_high_scoring: int
    gaps: List[GapInsight]
    simulations: List[SimItem]

class FeedbackRequest(BaseModel):
    item_ids: List[str]
    is_liked: bool
    outfit_id: Optional[str] = None

class CVAnalysisResponse(BaseModel):
    category: Category
    subcategory: str
    colors: List[str]
    hex_code: str
    color_palette: str
    pattern: Pattern
    style: Style
    formality: Formality
    season: Season
    confidence: Optional[float] = None
    material: str
    suitable_occasions: List[Occasion]
    image_url: str
    visual_features: Optional[Dict[str, Any]] = None
    attribute_sources: Dict[str, str] = Field(default_factory=dict)
    prediction_source: str = 'trained_model'
    duplicate_warning: Optional[Dict[str, Any]] = None
    image_quality: Optional[Dict[str, Any]] = None
