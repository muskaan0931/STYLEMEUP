import os
import json
import re
import numpy as np
from typing import Dict, List, Any, Optional, Tuple

from app.ml.feature_extractor import extract_outfit_features


class PolyvoreOutfitsLoader:
    """
    Loader for the real Polyvore compatibility dataset.

    Compatibility training uses the NONDISJOINT split because:
      - NONDISJOINT has complete item-reference mapping
      - polyvore_item_metadata.json has 100% coverage for NONDISJOINT train items
      - compatibility files contain balanced positive/negative examples

    Expected structure:

        data/polyvore_outfits/
        ├── polyvore_item_metadata.json
        ├── nondisjoint/
        │   ├── train.json
        │   ├── valid.json
        │   ├── test.json
        │   ├── compatibility_train.txt
        │   ├── compatibility_valid.txt
        │   └── compatibility_test.txt
        └── disjoint/
            ├── train.json
            ├── valid.json
            ├── test.json
            ├── compatibility_train.txt
            ├── compatibility_valid.txt
            └── compatibility_test.txt
    """

    COLOR_KEYWORDS = [
        "black",
        "white",
        "ivory",
        "cream",
        "beige",
        "camel",
        "tan",
        "brown",
        "gray",
        "grey",
        "charcoal",
        "navy",
        "blue",
        "denim",
        "red",
        "burgundy",
        "maroon",
        "pink",
        "rose",
        "purple",
        "violet",
        "green",
        "sage",
        "olive",
        "yellow",
        "mustard",
        "orange",
    ]

    FORMAL_KEYWORDS = {
        "formal": "Formal",
        "blazer": "Formal",
        "suit": "Formal",
        "tuxedo": "Formal",
        "dress shirt": "Formal",
        "business": "Formal",
        "heels": "Formal",
        "evening": "Formal",
        "gown": "Formal",
        "cocktail": "Smart Casual",
        "smart": "Smart Casual",
        "loafer": "Smart Casual",
        "oxford": "Smart Casual",
        "casual": "Casual",
        "t-shirt": "Casual",
        "tee": "Casual",
        "sneaker": "Casual",
        "jeans": "Casual",
        "shorts": "Casual",
        "hoodie": "Casual",
        "jogger": "Casual",
    }

    PATTERN_KEYWORDS = [
        "striped",
        "stripe",
        "plaid",
        "checkered",
        "checked",
        "floral",
        "printed",
        "print",
        "polka",
        "paisley",
        "geometric",
        "animal print",
        "leopard",
        "camo",
        "camouflage",
        "textured",
        "lace",
        "embroidered",
    ]

    def __init__(self, dataset_dir: Optional[str] = None):
        self.dataset_dir = dataset_dir or os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "data",
            "polyvore_outfits",
        )

        self.disjoint_dir = os.path.join(
            self.dataset_dir,
            "disjoint",
        )

        self.nondisjoint_dir = os.path.join(
            self.dataset_dir,
            "nondisjoint",
        )

        self.metadata_path = os.path.join(
            self.dataset_dir,
            "polyvore_item_metadata.json",
        )

        self._metadata = None

        # Cache is separated by dataset so a DISJOINT lookup
        # can never accidentally reuse a NONDISJOINT mapping.
        self._index_cache = {}

        # Compatibility training uses the official DISJOINT split by default.
        self._current_dataset = "disjoint"
        self._current_split = "train"

    # ------------------------------------------------------------------
    # Dataset paths
    # ------------------------------------------------------------------

    def _get_dataset_dir(self) -> str:
        if self._current_dataset == "nondisjoint":
            return self.nondisjoint_dir

        return self.disjoint_dir

    # ------------------------------------------------------------------
    # Index mapping
    # ------------------------------------------------------------------

    def _get_index(self, split: str) -> Dict[str, str]:
        """
        Map '{set_id}_{index}' references to real Polyvore item IDs.

        Example:
            210750761_1 -> 154249722
        """

        name = "valid" if split.startswith("val") else split

        cache_key = (
            self._current_dataset,
            name,
        )

        if cache_key not in self._index_cache:
            base_dir = self._get_dataset_dir()

            path = os.path.join(
                base_dir,
                f"{name}.json",
            )

            if not os.path.exists(path):
                raise FileNotFoundError(
                    f"Polyvore split file not found: {path}"
                )

            with open(
                path,
                "r",
                encoding="utf-8",
            ) as f:
                outfits = json.load(f)

            self._index_cache[cache_key] = {
                f"{outfit['set_id']}_{item['index']}": item["item_id"]
                for outfit in outfits
                for item in outfit.get("items", [])
            }

        return self._index_cache[cache_key]

    # ------------------------------------------------------------------
    # Metadata
    # ------------------------------------------------------------------

    def _load_metadata(self) -> Dict[str, Any]:
        if self._metadata is not None:
            return self._metadata

        if not os.path.exists(self.metadata_path):
            raise FileNotFoundError(
                f"Polyvore metadata not found: {self.metadata_path}"
            )

        with open(
            self.metadata_path,
            "r",
            encoding="utf-8",
        ) as f:
            self._metadata = json.load(f)

        return self._metadata

    # ------------------------------------------------------------------
    # Dataset availability
    # ------------------------------------------------------------------

    def is_dataset_available(self) -> bool:
        base = self._get_dataset_dir()
        required_files = [
            os.path.join(base, "train.json"),
            os.path.join(base, "valid.json"),
            os.path.join(base, "test.json"),
            os.path.join(base, "compatibility_train.txt"),
            os.path.join(base, "compatibility_valid.txt"),
            os.path.join(base, "compatibility_test.txt"),
            self.metadata_path,
        ]

        return all(
            os.path.exists(path)
            for path in required_files
        )

    # ------------------------------------------------------------------
    # Compatibility data
    # ------------------------------------------------------------------

    def load_compatibility_data(
        self,
        split: str = "train",
        max_samples: Optional[int] = None,
    ) -> List[Tuple[int, List[str]]]:
        """
        Load Polyvore compatibility examples.

        Labels:
            1 = compatible
            0 = incompatible

        The NONDISJOINT compatibility files contain:
            positives followed by negatives

        When max_samples is supplied, both classes are sampled
        equally to preserve class balance.
        """

        split_map = {
            "train": "compatibility_train.txt",
            "valid": "compatibility_valid.txt",
            "validation": "compatibility_valid.txt",
            "test": "compatibility_test.txt",
        }

        if split not in split_map:
            raise ValueError(
                f"Unsupported split '{split}'. "
                f"Use one of: {list(split_map.keys())}"
            )

        file_path = os.path.join(
            self._get_dataset_dir(),
            split_map[split],
        )

        if not os.path.exists(file_path):
            raise FileNotFoundError(
                f"Compatibility file not found: {file_path}"
            )

        samples = []

        with open(
            file_path,
            "r",
            encoding="utf-8",
        ) as f:
            for line in f:
                line = line.strip()

                if not line:
                    continue

                parts = line.split()

                if len(parts) < 2:
                    continue

                try:
                    label = int(parts[0])
                except ValueError:
                    continue

                if label not in (0, 1):
                    continue

                item_references = parts[1:]

                if not item_references:
                    continue

                samples.append(
                    (
                        label,
                        item_references,
                    )
                )

        # Balanced sampling.
        if max_samples and len(samples) > max_samples:
            positives = [
                sample
                for sample in samples
                if sample[0] == 1
            ]

            negatives = [
                sample
                for sample in samples
                if sample[0] == 0
            ]

            per_class = max_samples // 2

            samples = (
                positives[:per_class]
                + negatives[:per_class]
            )

        return samples

    # ------------------------------------------------------------------
    # Metadata-derived attributes
    # ------------------------------------------------------------------

    def _extract_text(
        self,
        item: Dict[str, Any],
    ) -> str:
        parts = [
            str(item.get("url_name", "")),
            str(item.get("title", "")),
            str(item.get("description", "")),
            str(item.get("related", "")),
        ]

        return " ".join(parts).lower()

    def _extract_color(
        self,
        text: str,
    ) -> str:
        for color in self.COLOR_KEYWORDS:
            if re.search(
                r"\b" + re.escape(color) + r"\b",
                text,
            ):
                return color.title()

        return "Unknown"

    def _extract_pattern(
        self,
        text: str,
    ) -> str:
        for pattern in self.PATTERN_KEYWORDS:
            if pattern in text:
                return pattern.title()

        return "Solid"

    def _extract_formality(
        self,
        text: str,
    ) -> str:
        for keyword, formality in self.FORMAL_KEYWORDS.items():
            if keyword in text:
                return formality

        return "Casual"

    # ------------------------------------------------------------------
    # Reference -> item
    # ------------------------------------------------------------------

    def _get_item_from_reference(
        self,
        item_reference: str,
    ) -> Optional[Dict[str, Any]]:
        """
        Convert a compatibility reference such as:

            210750761_1

        into the actual Polyvore item metadata.
        """

        index = self._get_index(
            self._current_split,
        )

        item_id = index.get(
            item_reference,
        )

        if item_id is None:
            return None

        metadata = self._load_metadata()

        item = metadata.get(
            item_id,
        )

        if item is None:
            return None

        item_copy = dict(item)

        text = self._extract_text(
            item_copy,
        )

        # Preserve identifiers.
        item_copy["item_id"] = item_id
        item_copy["item_reference"] = item_reference

        # Normalize useful fields for the feature extractor.
        item_copy["colors"] = [
            self._extract_color(text)
        ]

        item_copy["pattern"] = (
            self._extract_pattern(text)
        )

        item_copy["formality"] = (
            self._extract_formality(text)
        )

        item_copy["semantic_category"] = str(
            item_copy.get(
                "semantic_category",
                "",
            )
        ).lower()

        return item_copy

    # ------------------------------------------------------------------
    # Select outfit items
    # ------------------------------------------------------------------

    def _select_outfit_items(
        self,
        item_references: List[str],
    ) -> Tuple[
        Optional[Dict[str, Any]],
        Optional[Dict[str, Any]],
        Optional[Dict[str, Any]],
        Optional[Dict[str, Any]],
        List[Dict[str, Any]],
    ]:
        """
        Select the four core garment slots and preserve every
        additional category as extras.

        This prevents outfits containing dresses, bags, jewellery,
        accessories, etc. from being discarded.
        """

        top = None
        bottom = None
        shoe = None
        outer = None

        extras = []

        for reference in item_references:
            item = self._get_item_from_reference(
                reference,
            )

            if item is None:
                continue

            category = str(
                item.get(
                    "semantic_category",
                    "",
                )
            ).lower()

            if category == "tops" and top is None:
                top = item

            elif category == "bottoms" and bottom is None:
                bottom = item

            elif category == "shoes" and shoe is None:
                shoe = item

            elif category == "outerwear" and outer is None:
                outer = item

            else:
                extras.append(item)

        return (
            top,
            bottom,
            shoe,
            outer,
            extras,
        )

    # ------------------------------------------------------------------
    # Feature generation
    # ------------------------------------------------------------------

    def generate_compatibility_pairs(
        self,
        split: str = "train",
        max_samples: Optional[int] = None,
        dataset: str = "disjoint",
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Generate X/y compatibility features from official DISJOINT (or NONDISJOINT).
        """

        self._current_dataset = dataset
        self._current_split = split

        samples = self.load_compatibility_data(
            split=split,
            max_samples=max_samples,
        )

        X = []
        y = []

        skipped = 0

        for label, item_references in samples:
            (
                top,
                bottom,
                shoe,
                outer,
                extras,
            ) = self._select_outfit_items(
                item_references,
            )

            # A valid Polyvore outfit can be a dress-based outfit,
            # accessory-heavy outfit, etc. We therefore only skip
            # samples where absolutely no usable metadata exists.
            if (
                top is None
                and bottom is None
                and shoe is None
                and outer is None
                and not extras
            ):
                skipped += 1
                continue

            try:
                features = extract_outfit_features(
                    top=top,
                    bottom=bottom,
                    footwear=shoe,
                    outerwear=outer,
                    extras=extras,
                )

                X.append(features)
                y.append(label)

            except Exception:
                skipped += 1

        if not X:
            raise RuntimeError(
                f"No usable compatibility samples found "
                f"for split '{split}'. "
                f"Loaded {len(samples)} samples "
                f"and skipped {skipped}."
            )

        X = np.asarray(
            X,
            dtype=np.float32,
        )

        y = np.asarray(
            y,
            dtype=np.int32,
        )

        print(
            f"[Polyvore {dataset.upper()}] "
            f"{split}: loaded={len(samples)}, "
            f"usable={len(y)}, "
            f"skipped={skipped}, "
            f"features={X.shape[1]}"
        )

        print(
            f"[Polyvore {dataset.upper()}] "
            f"{split}: positives={int(np.sum(y == 1))}, "
            f"negatives={int(np.sum(y == 0))}"
        )

        return X, y

    # ------------------------------------------------------------------
    # Statistics
    # ------------------------------------------------------------------

    def get_split_statistics(
        self,
        split: str = "train",
    ) -> Dict[str, Any]:
        self._current_dataset = "nondisjoint"

        samples = self.load_compatibility_data(
            split=split,
        )

        positive = sum(
            1
            for label, _ in samples
            if label == 1
        )

        negative = sum(
            1
            for label, _ in samples
            if label == 0
        )

        return {
            "dataset": "nondisjoint",
            "split": split,
            "total_samples": len(samples),
            "positive_samples": positive,
            "negative_samples": negative,
        }

    # ------------------------------------------------------------------
    # Documentation
    # ------------------------------------------------------------------

    def get_dataset_documentation(
        self,
    ) -> Dict[str, Any]:
        return {
            "dataset_name": (
                "Polyvore Outfits Compatibility"
            ),
            "dataset_variant": "NONDISJOINT",
            "local_dir": self.dataset_dir,
            "is_available": (
                self.is_dataset_available()
            ),
            "training_file": os.path.join(
                self.nondisjoint_dir,
                "compatibility_train.txt",
            ),
            "validation_file": os.path.join(
                self.nondisjoint_dir,
                "compatibility_valid.txt",
            ),
            "test_file": os.path.join(
                self.nondisjoint_dir,
                "compatibility_test.txt",
            ),
            "train_split_json": os.path.join(
                self.nondisjoint_dir,
                "train.json",
            ),
            "validation_split_json": os.path.join(
                self.nondisjoint_dir,
                "valid.json",
            ),
            "test_split_json": os.path.join(
                self.nondisjoint_dir,
                "test.json",
            ),
            "metadata_file": self.metadata_path,
            "label_format": {
                "1": "compatible",
                "0": "incompatible",
            },
        }