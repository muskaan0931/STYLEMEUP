import re
from typing import List, Dict, Any, Optional, Tuple
from app.ml.compatibility_model import OutfitCompatibilityModel
from app.models.schemas import Outfit, ScoreFactor

FORMALITY_SCALE = {
    'Relaxed': 1.0,
    'Casual': 1.2,
    'Smart Casual': 2.0,
    'Formal': 3.0,
    'Black Tie': 3.5
}

OCCASION_RULES: Dict[str, Dict[str, Any]] = {
    'College': {
        'formality_range': (1.0, 2.2),
        'preferred_subcats': {'t-shirt', 'shirt', 'jeans', 'chino', 'sneaker', 'hoodie', 'sweater'},
        'discouraged_subcats': {'tuxedo', 'gown', 'tie', 'oxford'},
        'desc': 'Casual, comfortable campus aesthetic.'
    },
    'College Presentation': {
        'formality_range': (1.8, 2.8),
        'preferred_subcats': {'shirt', 'blazer', 'trouser', 'chino', 'loafer', 'derby'},
        'discouraged_subcats': {'hoodie', 'flip-flop', 'shorts', 'sweatpant'},
        'desc': 'Smart casual presentation-ready ensemble.'
    },
    'Office': {
        'formality_range': (2.0, 3.2),
        'preferred_subcats': {'shirt', 'trouser', 'blazer', 'loafer', 'oxford', 'derby', 'flat'},
        'discouraged_subcats': {'shorts', 'graphic tee', 'distressed', 'sweatpant'},
        'desc': 'Polished and professional workplace styling.'
    },
    'Work': {
        'formality_range': (2.0, 3.2),
        'preferred_subcats': {'shirt', 'trouser', 'blazer', 'loafer', 'oxford', 'derby', 'flat'},
        'discouraged_subcats': {'shorts', 'graphic tee', 'distressed', 'sweatpant'},
        'desc': 'Polished and professional workplace styling.'
    },
    'Job Interview': {
        'formality_range': (2.6, 3.8),
        'preferred_subcats': {'shirt', 'trouser', 'blazer', 'suit', 'oxford', 'derby', 'loafer'},
        'discouraged_subcats': {'t-shirt', 'sneaker', 'shorts', 'distressed', 'hoodie', 'sandal'},
        'desc': 'Elevated, high-formality confidence ensemble.'
    },
    'Formal Meeting': {
        'formality_range': (2.5, 3.6),
        'preferred_subcats': {'shirt', 'trouser', 'blazer', 'loafer', 'oxford', 'derby'},
        'discouraged_subcats': {'t-shirt', 'shorts', 'sneaker', 'hoodie'},
        'desc': 'Sophisticated, business-formal coordination.'
    },
    'Casual Outing': {
        'formality_range': (1.0, 2.0),
        'preferred_subcats': {'t-shirt', 'jeans', 'sneaker', 'jacket', 'sweater', 'shorts'},
        'discouraged_subcats': {'tuxedo', 'gown', 'formal suit'},
        'desc': 'Relaxed, versatile off-duty look.'
    },
    'Casual': {
        'formality_range': (1.0, 2.0),
        'preferred_subcats': {'t-shirt', 'jeans', 'sneaker', 'jacket', 'sweater', 'shorts'},
        'discouraged_subcats': {'tuxedo', 'gown', 'formal suit'},
        'desc': 'Relaxed, versatile off-duty look.'
    },
    'Dinner': {
        'formality_range': (1.8, 3.0),
        'preferred_subcats': {'shirt', 'trouser', 'blazer', 'dress', 'loafer', 'boot', 'heel'},
        'discouraged_subcats': {'sweatpant', 'hoodie', 'running shoe'},
        'desc': 'Refined evening and dinner appropriate combination.'
    },
    'Party': {
        'formality_range': (1.6, 3.2),
        'preferred_subcats': {'shirt', 'jacket', 'dress', 'boot', 'sneaker', 'blazer'},
        'discouraged_subcats': {'sweatpant', 'running shoe', 'formal suit'},
        'desc': 'Expressive, stylish party attire.'
    },
    'Formal': {
        'formality_range': (2.6, 4.0),
        'preferred_subcats': {'blazer', 'trouser', 'suit', 'dress', 'oxford', 'derby', 'heel'},
        'discouraged_subcats': {'sneaker', 't-shirt', 'shorts', 'hoodie'},
        'desc': 'Strict formal elegance.'
    },
    'Travel': {
        'formality_range': (1.0, 1.8),
        'preferred_subcats': {'t-shirt', 'sweater', 'jeans', 'chino', 'sneaker', 'jacket'},
        'discouraged_subcats': {'tuxedo', 'gown', 'heel', 'oxford'},
        'desc': 'Comfortable, breathable transit combination.'
    },
    'Wedding / Festive': {
        'formality_range': (2.5, 4.0),
        'preferred_subcats': {'dress', 'blazer', 'suit', 'trouser', 'loafer', 'oxford', 'heel'},
        'discouraged_subcats': {'distressed', 'hoodie', 'sneaker', 'graphic tee'},
        'desc': 'Festive celebration elegance.'
    },
    'Festive': {
        'formality_range': (2.5, 4.0),
        'preferred_subcats': {'dress', 'blazer', 'suit', 'trouser', 'loafer', 'oxford', 'heel'},
        'discouraged_subcats': {'distressed', 'hoodie', 'sneaker', 'graphic tee'},
        'desc': 'Festive celebration elegance.'
    },
    'Sports / Outdoor': {
        'formality_range': (0.8, 1.6),
        'preferred_subcats': {'sneaker', 't-shirt', 'shorts', 'jacket', 'hoodie'},
        'discouraged_subcats': {'blazer', 'oxford', 'dress', 'trouser', 'heel'},
        'desc': 'Athletic and active outdoor outfit.'
    }
}


