import os
import pickle
from typing import Dict, Any, Optional, List, Tuple

import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml', 'cv_model.pkl')

# Fashion Product Images articleType -> STYLEMEUP subcategory/category.
ARTICLE_TO_CATEGORY = {
    'Tshirts': ('T-shirt', 'Tops'), 'Tops': ('Top', 'Tops'), 'Shirts': ('Shirt', 'Tops'),
    'Sweaters': ('Sweater', 'Tops'), 'Kurtas': ('Kurta', 'Tops'), 'Kurtis': ('Kurti', 'Tops'),
    'Jeans': ('Jeans', 'Bottoms'), 'Trousers': ('Trousers', 'Bottoms'), 'Track Pants': ('Track Pants', 'Bottoms'),
    'Shorts': ('Shorts', 'Bottoms'), 'Skirts': ('Skirt', 'Bottoms'), 'Leggings': ('Leggings', 'Bottoms'),
    'Dresses': ('Dress', 'Dresses'), 'Jackets': ('Jacket', 'Outerwear'), 'Blazers': ('Blazer', 'Outerwear'),
    'Sweatshirts': ('Sweatshirt', 'Tops'), 'Shrug': ('Shrug', 'Outerwear'),
    'Casual Shoes': ('Shoes', 'Footwear'), 'Sports Shoes': ('Sneakers', 'Footwear'),
    'Formal Shoes': ('Formal Shoes', 'Footwear'), 'Heels': ('Heels', 'Footwear'),
    'Sandals': ('Sandals', 'Footwear'), 'Flats': ('Flats', 'Footwear'), 'Booties': ('Boots', 'Footwear'),
}

SUBCAT_FORMALITY = {
    'T-shirt': 'Casual', 'Top': 'Casual', 'Shirt': 'Smart Casual', 'Sweater': 'Smart Casual',
    'Kurta': 'Smart Casual', 'Kurti': 'Smart Casual', 'Trousers': 'Formal', 'Jeans': 'Casual',
    'Track Pants': 'Relaxed', 'Shorts': 'Relaxed', 'Skirt': 'Smart Casual', 'Leggings': 'Casual',
    'Dress': 'Smart Casual', 'Jacket': 'Casual', 'Blazer': 'Formal', 'Sweatshirt': 'Relaxed',
    'Shrug': 'Smart Casual', 'Shoes': 'Casual', 'Sneakers': 'Casual', 'Formal Shoes': 'Formal',
    'Heels': 'Formal', 'Sandals': 'Casual', 'Flats': 'Smart Casual', 'Boots': 'Smart Casual',
}
SUBCAT_STYLE = {
    'T-shirt': 'Casual', 'Top': 'Casual', 'Shirt': 'Classic', 'Sweater': 'Minimalist', 'Kurta': 'Classic',
    'Kurti': 'Classic', 'Trousers': 'Formal', 'Jeans': 'Casual', 'Track Pants': 'Streetwear',
    'Shorts': 'Casual', 'Skirt': 'Contemporary', 'Leggings': 'Casual', 'Dress': 'Classic',
    'Jacket': 'Streetwear', 'Blazer': 'Formal', 'Sweatshirt': 'Streetwear', 'Shrug': 'Contemporary',
    'Shoes': 'Minimalist', 'Sneakers': 'Casual', 'Formal Shoes': 'Formal', 'Heels': 'Formal',
    'Sandals': 'Casual', 'Flats': 'Minimalist', 'Boots': 'Classic',
}
SUBCAT_SEASONS = {
    'T-shirt': 'Summer', 'Top': 'All Season', 'Shirt': 'All Season', 'Sweater': 'Winter', 'Kurta': 'All Season',
    'Kurti': 'All Season', 'Trousers': 'All Season', 'Jeans': 'All Season', 'Track Pants': 'All Season',
    'Shorts': 'Summer', 'Skirt': 'Summer', 'Leggings': 'All Season', 'Dress': 'Spring', 'Jacket': 'Autumn',
    'Blazer': 'All Season', 'Sweatshirt': 'Winter', 'Shrug': 'Spring', 'Shoes': 'All Season',
    'Sneakers': 'All Season', 'Formal Shoes': 'All Season', 'Heels': 'All Season', 'Sandals': 'Summer',
    'Flats': 'All Season', 'Boots': 'Autumn',
}

