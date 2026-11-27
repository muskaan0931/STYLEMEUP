import os,sys,unittest,uuid
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from app.services.wardrobe_manager import WardrobeManager

class TestWardrobeManager(unittest.TestCase):
 def setUp(self): self.sid='test-'+uuid.uuid4().hex; self.mgr=WardrobeManager(self.sid)
 def test_initial_wardrobe_seeded_and_demo_labelled(self):
  items=self.mgr.get_all_items(); self.assertGreaterEqual(len(items),10); self.assertTrue(all(i.get('is_demo') is True for i in items))
 def test_get_item_by_id(self):
  i=self.mgr.get_all_items()[0]; self.assertEqual(self.mgr.get_item_by_id(i['id'])['id'],i['id'])
 def test_add_and_delete_item(self):
  x=self.mgr.add_item({'name':'Test','image':'','category':'Tops','colors':['Sage'],'pattern':'Solid','style':'Minimalist','formality':'Smart Casual','season':'Summer'}); self.assertFalse(x['is_demo']); self.assertTrue(self.mgr.delete_item(x['id']))
 def test_update_and_favorite(self):
  i=self.mgr.get_all_items()[0]; old=i['favorite']; self.assertEqual(self.mgr.toggle_favorite(i['id'])['favorite'],not old); self.assertEqual(self.mgr.update_item(i['id'],{'style':'Streetwear'})['style'],'Streetwear')
 def test_saved_outfit_persists(self):
  o=self.mgr.save_outfit({'name':'x','occasion':'College','style':'Casual','season':'All Season','items':['w1','w2','w8'],'score':80,'factors':[],'whyItWorks':'x'}); self.assertTrue(any(x['id']==o['id'] for x in self.mgr.get_saved_outfits()))
 def test_feedback_persists(self): self.mgr.record_feedback(['w1'],True); self.assertIn('White',self.mgr.get_feedback()['liked_colors'])
 def test_gap_status_persists(self): self.mgr.set_gap_status('sim-x','dismissed'); self.assertEqual(self.mgr.get_gap_status()['sim-x'],'dismissed')
 def test_wardrobes_are_isolated(self):
  a=WardrobeManager('iso-a-'+uuid.uuid4().hex); b=WardrobeManager('iso-b-'+uuid.uuid4().hex); item=a.add_item({'name':'Only A','image':'','category':'Tops','colors':['Red'],'pattern':'Solid','style':'Casual','formality':'Casual','season':'Summer'}); self.assertIsNone(b.get_item_by_id(item['id']))

if __name__=='__main__': unittest.main()