def _item_text(item: Dict[str, Any]) -> str:
    return f"{item.get('name', '')} {item.get('subcategory', '')} {item.get('category', '')}".lower()


def evaluate_occasion_alignment(items: List[Dict[str, Any]], occasion: str) -> Tuple[float, str]:
    """Calculates occasion suitability score in [40.0, 100.0] and an explanatory note."""
    rule = OCCASION_RULES.get(occasion, OCCASION_RULES['Casual'])
    target_min, target_max = rule['formality_range']

    formalities = [FORMALITY_SCALE.get(i.get('formality', 'Casual'), 1.5) for i in items]
    mean_formality = sum(formalities) / max(1, len(formalities))

    # Score formality alignment (peaks inside the target range)
    if target_min <= mean_formality <= target_max:
        formality_score = 100.0
    elif mean_formality < target_min:
        distance = target_min - mean_formality
        formality_score = max(40.0, 100.0 - distance * 45.0)
    else:
        distance = mean_formality - target_max
        formality_score = max(40.0, 100.0 - distance * 40.0)

    # Subcategory preferences and checks
    pref_hits = 0
    disc_hits = 0
    all_text = " ".join(_item_text(i) for i in items)

    for p in rule['preferred_subcats']:
        if re.search(r'\b' + re.escape(p), all_text):
            pref_hits += 1

    for d in rule['discouraged_subcats']:
        if re.search(r'\b' + re.escape(d), all_text):
            disc_hits += 1

    subcat_mod = min(15.0, pref_hits * 5.0) - (disc_hits * 20.0)
    final_occ_score = max(35.0, min(100.0, formality_score + subcat_mod))

    if disc_hits > 0:
        note = f"Contains casual elements that may feel relaxed for {occasion}."
    elif final_occ_score >= 85:
        note = f"Strongly aligned with {occasion} expectations ({rule['desc']})."
    else:
        note = f"Moderately aligned with {occasion} formality."

    return round(final_occ_score, 1), note


