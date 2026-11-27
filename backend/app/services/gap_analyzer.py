"""Personal wardrobe gap analysis.
Intelligent, data-driven recommendation of hypothetical candidate garments.
Computes transparent Wardrobe Utility Scores without fabricating predictions.
Hypothetical items are stamped "HYPOTHETICAL — NOT OWNED" and never treated as owned.
"""
import re
import warnings
from collections import Counter
from itertools import product
from typing import List, Dict, Any, Optional, Tuple
import numpy as np

from app.ml.compatibility_model import OutfitCompatibilityModel
from app.ml.feature_extractor import extract_outfit_features

NEUTRAL_COLORS = {
    'White', 'Ivory', 'Beige', 'Cream', 'Camel', 'Tan',
    'Black', 'Charcoal', 'Gray', 'Grey', 'Navy', 'Navy Blue', 'Khaki / Brown', 'Beige / Cream',
}
CATEGORIES = ['Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Footwear', 'Accessories']
CATEGORY_TARGETS = {'Tops': 5, 'Bottoms': 4, 'Dresses': 1, 'Outerwear': 2, 'Footwear': 3, 'Accessories': 2}
DARK_NEUTRALS = {'Black', 'Charcoal', 'Navy', 'Navy Blue', 'Gray', 'Grey'}
LIGHT_NEUTRALS = {'White', 'Ivory', 'Cream', 'Beige'}
FORMALITY_LEVEL = {'Relaxed': 1.0, 'Casual': 1.2, 'Smart Casual': 2.0, 'Formal': 3.0, 'Black Tie': 3.5}

OCCASIONS = {
    'Casual': (0.0, 2.0),
    'College': (0.0, 2.2),
    'College Presentation': (1.8, 2.8),
    'Office': (1.8, 3.2),
    'Job Interview': (2.6, 3.8),
    'Formal Meeting': (2.5, 3.6),
    'Party': (1.8, 3.5),
    'Formal': (2.6, 4.0),
    'Travel': (0.0, 1.9),
    'Dinner': (1.8, 3.0),
}


def _text(item: Dict[str, Any]) -> str:
    return f"{item.get('subcategory', '')} {item.get('name', '')}".lower()


def _color(item: Dict[str, Any]) -> str:
    cols = item.get('colors') or []
    return cols[0] if cols else ''


def _formality(item: Dict[str, Any]) -> float:
    return FORMALITY_LEVEL.get(item.get('formality', 'Casual'), 1.5)


def _has(item: Dict[str, Any], pattern: str) -> bool:
    return re.search(pattern, _text(item)) is not None


