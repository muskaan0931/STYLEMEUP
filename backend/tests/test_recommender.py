import os,sys,unittest
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from app.services.recommender import OutfitRecommender
from app.services.wardrobe_manager import WardrobeManager
class TestRecommender(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.mgr=WardrobeManager('recommender-tests'); cls.rec=OutfitRecommender(); cls.items=cls.mgr.get_all_items()
 def test_recommender_produces_valid_owned_outfits(self):
  recs=self.rec.generate_recommendations(self.items,max_outfits=5); owned={i['id'] for i in self.items}; self.assertGreater(len(recs),0); [self.assertTrue(set(o['items'])<=owned) for o in recs]
 def test_no_fake_footwear_when_none_owned(self):
  items=[i for i in self.items if i['category']!='Footwear']; recs=self.rec.generate_recommendations(items,max_outfits=10); self.assertTrue(all(all(i in {x['id'] for x in items} for i in o['items']) for o in recs))
 def test_sorted(self):
  r=self.rec.generate_recommendations(self.items,max_outfits=10); self.assertEqual([x['score'] for x in r],sorted([x['score'] for x in r],reverse=True))
 def test_feedback_changes_score(self):
  a=self.rec.generate_recommendations(self.items,user_feedback=None,max_outfits=1)[0]; b=self.rec.generate_recommendations(self.items,user_feedback={'liked_colors':['White'],'disliked_colors':[]},max_outfits=1)[0]; self.assertTrue(a['score']!=b['score'] or a['items']!=b['items'])
if __name__=='__main__':unittest.main()
