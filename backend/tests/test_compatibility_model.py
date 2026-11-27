import os,sys,unittest
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from app.ml.feature_extractor import extract_outfit_features
from app.ml.compatibility_model import OutfitCompatibilityModel, RF_MODEL_PATH

class TestCompatibilityModel(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.model=OutfitCompatibilityModel()
 def sample(self):
  return {'category':'Tops','colors':['White'],'pattern':'Solid','formality':'Casual'}, {'category':'Bottoms','colors':['Denim'],'pattern':'Solid','formality':'Casual'}, {'category':'Footwear','colors':['White'],'pattern':'Solid','formality':'Casual'}
 def test_feature_vector_structure(self):
  v=extract_outfit_features(*self.sample()); import numpy as np
  self.assertEqual(v.ndim,1); self.assertTrue(np.all(np.isfinite(v)))
  n=getattr(self.model.rf_model,'n_features_in_',None)
  if n is not None: self.assertEqual(len(v),n)
 def test_different_outfits_give_different_features(self):
  import numpy as np
  a=extract_outfit_features(*self.sample())
  t={'category':'Tops','colors':['Red'],'pattern':'Striped','formality':'Formal'};b={'category':'Bottoms','colors':['Green'],'pattern':'Floral','formality':'Formal'};f={'category':'Footwear','colors':['Black'],'pattern':'Solid','formality':'Formal'}
  self.assertFalse(np.array_equal(a,extract_outfit_features(t,b,f)))
 def test_random_forest_scoring(self):
  r=self.model.predict_compatibility(*self.sample(),model_type='rf'); self.assertIn('score',r); self.assertGreaterEqual(r['score'],0); self.assertLessEqual(r['score'],100); self.assertIn('RandomForest',r['model_used'])
 def test_logistic_regression_scoring(self):
  r=self.model.predict_compatibility(*self.sample(),model_type='lr'); self.assertGreaterEqual(r['score'],0); self.assertLessEqual(r['score'],100)
 def test_factors_are_model_context_not_fake_subscores(self):
  r=self.model.predict_compatibility(*self.sample()); self.assertEqual(len(r['factors']),4); self.assertEqual(len({f['score'] for f in r['factors']}),1); self.assertIn(self.model.model_source,r['model_used'])
 def test_artifact_exists_or_explicit_fallback(self): self.assertTrue(os.path.exists(RF_MODEL_PATH) or self.model.model_source in {'synthetic_fallback','unavailable'})
 def test_outfit_transformer_forward(self):
  from app.ml.outfit_transformer import OutfitTransformer
  import torch
  tf = OutfitTransformer()
  v = torch.randn(1, 4, 1280)
  c = torch.tensor([[0, 1, 2, 3]], dtype=torch.long)
  col = torch.tensor([[0, 1, 2, 3]], dtype=torch.long)
  form = torch.tensor([[[1.0], [1.0], [2.0], [1.0]]], dtype=torch.float32)
  prob, attn = tf(v, c, col, form)
  self.assertEqual(prob.shape, (1, 1))
  self.assertEqual(attn.shape, (1, 4, 4))
  self.assertTrue(0.0 <= prob.item() <= 1.0)

if __name__=='__main__': unittest.main()