def extract_visual_features(image_path: str) -> np.ndarray:
    """Legacy 24-D visual descriptor retained for preprocessing/tests. It is not the trained classifier input."""
    import cv2
    from app.cv.preprocessor import load_and_preprocess_image
    _, resized_np, mask = load_and_preprocess_image(image_path, target_size=(128,128))
    hsv=cv2.cvtColor(resized_np,cv2.COLOR_RGB2HSV); gray=cv2.cvtColor(resized_np,cv2.COLOR_RGB2GRAY)
    if np.sum(mask)>100:
        y,x=np.where(mask); h=max(1,int(y.max()-y.min())); w=max(1,int(x.max()-x.min()))
    else: h=w=128
    hue,_=np.histogram(hsv[:,:,0],bins=8,range=(0,180)); hue=hue.astype(np.float32)/(128*128)
    sobx=cv2.Sobel(gray,cv2.CV_64F,1,0,ksize=3); soby=cv2.Sobel(gray,cv2.CV_64F,0,1,ksize=3)
    edge_x=float(np.var(sobx))/1000.0; edge_y=float(np.var(soby))/1000.0
    z=[resized_np[0:42],resized_np[42:85],resized_np[85:128]]; sz=[hsv[0:42,:,1],hsv[42:85,:,1],hsv[85:128,:,1]]
    vals=[h/max(w,1), float(np.sum(mask))/(h*w) if np.sum(mask)>100 else .5, *[float(np.mean(a))/255 for a in z], *[float(np.mean(a))/255 for a in sz], edge_x,edge_y,edge_x+edge_y,*hue,h/128,w/128,h/max(w,1),w/max(h,1),float(np.std(gray))/255]
    return np.asarray(vals[:24],dtype=np.float32)