# Dynamic Archetype Candidates representing hypothetical purchases evaluated against gaps
CANDIDATE_ARCHETYPES = [
    {
        'id': 'cand-tailored-trousers',
        'name': 'Tailored Straight-Fit Trousers',
        'category': 'Bottoms',
        'subcategory': 'Trousers',
        'colors': ['Charcoal'],
        'formality': 'Formal',
        'style': 'Classic',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Cold', 'Mild'],
        'why': 'Versatile formal anchor for interviews, presentations, and office settings.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Bottoms' and _formality(i) >= 2.0) == 0
    },
    {
        'id': 'cand-neutral-blazer',
        'name': 'Structured Navy Blazer',
        'category': 'Outerwear',
        'subcategory': 'Blazer',
        'colors': ['Navy'],
        'formality': 'Smart Casual',
        'style': 'Smart Casual',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Cold', 'Mild', 'Rainy'],
        'why': 'Instantly elevates casual shirts, tops and jeans to professional presentation readiness.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Outerwear' and _has(i, r'blazer')) == 0
    },
    {
        'id': 'cand-white-shirt',
        'name': 'Crisp Poplin Button-Down Shirt',
        'category': 'Tops',
        'subcategory': 'Shirt',
        'colors': ['White'],
        'formality': 'Smart Casual',
        'style': 'Classic',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Warm', 'Mild'],
        'why': 'Foundational layering top for interviews, office meetings and formal occasions.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Tops' and _has(i, r'shirt|blouse') and not _has(i, r't-?shirt')) == 0
    },
    {
        'id': 'cand-leather-loafers',
        'name': 'Classic Leather Loafers',
        'category': 'Footwear',
        'subcategory': 'Loafers',
        'colors': ['Black'],
        'formality': 'Formal',
        'style': 'Classic',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Mild', 'Cold', 'Rainy'],
        'why': 'Elevated footwear essential for formal events, dinners, and job interviews where sneakers are unsuitable.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Footwear' and _has(i, r'loafer|oxford|derby|dress shoe')) == 0
    },
    {
        'id': 'cand-minimal-sneakers',
        'name': 'Clean Leather Low-Top Sneakers',
        'category': 'Footwear',
        'subcategory': 'Sneakers',
        'colors': ['White'],
        'formality': 'Casual',
        'style': 'Minimalist',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Warm', 'Mild', 'Hot'],
        'why': 'Daily staple for casual campus life, travel and relaxed outings.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Footwear' and _has(i, r'sneaker|trainer')) == 0
    },
    {
        'id': 'cand-wool-coat',
        'name': 'Tailored Wool Overcoat',
        'category': 'Outerwear',
        'subcategory': 'Coat',
        'colors': ['Camel'],
        'formality': 'Smart Casual',
        'style': 'Classic',
        'pattern': 'Solid',
        'season': 'Winter',
        'weather_coverage': ['Cold'],
        'why': 'Cold-weather insulation layer preserving outfit elegance during winter.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Outerwear' and _has(i, r'coat|overcoat|parka')) == 0
    },
    {
        'id': 'cand-neutral-sweater',
        'name': 'Merino Crewneck Sweater',
        'category': 'Tops',
        'subcategory': 'Sweater',
        'colors': ['Grey'],
        'formality': 'Smart Casual',
        'style': 'Minimalist',
        'pattern': 'Solid',
        'season': 'Autumn',
        'weather_coverage': ['Cold', 'Mild'],
        'why': 'Mid-weight layering piece for mild and cool weather.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Tops' and _has(i, r'sweater|knit|cardigan')) == 0
    },
    {
        'id': 'cand-dark-jeans',
        'name': 'Slim Dark Indigo Denim Jeans',
        'category': 'Bottoms',
        'subcategory': 'Jeans',
        'colors': ['Navy'],
        'formality': 'Casual',
        'style': 'Casual',
        'pattern': 'Solid',
        'season': 'All Season',
        'weather_coverage': ['Mild', 'Cold'],
        'why': 'Versatile dark denim bottom suitable for college, travel and casual dining.',
        'triggers': lambda items: sum(1 for i in items if i.get('category') == 'Bottoms' and _has(i, r'jean|denim')) == 0
    }
]


