import os, sys, tempfile, unittest
from PIL import Image
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.cv.garment_classifier import GarmentClassifier, extract_visual_features

class TestClothingClassifier(unittest.TestCase):
    def _img(self, color, size=(128,180)):
        f=tempfile.NamedTemporaryFile(suffix='.jpg',delete=False); f.close(); Image.new('RGB',size,color).save(f.name); self.addCleanup(lambda: os.path.exists(f.name) and os.remove(f.name)); return f.name
    def test_feature_vector_length(self): self.assertEqual(len(extract_visual_features(self._img((255,255,255)))),24)
    def test_outputs_are_input_sensitive(self):
        c=GarmentClassifier(); a=c.classify_image(self._img((255,255,255))); b=c.classify_image(self._img((20,20,20),(80,160)))
        self.assertTrue(a['subcategory'] != b['subcategory'] or a.get('confidence') != b.get('confidence') or a.get('prediction_source') != b.get('prediction_source'))
    def test_confidence_is_never_fabricated(self):
        c=GarmentClassifier(); r=c.classify_image(self._img((100,120,140))); self.assertTrue(r['confidence'] is None or 0 <= r['confidence'] <= 1)
    def test_attribute_sources_are_explicit(self):
        r=GarmentClassifier().classify_image(self._img((200,200,200))); self.assertEqual(r['attribute_sources']['category'],'predicted'); self.assertEqual(r['attribute_sources']['style'],'derived')
    def test_schema_category_mapping(self):
        r=GarmentClassifier().classify_image(self._img((255,255,255))); self.assertIn(r['category'],{'Tops','Bottoms','Dresses','Outerwear','Footwear'})

if __name__=='__main__': unittest.main()
