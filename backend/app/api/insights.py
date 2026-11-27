from fastapi import APIRouter, Header
from app.services.wardrobe_manager import WardrobeManager

router = APIRouter(prefix="/api/insights", tags=["Style Insights"])

@router.get("")
def get_style_insights(x_session_id: str = Header(default="default")):
    mgr = WardrobeManager(x_session_id); items = mgr.get_all_items(); outfits = mgr.get_saved_outfits(); feedback = mgr.get_feedback()

    # Style distribution
    styles = {}
    colors = {}
    formalities = {}
    categories = {}

    for it in items:
        st = it.get('style', 'Casual')
        styles[st] = styles.get(st, 0) + 1

        for c in it.get('colors', []):
            colors[c] = colors.get(c, 0) + 1

        f = it.get('formality', 'Casual')
        formalities[f] = formalities.get(f, 0) + 1

        cat = it.get('category', 'Tops')
        categories[cat] = categories.get(cat, 0) + 1

    # Versatility
    avg_versatility = round(sum(it.get('versatility', 70) for it in items) / max(len(items), 1), 1)
    most_versatile = sorted(items, key=lambda x: x.get('versatility', 0), reverse=True)[:5]
    most_worn = sorted(items, key=lambda x: x.get('timesUsed', 0), reverse=True)[:5]

    return {
        "total_items": len(items),
        "total_saved_outfits": len(outfits),
        "average_versatility": avg_versatility,
        "style_distribution": styles,
        "color_distribution": colors,
        "formality_distribution": formalities,
        "category_distribution": categories,
        "most_versatile_items": most_versatile,
        "most_worn_items": most_worn,
        "liked_colors": feedback.get('liked_colors', []),
        "disliked_colors": feedback.get('disliked_colors', []),
    }