def evaluate_weather_suitability(items: List[Dict[str, Any]], weather: str) -> Tuple[float, str]:
    """Evaluates outfit practicality for the chosen weather condition."""
    weather_clean = weather.strip().title()
    has_outerwear = any(i.get('category') == 'Outerwear' for i in items)
    has_knit = any(re.search(r'sweater|knit|hoodie|cardigan|sweatshirt', _item_text(i)) for i in items)
    has_boots = any(re.search(r'boot', _item_text(i)) for i in items)
    has_sandals = any(re.search(r'sandal|flip', _item_text(i)) for i in items)

    score = 80.0

    if weather_clean == 'Hot':
        if has_outerwear:
            score -= 35.0
            note = "Layered outerwear will feel uncomfortably warm in hot weather."
        elif has_knit:
            score -= 20.0
            note = "Heavy knitwear is impractical for hot temperatures."
        elif has_sandals or any(re.search(r'short|linen|t-shirt', _item_text(i)) for i in items):
            score += 18.0
            note = "Lightweight, breathable garments keep you cool in the heat."
        else:
            score += 10.0
            note = "Light single-layer outfit suitable for hot conditions."

    elif weather_clean == 'Cold':
        if has_outerwear:
            score += 20.0
            note = "Outerwear provides necessary warmth and insulation against the cold."
        elif has_knit:
            score += 10.0
            note = "Knit layer offers decent warmth; consider adding a jacket in low temperatures."
        else:
            score -= 30.0
            note = "Missing an outer layer or jacket for cold weather protection."

    elif weather_clean == 'Rainy':
        if has_outerwear:
            score += 18.0
            note = "Outer layer guards against rain and moisture."
        if has_boots:
            score += 12.0
            note = "Boots provide solid traction and splash protection in rain."
        elif has_sandals:
            score -= 30.0
            note = "Open footwear is impractical in wet and rainy conditions."
        else:
            score += 5.0
            note = "Acceptable rain profile; bring an umbrella or weather coat."

    else:  # Mild or Warm
        score = 92.0
        note = f"Comfortable, well-balanced temperature profile for {weather_clean} conditions."

    final_weather_score = max(40.0, min(100.0, score))
    return round(final_weather_score, 1), note