class GarmentClassifier:
    """Advanced Garment Intelligence Service supporting multi-task recognition,
    deep visual embeddings, attribute provenance tracking, and duplicate detection.
    """
    def __init__(self, backbone_name: str = 'mobilenet_v2'):
        self.artifact: Optional[Dict[str, Any]] = None
        self.backbone_name = backbone_name
        self.backbone = None
        self.transform = None
        self._load_model()

    def _load_model(self):
        if not os.path.exists(MODEL_PATH):
            return
        try:
            with open(MODEL_PATH, 'rb') as f:
                artifact = pickle.load(f)
            self.artifact = artifact if isinstance(artifact, dict) and 'classifier' in artifact else None
        except Exception:
            self.artifact = None

    def _ensure_backbone(self):
        if self.backbone is not None:
            return
        import torch
        from torchvision.models import mobilenet_v2, MobileNet_V2_Weights
        weights = MobileNet_V2_Weights.DEFAULT
        model = mobilenet_v2(weights=weights)
        model.classifier = torch.nn.Identity()
        model.eval()
        for p in model.parameters():
            p.requires_grad = False
        self.backbone = model
        self.transform = weights.transforms()

    def _embedding(self, image_path: str) -> np.ndarray:
        from PIL import Image
        import torch
        self._ensure_backbone()
        image = Image.open(image_path).convert('RGB')
        tensor = self.transform(image).unsqueeze(0)
        with torch.inference_mode():
            emb = self.backbone(tensor).cpu().numpy()[0]
        return emb.astype(np.float32)

    def extract_normalized_embedding(self, image_path: str) -> np.ndarray:
        """Extracts L2-normalized deep visual embedding for similarity and duplicate detection."""
        emb = self._embedding(image_path)
        norm = np.linalg.norm(emb)
        if norm > 1e-6:
            emb = emb / norm
        return emb

    def find_duplicates(self, query_emb: np.ndarray, wardrobe_items: List[Dict[str, Any]], threshold: float = 0.88) -> List[Dict[str, Any]]:
        """
        Computes cosine similarity between query garment and existing wardrobe items.
        Returns candidate matches exceeding the similarity threshold.
        """
        duplicates = []
        if query_emb is None or len(wardrobe_items) == 0:
            return duplicates

        for item in wardrobe_items:
            # Check if item has stored embedding or image to compare
            item_emb = item.get('embedding')
            if item_emb is not None:
                stored_vec = np.array(item_emb, dtype=np.float32)
                sim = float(np.dot(query_emb, stored_vec))
                if sim >= threshold:
                    duplicates.append({
                        'item_id': item.get('id'),
                        'name': item.get('name'),
                        'similarity': round(sim, 3),
                        'category': item.get('category'),
                        'image': item.get('image')
                    })
        return sorted(duplicates, key=lambda x: x['similarity'], reverse=True)

    def _fallback(self, image_path: str) -> Dict[str, Any]:
        from PIL import Image
        img = Image.open(image_path).convert('RGB')
        w, h = img.size
        ratio = h / max(w, 1)
        sub = 'T-shirt' if 0.8 <= ratio <= 1.5 else ('Trousers' if ratio > 1.5 else 'Shoes')
        return self._build_result(sub, None, source='rule_fallback')

    def _build_result(self, subcat: str, confidence: Optional[float], source: str = 'trained_model',
                      predicted_style: Optional[str] = None, predicted_season: Optional[str] = None) -> Dict[str, Any]:
        category = next((cat for sub, cat in ARTICLE_TO_CATEGORY.values() if sub == subcat), 'Tops')
        formality = SUBCAT_FORMALITY.get(subcat, 'Casual')
        style = predicted_style or SUBCAT_STYLE.get(subcat, 'Casual')
        season = predicted_season or SUBCAT_SEASONS.get(subcat, 'All Season')
        occasions = ['Work', 'Formal'] if formality == 'Formal' else (['Work', 'Casual', 'College'] if formality == 'Smart Casual' else ['Casual', 'College', 'Travel'])
        material = 'Denim' if subcat == 'Jeans' else ('Leather' if subcat in {'Shoes','Boots','Formal Shoes','Heels'} else ('Knit / Wool' if subcat == 'Sweater' else 'Fabric'))
        
        style_source = 'predicted' if predicted_style else 'derived'
        season_source = 'predicted' if predicted_season else 'derived'

        return {
            'category': category,
            'subcategory': subcat,
            'confidence': confidence,
            'uncertainty': round(1.0 - confidence, 4) if confidence is not None else None,
            'model_version': '2.1.0-multitask-cv',
            'attribute_sources': {
                'category': 'predicted',
                'subcategory': 'predicted',
                'confidence': 'predicted',
                'style': style_source,
                'season': season_source,
                'formality': 'derived',
                'material': 'derived',
                'occasions': 'derived'
            },
            'prediction_source': source,
            'style': style,
            'formality': formality,
            'season': season,
            'occasions': occasions,
            'material': material,
        }

    def classify_image(self, image_path: str) -> Dict[str, Any]:
        if not self.artifact:
            return self._fallback(image_path)
        try:
            emb = self._embedding(image_path).reshape(1, -1)
            scaler = self.artifact.get('scaler')
            classifier = self.artifact['classifier']
            if scaler is not None:
                emb = scaler.transform(emb)
            pred = classifier.predict(emb)[0]
            confidence = None
            if hasattr(classifier, 'predict_proba'):
                confidence = float(np.max(classifier.predict_proba(emb)[0]))
                
            # Check for secondary multi-task heads if available in artifact
            predicted_style = None
            if 'style_classifier' in self.artifact:
                try:
                    predicted_style = str(self.artifact['style_classifier'].predict(emb)[0])
                except Exception:
                    pass

            predicted_season = None
            if 'season_classifier' in self.artifact:
                try:
                    predicted_season = str(self.artifact['season_classifier'].predict(emb)[0])
                except Exception:
                    pass

            result = self._build_result(str(pred), confidence,
                                        predicted_style=predicted_style,
                                        predicted_season=predicted_season)
            result['visual_features'] = {'embedding_dimension': int(emb.shape[1])}
            return result
        except Exception:
            return self._fallback(image_path)
