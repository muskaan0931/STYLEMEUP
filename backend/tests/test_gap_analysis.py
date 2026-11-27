import os,sys,unittest,copy
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from app.services.wardrobe_manager import WardrobeManager
from app.services.gap_analyzer import WardrobeGapAnalyzer
class TestGapAnalysis(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.mgr=WardrobeManager('gap-tests'); cls.an=WardrobeGapAnalyzer()
 def test_gap_changes_with_wardrobe(self):
  base=self.mgr.get_all_items(); a=self.an.analyze(base); reduced=[i for i in base if i['category']!='Footwear']; b=self.an.analyze(reduced); self.assertNotEqual(a['baseline_combos'],b['baseline_combos'])
 def test_unlocked_count_matches_recompute(self):
  r=self.an.analyze(self.mgr.get_all_items());
  for s in r['simulations']: self.assertEqual(s['unlockedCount'],s['potentialCombos']-s['currentCombos'])
 def test_hypothetical_items_are_not_owned(self):
  r=self.an.analyze(self.mgr.get_all_items()); self.assertTrue(all(s['hypothetical'] and not s['owned'] and s['image'] is None for s in r['simulations']))
 def test_no_external_gap_images(self):
  r=self.an.analyze(self.mgr.get_all_items()); self.assertTrue(all(not (s.get('image') or '').startswith('http') for s in r['simulations']))
if __name__=='__main__':unittest.main()
