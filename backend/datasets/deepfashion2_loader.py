import os
import json
from typing import Dict, List, Any, Optional, Tuple

DEEPFASHION2_CATEGORY_MAP = {
    1: {'name': 'short sleeve top', 'category': 'Tops', 'subcategory': 'T-shirt'},
    2: {'name': 'long sleeve top', 'category': 'Tops', 'subcategory': 'Shirt'},
    3: {'name': 'short sleeve outwear', 'category': 'Outerwear', 'subcategory': 'Jacket'},
    4: {'name': 'long sleeve outwear', 'category': 'Outerwear', 'subcategory': 'Coat'},
    5: {'name': 'vest', 'category': 'Tops', 'subcategory': 'Top'},
    6: {'name': 'sling', 'category': 'Tops', 'subcategory': 'Top'},
    7: {'name': 'shorts', 'category': 'Bottoms', 'subcategory': 'Shorts'},
    8: {'name': 'trousers', 'category': 'Bottoms', 'subcategory': 'Trousers'},
    9: {'name': 'skirt', 'category': 'Bottoms', 'subcategory': 'Skirt'},
    10: {'name': 'short sleeve dress', 'category': 'Dresses', 'subcategory': 'Dress'},
    11: {'name': 'long sleeve dress', 'category': 'Dresses', 'subcategory': 'Dress'},
    12: {'name': 'vest dress', 'category': 'Dresses', 'subcategory': 'Dress'},
    13: {'name': 'sling dress', 'category': 'Dresses', 'subcategory': 'Dress'},
}

class DeepFashion2Loader:
    """
    Data loading and schema adaptation interface for DeepFashion2 dataset.
    
    Expected Dataset Layout:
      <dataset_dir>/
        train/
          image/
            000001.jpg, ...
          annos/
            000001.json, ...
        validation/
          image/
            000001.jpg, ...
          annos/
            000001.json, ...
    """
    def __init__(self, dataset_dir: Optional[str] = None):
        self.dataset_dir = dataset_dir or os.path.join(
            os.path.dirname(os.path.dirname(__file__)), 'data', 'deepfashion2'
        )

    def is_dataset_available(self) -> bool:
        train_img_dir = os.path.join(self.dataset_dir, 'train', 'image')
        train_anno_dir = os.path.join(self.dataset_dir, 'train', 'annos')
        return os.path.exists(train_img_dir) and os.path.exists(train_anno_dir)

    def load_annotations(self, split: str = 'train', max_items: Optional[int] = None) -> List[Dict[str, Any]]:
        anno_dir = os.path.join(self.dataset_dir, split, 'annos')
        img_dir = os.path.join(self.dataset_dir, split, 'image')
        
        if not os.path.exists(anno_dir):
            return []

        parsed_items = []
        files = [f for f in os.listdir(anno_dir) if f.endswith('.json')]
        if max_items:
            files = files[:max_items]

        for fname in files:
            fpath = os.path.join(anno_dir, fname)
            try:
                with open(fpath, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                img_name = fname.replace('.json', '.jpg')
                img_path = os.path.join(img_dir, img_name)

                # DeepFashion2 JSON can have multiple item keys: "item1", "item2", ...
                for key, val in data.items():
                    if key.startswith('item') and isinstance(val, dict):
                        cat_id = val.get('category_id')
                        mapping = DEEPFASHION2_CATEGORY_MAP.get(cat_id, {'name': 'unknown', 'category': 'Tops', 'subcategory': 'Top'})
                        
                        bbox = val.get('bounding_box', [])  # [x1, y1, x2, y2]
                        style = val.get('style', 0)

                        parsed_items.append({
                            'image_path': img_path,
                            'category_id': cat_id,
                            'raw_name': mapping['name'],
                            'category': mapping['category'],
                            'subcategory': mapping['subcategory'],
                            'bounding_box': bbox,
                            'style_id': style
                        })
            except Exception:
                continue

        return parsed_items

    def get_dataset_documentation(self) -> Dict[str, Any]:
        return {
            'dataset_name': 'DeepFashion2',
            'categories_supported': list(DEEPFASHION2_CATEGORY_MAP.values()),
            'local_dir': self.dataset_dir,
            'is_available': self.is_dataset_available(),
            'setup_instructions': (
                "To use the full DeepFashion2 dataset, download the official dataset zip files "
                "from https://github.com/switchablenorms/DeepFashion2 and extract them into "
                f"'{self.dataset_dir}/train' and '{self.dataset_dir}/validation'. "
                "The pipeline uses the transfer-learned feature head as standard."
            )
        }
