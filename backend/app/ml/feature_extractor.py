import re
from typing import Dict, Any, Optional, List, Tuple

import numpy as np


# Keep this order fixed.
# The trained model will depend on this exact feature layout.
CATEGORIES = [
    "tops",
    "bottoms",
    "shoes",
    "outerwear",
    "dresses",
    "jewellery",
    "bags",
    "accessories",
    "hats",
    "scarves",
    "sunglasses",
    "unknown",
]


CATEGORY_INDEX = {
    category: index
    for index, category in enumerate(CATEGORIES)
}


# Common fashion terms.
# These are deliberately generic so they can also be used
# with StyleMeUp wardrobe items at inference time.
STYLE_TERMS = {
    "casual",
    "formal",
    "smart",
    "classic",
    "street",
    "sport",
    "sports",
    "boho",
    "vintage",
    "minimal",
    "chic",
    "elegant",
    "party",
    "work",
    "office",
    "business",
    "summer",
    "winter",
    "spring",
    "fall",
    "autumn",
    "evening",
    "travel",
    "college",
    "denim",
    "leather",
    "cotton",
    "silk",
    "wool",
    "linen",
    "plaid",
    "flannel",
    "striped",
    "stripe",
    "floral",
    "printed",
    "print",
    "solid",
    "checked",
    "check",
    "tartan",
    "lace",
    "knit",
    "knitted",
}


FORMALITY_TERMS = {
    "formal": 3.0,
    "business": 3.0,
    "office": 2.8,
    "evening": 2.5,
    "elegant": 2.5,
    "smart": 2.0,
    "chic": 2.0,
    "classic": 2.0,
    "casual": 1.2,
    "relaxed": 1.0,
    "sport": 1.0,
    "sports": 1.0,
    "street": 1.2,
}


def _safe_text(value: Any) -> str:
    if value is None:
        return ""

    if isinstance(value, list):
        return " ".join(str(x) for x in value)

    if isinstance(value, dict):
        return " ".join(str(v) for v in value.values())

    return str(value)


def _tokens(text: str) -> List[str]:
    text = text.lower()
    return re.findall(r"[a-z0-9]+", text)


def _unique_tokens(text: str) -> set:
    return set(_tokens(text))


def _item_text(item: Optional[Dict[str, Any]]) -> str:
    if not item:
        return ""

    fields = [
        item.get("title"),
        item.get("url_name"),
        item.get("description"),
        item.get("related"),
        item.get("subcategory"),
        item.get("style"),
        item.get("pattern"),
        item.get("color"),
        item.get("colors"),
        item.get("formality"),
        item.get("occasion"),
        item.get("occasions"),
    ]

    return " ".join(
        _safe_text(value)
        for value in fields
        if value is not None
    )


def _category(item: Optional[Dict[str, Any]]) -> str:
    if not item:
        return "unknown"

    category = str(
        item.get("semantic_category")
        or item.get("category")
        or item.get("category_name")
        or ""
    ).strip().lower()

    # Normalize a few common aliases.
    aliases = {
        "shoe": "shoes",
        "footwear": "shoes",
        "tops": "tops",
        "top": "tops",
        "bottom": "bottoms",
        "pants": "bottoms",
        "trousers": "bottoms",
        "skirt": "bottoms",
        "dress": "dresses",
        "dresses": "dresses",
        "jewelry": "jewellery",
        "jewellery": "jewellery",
        "bag": "bags",
        "bags": "bags",
        "hat": "hats",
        "scarf": "scarves",
        "sunglasses": "sunglasses",
        "outerwear": "outerwear",
        "accessory": "accessories",
        "accessories": "accessories",
    }

    return aliases.get(category, category if category in CATEGORY_INDEX else "unknown")


def _formality(item: Optional[Dict[str, Any]]) -> float:
    if not item:
        return 0.0

    explicit = item.get("formality")

    if explicit is not None:
        text = _safe_text(explicit).lower()

        values = []
        for term, value in FORMALITY_TERMS.items():
            if term in text:
                values.append(value)

        if values:
            return float(np.mean(values))

    text = _item_text(item).lower()

    values = []
    for term, value in FORMALITY_TERMS.items():
        if term in text:
            values.append(value)

    if values:
        return float(np.mean(values))

    return 1.5


def _category_one_hot(item: Optional[Dict[str, Any]]) -> List[float]:
    vector = [0.0] * len(CATEGORIES)
    category = _category(item)
    vector[CATEGORY_INDEX[category]] = 1.0
    return vector


def _jaccard(tokens_a: set, tokens_b: set) -> float:
    if not tokens_a or not tokens_b:
        return 0.0

    union = tokens_a | tokens_b

    if not union:
        return 0.0

    return len(tokens_a & tokens_b) / len(union)


def _overlap_ratio(tokens_a: set, tokens_b: set) -> float:
    if not tokens_a or not tokens_b:
        return 0.0

    return len(tokens_a & tokens_b) / max(
        1,
        min(len(tokens_a), len(tokens_b))
    )