class WardrobeGapAnalyzer:
    def __init__(self, compat_model=None, threshold=70.0):
        self.compat_model = compat_model or OutfitCompatibilityModel()
        self.threshold = threshold

    @staticmethod
    def _combos(items, must_include: Optional[str] = None):
        by = {c: [i for i in items if i.get('category') == c] for c in CATEGORIES}
        out = []
        for t, b, f in product(by['Tops'], by['Bottoms'], by['Footwear']):
            out.append((t, b, f, None))
            out.extend((t, b, f, o) for o in by['Outerwear'])
        for d, f in product(by['Dresses'], by['Footwear']):
            out.append((d, None, f, None))
            out.extend((d, None, f, o) for o in by['Outerwear'])
        if must_include:
            out = [c for c in out if any(p is not None and p.get('id') == must_include for p in c)]
        return out

    def _score(self, combos):
        """Batch-scores combos with the compatibility model."""
        if not combos:
            return np.array([]), np.array([])
        X = np.vstack([extract_outfit_features(t, b, f, o) for t, b, f, o in combos]).astype(np.float32)
        form = np.array([np.mean([_formality(p) for p in c if p is not None]) for c in combos])

        # Use XGBoost or Random Forest model
        model = getattr(self.compat_model, 'xgb_model', None) or getattr(self.compat_model, 'rf_model', None)
        if model is not None:
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                scores = model.predict_proba(X)[:, 1] * 100.0
        else:
            neutral = np.array([np.mean([_color(p) in NEUTRAL_COLORS for p in c if p is not None]) for c in combos])
            spread = np.array([np.std([_formality(p) for p in c if p is not None]) for c in combos])
            scores = np.clip(neutral * 60 + (1 - np.minimum(spread, 1.5)) * 40, 0, 100)
        return scores, form

    def _good(self, combos):
        scores, form = self._score(combos)
        return [(c, float(s), float(fm)) for c, s, fm in zip(combos, scores, form) if s >= self.threshold]

    @staticmethod
    def _occasion_counts(rows):
        counts = {o: 0 for o in OCCASIONS}
        for _, _, fm in rows:
            for o, (lo, hi) in OCCASIONS.items():
                if lo <= fm <= hi:
                    counts[o] += 1
        return counts

    def analyze(self, items: List[Dict[str, Any]]) -> Dict[str, Any]:
        items = [i for i in items if i.get('id')]
        by_id = {i['id']: i for i in items}
        cat_counts = {c: sum(1 for i in items if i.get('category') == c) for c in CATEGORIES}

        combos = self._combos(items)
        good_rows = self._good(combos)
        occ_counts = self._occasion_counts(good_rows)
        base_good = len(good_rows)

        # 1. Wardrobe Inventory & Balance
        inventory = []
        for c in CATEGORIES:
            have, target = cat_counts[c], CATEGORY_TARGETS[c]
            status = 'Good' if have >= target else ('Missing' if have == 0 else 'Low')
            inventory.append({'category': c, 'have': have, 'target': target, 'status': status})

        color_counter = Counter(_color(i) for i in items if _color(i))
        palette = [{'color': c, 'count': n, 'neutral': c in NEUTRAL_COLORS} for c, n in color_counter.most_common()]
        neutral_ratio = sum(n for c, n in color_counter.items() if c in NEUTRAL_COLORS) / max(1, sum(color_counter.values()))

        formality_counts = {'Casual': 0, 'Smart Casual': 0, 'Formal': 0}
        for i in items:
            lvl = _formality(i)
            formality_counts['Formal' if lvl >= 2.5 else ('Smart Casual' if lvl >= 1.8 else 'Casual')] += 1

        season_counts = {}
        for s in ['Spring', 'Summer', 'Autumn', 'Winter']:
            specific = sum(1 for i in items if i.get('season') == s)
            general = sum(1 for i in items if i.get('season') in (None, 'All Season'))
            season_counts[s] = {'specific': specific, 'usable': specific + general}

        usage = Counter()
        for combo, _, _ in good_rows:
            for p in combo:
                if p is not None:
                    usage[p['id']] += 1
        wearable = [i for i in items if i.get('category') != 'Accessories']
        workhorses = [{'id': i['id'], 'name': i['name'], 'goodOutfits': usage[i['id']]}
                      for i in sorted(wearable, key=lambda x: usage[x['id']], reverse=True)[:3] if usage[i['id']] > 0]
        underused = [{'id': i['id'], 'name': i['name'], 'goodOutfits': 0} for i in wearable if usage[i['id']] == 0]

        # Occasions baseline
        occasions = []
        for o in OCCASIONS:
            n = occ_counts[o]
            occasions.append({'occasion': o, 'goodOutfits': n, 'status': 'Ready' if n >= 4 else ('Limited' if n >= 1 else 'Missing')})

        # 2. Dynamic Gap Generation & Utility Scoring
        # Identify triggered archetypes based on genuine wardrobe gaps
        triggered_archetypes = [a for a in CANDIDATE_ARCHETYPES if a['triggers'](items)]
        # If all triggered archetypes are covered, suggest versatile high-value pieces
        if not triggered_archetypes:
            triggered_archetypes = CANDIDATE_ARCHETYPES[:3]

        gaps, sims = [], []
        for cand in triggered_archetypes:
            # Explicitly mark as hypothetical candidate
            virtual = {
                'id': f"__hypothetical__{cand['id']}",
                'name': cand['name'],
                'category': cand['category'],
                'subcategory': cand['subcategory'],
                'colors': cand['colors'],
                'formality': cand['formality'],
                'style': cand['style'],
                'pattern': cand['pattern'],
                'season': cand['season'],
                'hypothetical': True,
                'owned': False,
                'status_label': 'HYPOTHETICAL — NOT OWNED'
            }

            # Evaluate against real owned items
            new_rows = self._good(self._combos(items + [virtual], must_include=virtual['id']))
            unlocked = len(new_rows)
            new_occ = self._occasion_counts(new_rows)
            fixes = [o for o in OCCASIONS if occ_counts[o] < 4 and new_occ[o] > 0]

            pair_counter = Counter(p['id'] for combo, _, _ in new_rows for p in combo if p is not None and p['id'] in by_id)
            examples = []
            for combo, sc, _ in sorted(new_rows, key=lambda r: r[1], reverse=True)[:3]:
                examples.append({
                    'score': round(sc),
                    'pieces': [p['name'] if p['id'] in by_id else f"{p['name']} (HYPOTHETICAL)" for p in combo if p is not None],
                    'itemIds': [p['id'] for p in combo if p is not None and p['id'] in by_id]
                })

            # -------------------------------------------------------------
            # Transparent Wardrobe Utility Score Formula:
            # 40% New valid outfit combinations
            # 25% Occasion coverage improvement
            # 20% Weather suitability improvement
            # 15% Colour & style versatility
            # -------------------------------------------------------------
            s_combos = min(100.0, unlocked * 5.0)
            s_occasion = min(100.0, len(fixes) * 25.0)
            weath_cov_count = len(cand.get('weather_coverage', []))
            s_weather = min(100.0, weath_cov_count * 33.3)
            is_neutral = cand['colors'][0] in NEUTRAL_COLORS
            s_versatility = 85.0 if is_neutral else 65.0

            wardrobe_utility_score = round(
                (0.40 * s_combos) +
                (0.25 * s_occasion) +
                (0.20 * s_weather) +
                (0.15 * s_versatility),
                1
            )

            severity = 'High' if wardrobe_utility_score >= 65.0 else ('Medium' if wardrobe_utility_score >= 40.0 else 'Low')

            gap_item = {
                'id': cand['id'],
                'title': cand['name'],
                'category': cand['category'],
                'subcategory': cand['subcategory'],
                'hypothetical_label': 'HYPOTHETICAL — NOT OWNED',
                'severity': severity,
                'utility_score': wardrobe_utility_score,
                'utility_score_breakdown': {
                    'outfit_combination_score': round(s_combos, 1),
                    'occasion_coverage_score': round(s_occasion, 1),
                    'weather_suitability_score': round(s_weather, 1),
                    'versatility_score': round(s_versatility, 1),
                    'weights': '40% Outfits, 25% Occasions, 20% Weather, 15% Versatility'
                },
                'explanation': cand['why'],
                'impact': f"+{unlocked} newly valid outfits unlocked from your owned clothes" + (f", opening up {', '.join(fixes)}" if fixes else '') + '.',
                'suggestedColors': cand['colors'],
                'suggestedStyle': cand['style'],
                'suggestedFormality': cand['formality'],
                'unlockedCombos': unlocked,
                'occasionsOpened': fixes,
                'pairsWithItemIds': [i for i, _ in pair_counter.most_common(4)],
                'examples': examples,
                'existingItemIds': [i['id'] for i in items if i.get('category') == cand['category']][:4],
                'hypothetical': True
            }
            gaps.append(gap_item)

            sims.append({
                **virtual,
                'image': None,
                'unlocks': examples,
                'currentCombos': base_good,
                'potentialCombos': base_good + unlocked,
                'unlockedCount': unlocked,
                'utility_score': wardrobe_utility_score,
                'reason': cand['why']
            })

        gaps.sort(key=lambda g: g['utility_score'], reverse=True)
        for rank, g in enumerate(gaps, 1):
            g['rank'] = rank

        # Summary
        completeness = int(round(100 * (0.6 * sum(1 for c in CATEGORIES if cat_counts[c] >= 2) / 6.0 + 0.4 * sum(1 for o in occasions if o['status'] == 'Ready') / len(occasions)))) if items else 0
        label = 'Well equipped' if completeness >= 75 else ('Solid base' if completeness >= 50 else 'High-gap wardrobe')

        parts = [f"You own {len(items)} wardrobe pieces giving {base_good} verified high-compatibility outfits (scored {self.threshold:.0f}+/100)."]
        if gaps:
            top_g = gaps[0]
            parts.append(f"Top recommendation: Adding '{top_g['title']}' has a Wardrobe Utility Score of {top_g['utility_score']}/100, unlocking {top_g['unlockedCombos']} new combinations with your owned items.")

        insights = []
        if neutral_ratio >= 0.7:
            insights.append('Your palette is predominantly neutral, making combinations easy to coordinate.')
        elif neutral_ratio < 0.4:
            insights.append('Your wardrobe leans heavily into saturated or accent colors; adding neutral staples would significantly boost versatility.')

        essentials = []
        for cand in CANDIDATE_ARCHETYPES:
            have_this = not cand['triggers'](items)
            owned_ids = [i['id'] for i in items if i.get('category') == cand['category']]
            essentials.append({
                'id': cand['id'],
                'label': cand['name'],
                'category': cand['category'],
                'importance': 'Core' if cand['formality'] in ('Formal', 'Smart Casual') else 'Recommended',
                'why': cand['why'],
                'have': have_this,
                'ownedItemIds': owned_ids[:3]
            })

        return {
            'summary': ' '.join(parts),
            'completeness': completeness,
            'completenessLabel': label,
            'total_items': len(items),
            'category_counts': cat_counts,
            'formality_distribution': formality_counts,
            'baseline_combos': base_good,
            'baseline_total_combos': len(combos),
            'baseline_high_scoring': base_good,
            'inventory': inventory,
            'palette': palette,
            'neutralRatio': round(neutral_ratio, 2),
            'seasons': season_counts,
            'workhorses': workhorses,
            'underused': underused[:4],
            'occasions': occasions,
            'essentials': essentials,
            'insights': insights,
            'gaps': gaps,
            'simulations': sims,
            'score_threshold': self.threshold,
            'model_source': self.compat_model.model_source,
        }