class OutfitRecommender:
    def __init__(self, compatibility_model: Optional[OutfitCompatibilityModel] = None):
        self.compat_model = compatibility_model or OutfitCompatibilityModel()

    def generate_recommendations(
        self,
        wardrobe_items: List[Dict[str, Any]],
        occasion: str = 'Casual',
        style: str = 'Any',
        season: str = 'Any',
        weather: str = 'Mild',
        model_type: str = 'xgboost',
        user_feedback: Optional[Dict[str, Any]] = None,
        max_outfits: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Generates context-aware, personalized outfit recommendations from owned items.
        Strictly operates on items the user owns.
        Combines ML compatibility (50%), occasion suitability (30%), and weather practicality (20%).
        """
        if not wardrobe_items:
            return []

        candidates = wardrobe_items
        if style != 'Any':
            style_matches = [i for i in wardrobe_items if i.get('style') == style]
            has_top_bot = any(i.get('category') in ['Tops', 'Dresses'] for i in style_matches) and \
                          any(i.get('category') in ['Bottoms', 'Dresses'] for i in style_matches)
            if has_top_bot:
                candidates = style_matches

        tops = [i for i in candidates if i.get('category') == 'Tops']
        bottoms = [i for i in candidates if i.get('category') == 'Bottoms']
        dresses = [i for i in candidates if i.get('category') == 'Dresses']
        footwear = [i for i in candidates if i.get('category') == 'Footwear']
        outerwear = [i for i in candidates if i.get('category') == 'Outerwear']

        if not footwear:
            footwear = []

        outfits_raw = []
        seen_combos = set()

        def process_candidate_combo(combo_items: List[Dict[str, Any]], name_prefix: str, id_suffix: str):
            top_it = next((i for i in combo_items if i.get('category') in ('Tops', 'Dresses')), None)
            bot_it = next((i for i in combo_items if i.get('category') == 'Bottoms'), None)
            shoes_it = next((i for i in combo_items if i.get('category') == 'Footwear'), None)
            outer_it = next((i for i in combo_items if i.get('category') == 'Outerwear'), None)

            # 1. ML Compatibility score
            compat_res = self.compat_model.predict_compatibility(
                top=top_it, bottom=bot_it, footwear=shoes_it, outerwear=outer_it,
                occasion=occasion, style=style, weather=weather, model_type=model_type
            )
            compat_score = compat_res['score']

            # 2. Occasion score
            occ_score, occ_note = evaluate_occasion_alignment(combo_items, occasion)

            # 3. Weather score
            weath_score, weath_note = evaluate_weather_suitability(combo_items, weather)

            # Combined transparent ranking formula
            raw_combined = (0.50 * compat_score) + (0.30 * occ_score) + (0.20 * weath_score)
            final_score = self._apply_feedback_mod(raw_combined, combo_items, user_feedback)

            # Structured factors
            factors = [
                {'label': 'ML Compatibility', 'score': round(compat_score), 'note': f"Compatibility assessed via {compat_res.get('model_used', 'ML model')}."},
                {'label': 'Occasion Alignment', 'score': round(occ_score), 'note': occ_note},
                {'label': 'Weather Practicality', 'score': round(weath_score), 'note': weath_note},
            ]

            reasons = [
                f"{occ_note}",
                f"{weath_note}",
                f"{compat_res['whyItWorks']}"
            ]

            outfits_raw.append({
                'id': f"rec_{len(outfits_raw)+1}_{id_suffix}",
                'name': f"{occasion} {name_prefix}",
                'occasion': occasion,
                'style': top_it.get('style', style if style != 'Any' else 'Casual'),
                'season': season if season != 'Any' else 'All Season',
                'items': [i['id'] for i in combo_items],
                'score': final_score,
                'factors': factors,
                'whyItWorks': f"{occ_note} {weath_note}",
                'reasons': reasons,
                'saved': False,
                'favorite': False
            })

        # 1. Tops + Bottoms + Footwear (+ optional Outerwear)
        for t in tops:
            for b in bottoms:
                for f in footwear:
                    combo_key = tuple(sorted([t['id'], b['id'], f['id']]))
                    if combo_key not in seen_combos:
                        seen_combos.add(combo_key)
                        process_candidate_combo([t, b, f], f"{t.get('style', 'Classic')} Look", f"{t['id']}_{b['id']}")

                    if weather != 'Hot':
                        for o in outerwear:
                            combo_outer_key = tuple(sorted([t['id'], b['id'], f['id'], o['id']]))
                            if combo_outer_key not in seen_combos:
                                seen_combos.add(combo_outer_key)
                                process_candidate_combo([o, t, b, f], f"Layered {o.get('style', 'Smart')} Ensemble", f"{t['id']}_{b['id']}_{o['id']}")

        # 2. Dresses + Footwear (+ optional Outerwear)
        for d in dresses:
            for f in footwear:
                combo_d_key = tuple(sorted([d['id'], f['id']]))
                if combo_d_key not in seen_combos:
                    seen_combos.add(combo_d_key)
                    process_candidate_combo([d, f], f"{d.get('name', 'Dress')} Look", f"{d['id']}_{f['id']}")

                for o in outerwear:
                    combo_do_key = tuple(sorted([d['id'], f['id'], o['id']]))
                    if combo_do_key not in seen_combos:
                        seen_combos.add(combo_do_key)
                        process_candidate_combo([o, d, f], f"Layered {d.get('name', 'Dress')}", f"{d['id']}_{f['id']}_{o['id']}")

        outfits_raw.sort(key=lambda x: x['score'], reverse=True)
        return outfits_raw[:max_outfits]

    def _apply_feedback_mod(self, score: float, items: List[Dict[str, Any]], feedback: Optional[Dict[str, Any]]) -> float:
        if not feedback:
            return round(score, 1)

        liked_colors = set(feedback.get('liked_colors', []))
        disliked_colors = set(feedback.get('disliked_colors', []))

        colors = []
        for it in items:
            for c in it.get('colors', []):
                colors.append(c)

        for c in colors:
            if c in liked_colors:
                score += 3.5
            if c in disliked_colors:
                score -= 4.0

        return round(float(min(99.0, max(40.0, score))), 1)