def _pair_features(
    item_a: Optional[Dict[str, Any]],
    item_b: Optional[Dict[str, Any]],
) -> List[float]:
    category_a = _category(item_a)
    category_b = _category(item_b)

    tokens_a = _unique_tokens(_item_text(item_a))
    tokens_b = _unique_tokens(_item_text(item_b))

    formality_a = _formality(item_a)
    formality_b = _formality(item_b)

    return [
        # Category relationship.
        float(category_a == category_b),

        # Useful complementary category pairs.
        float(
            {category_a, category_b}
            in [
                {"tops", "bottoms"},
                {"tops", "shoes"},
                {"bottoms", "shoes"},
                {"tops", "outerwear"},
                {"bottoms", "outerwear"},
                {"dresses", "shoes"},
                {"dresses", "outerwear"},
                {"dresses", "bags"},
                {"dresses", "jewellery"},
                {"tops", "bags"},
                {"tops", "jewellery"},
                {"outerwear", "shoes"},
            ]
        ),

        # Same semantic category can sometimes be useful,
        # but generally should not dominate.
        float(category_a == category_b),

        # Text similarity.
        _jaccard(tokens_a, tokens_b),
        _overlap_ratio(tokens_a, tokens_b),

        # Text richness.
        min(len(tokens_a), 100) / 100.0,
        min(len(tokens_b), 100) / 100.0,

        # Formality compatibility.
        abs(formality_a - formality_b),
        min(formality_a, formality_b),
        max(formality_a, formality_b),

        # Shared fashion vocabulary.
        float(
            len(
                (tokens_a & tokens_b)
                & STYLE_TERMS
            )
        ),

        # Shared material/style/pattern vocabulary.
        float(
            len(
                (tokens_a & tokens_b)
                & {
                    "denim",
                    "leather",
                    "cotton",
                    "silk",
                    "wool",
                    "linen",
                    "plaid",
                    "flannel",
                    "striped",
                    "stripe",
                    "floral",
                    "printed",
                    "print",
                    "solid",
                    "checked",
                    "check",
                    "tartan",
                    "lace",
                    "knit",
                    "knitted",
                }
            )
        ),
    ]


def extract_outfit_features(
    top: Optional[Dict[str, Any]],
    bottom: Optional[Dict[str, Any]],
    footwear: Optional[Dict[str, Any]],
    outerwear: Optional[Dict[str, Any]] = None,
    extras: Optional[List[Dict[str, Any]]] = None,
) -> np.ndarray:
    """
    Build transferable outfit compatibility features.

    The function intentionally works with both:

    1. Polyvore metadata
    2. StyleMeUp wardrobe item dictionaries

    Feature layout:

    - 12 category-presence features
    - 12 category-count features
    - 12 pairwise relationship features for
      top/bottom/shoes/outerwear
    - global outfit statistics
    - text/formality statistics

    The final vector is fixed-length.
    """

    items: List[Dict[str, Any]] = []

    for item in [
        top,
        bottom,
        footwear,
        outerwear,
    ]:
        if item is not None:
            items.append(item)

    if extras:
        items.extend(
            item for item in extras
            if item is not None
        )

    # ------------------------------------------------------------------
    # 1. Category presence
    # ------------------------------------------------------------------

    category_counts = {
        category: 0
        for category in CATEGORIES
    }

    for item in items:
        category_counts[_category(item)] += 1

    features: List[float] = []

    for category in CATEGORIES:
        features.append(
            float(category_counts[category] > 0)
        )

    # ------------------------------------------------------------------
    # 2. Category counts
    # ------------------------------------------------------------------

    for category in CATEGORIES:
        features.append(
            min(category_counts[category], 4) / 4.0
        )

    # ------------------------------------------------------------------
    # 3. Core pair relationships
    # ------------------------------------------------------------------

    core_items = [
        top,
        bottom,
        footwear,
        outerwear,
    ]

    for i in range(len(core_items)):
        for j in range(i + 1, len(core_items)):
            a = core_items[i]
            b = core_items[j]

            if a is None or b is None:
                # Keep vector length fixed.
                features.extend([0.0] * 12)
            else:
                features.extend(_pair_features(a, b))

    # ------------------------------------------------------------------
    # 4. Global text/formality statistics
    # ------------------------------------------------------------------

    all_tokens = set()

    formality_values = []

    for item in items:
        item_tokens = _unique_tokens(_item_text(item))
        all_tokens.update(item_tokens)

        formality_values.append(
            _formality(item)
        )

    if formality_values:
        formality_mean = float(np.mean(formality_values))
        formality_std = float(np.std(formality_values))
        formality_min = float(np.min(formality_values))
        formality_max = float(np.max(formality_values))
    else:
        formality_mean = 0.0
        formality_std = 0.0
        formality_min = 0.0
        formality_max = 0.0

    shared_style_terms = sum(
        1
        for term in STYLE_TERMS
        if term in all_tokens
    )

    features.extend([
        min(len(items), 12) / 12.0,
        min(len(all_tokens), 150) / 150.0,
        min(shared_style_terms, 20) / 20.0,
        formality_mean / 3.5,
        formality_std / 3.5,
        formality_min / 3.5,
        formality_max / 3.5,
        float(
            formality_max - formality_min <= 0.75
        ),
        float(
            category_counts["dresses"] > 0
        ),
        float(
            category_counts["tops"] > 0
            and category_counts["bottoms"] > 0
        ),
        float(
            category_counts["shoes"] > 0
        ),
        float(
            category_counts["outerwear"] > 0
        ),
    ])

    return np.asarray(
        features,
        dtype=np.float32
    )
def get_item_color(item):
    """Return the primary color of an item."""
    if not item:
        return "Unknown"

    colors = item.get("colors", [])

    if isinstance(colors, list) and colors:
        return str(colors[0])

    if isinstance(colors, str) and colors.strip():
        return colors.strip()

    return "Unknown"


def get_item_formality(item):
    """Return the formality level of an item."""
    if not item:
        return "Casual"

    return str(item.get("formality", "Casual"))