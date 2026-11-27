import os, json, sqlite3, uuid
from datetime import datetime
from typing import List, Dict, Any, Optional

DATA_DIR=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),'data')
DB_PATH=os.path.join(DATA_DIR,'stylemeup.sqlite3')
LEGACY_WARDROBE=os.path.join(DATA_DIR,'wardrobe.json')
LEGACY_FEEDBACK=os.path.join(DATA_DIR,'user_feedback.json')
LEGACY_OUTFITS=os.path.join(DATA_DIR,'saved_outfits.json')
LEGACY_PROFILE=os.path.join(DATA_DIR,'user_profile.json')
DEFAULT_SESSION='default'
DEFAULT_PROFILE={"name":"STYLEMEUP Demo User","email":"demo@example.com","avatar":"","joined":"October 2026","preferredStyles":["Minimalist","Smart Casual","Classic"],"favoriteColors":["White","Navy","Black"],"occasions":["Work","Casual","College"],"climate":"Temperate (Four seasons)","wardrobePrivacy":"Private","notifications":{"weeklyDigest":True,"gapAlerts":True,"outfitIdeas":True}}

class WardrobeManager:
    def __init__(self, session_id: str=DEFAULT_SESSION):
        os.makedirs(DATA_DIR,exist_ok=True); self.session_id=session_id or DEFAULT_SESSION; self.db_path=DB_PATH; self._init_db(); self._ensure_session()
    def _conn(self):
        c=sqlite3.connect(self.db_path); c.row_factory=sqlite3.Row; return c
    def _init_db(self):
        with self._conn() as c:
            c.executescript('''CREATE TABLE IF NOT EXISTS sessions(session_id TEXT PRIMARY KEY, created_at TEXT NOT NULL, demo_seeded INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE IF NOT EXISTS wardrobe_items(session_id TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(session_id,id));
            CREATE TABLE IF NOT EXISTS saved_outfits(session_id TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(session_id,id));
            CREATE TABLE IF NOT EXISTS feedback(session_id TEXT PRIMARY KEY,data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS profiles(session_id TEXT PRIMARY KEY,data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS dismissed_gaps(session_id TEXT NOT NULL,gap_id TEXT NOT NULL,status TEXT NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(session_id,gap_id));''')
    def _ensure_session(self):
        with self._conn() as c:
            row=c.execute('SELECT demo_seeded FROM sessions WHERE session_id=?',(self.session_id,)).fetchone()
            if row is None:
                c.execute('INSERT INTO sessions VALUES (?,?,0)',(self.session_id,datetime.utcnow().isoformat()))
                self._seed_demo(c)
            if c.execute('SELECT 1 FROM profiles WHERE session_id=?',(self.session_id,)).fetchone() is None:
                profile=self._load_legacy(LEGACY_PROFILE,DEFAULT_PROFILE); c.execute('INSERT OR REPLACE INTO profiles VALUES (?,?)',(self.session_id,json.dumps(profile)))
            if c.execute('SELECT 1 FROM feedback WHERE session_id=?',(self.session_id,)).fetchone() is None:
                fb=self._load_legacy(LEGACY_FEEDBACK,{"liked_colors":["White","Black","Navy"],"disliked_colors":[],"ratings":[]}); c.execute('INSERT OR REPLACE INTO feedback VALUES (?,?)',(self.session_id,json.dumps(fb)))
            c.commit()
    @staticmethod
    def _load_legacy(path, default):
        try:
            if os.path.exists(path): return json.load(open(path,encoding='utf-8'))
        except Exception: pass
        return default
    def _seed_demo(self,c):
        seed=self._load_legacy(LEGACY_WARDROBE,[])
        for it in seed:
            it=dict(it); it['is_demo']=True
            c.execute('INSERT OR IGNORE INTO wardrobe_items VALUES (?,?,?)',(self.session_id,it.get('id') or uuid.uuid4().hex[:12],json.dumps(it)))
        c.execute('UPDATE sessions SET demo_seeded=1 WHERE session_id=?',(self.session_id,))
    def _fix_demo_images(self):
        # Older builds pointed demo items at crude placeholder drawings; restore the real photo URLs.
        orig={i.get('id'):i.get('image') for i in self._load_legacy(LEGACY_WARDROBE,[]) if i.get('id') and i.get('image')}
        with self._conn() as c:
            for r in c.execute('SELECT id,data FROM wardrobe_items WHERE session_id=?',(self.session_id,)).fetchall():
                d=json.loads(r['data'])
                if d.get('is_demo') and str(d.get('image','')).startswith('/sample_images/') and orig.get(r['id']):
                    d['image']=orig[r['id']]; c.execute('UPDATE wardrobe_items SET data=? WHERE session_id=? AND id=?',(json.dumps(d),self.session_id,r['id']))
            c.commit()
    def get_all_items(self):
        self._fix_demo_images()
        with self._conn() as c: return [json.loads(r['data']) for r in c.execute('SELECT data FROM wardrobe_items WHERE session_id=? ORDER BY rowid DESC',(self.session_id,))]
    def get_item_by_id(self,item_id):
        with self._conn() as c:
            r=c.execute('SELECT data FROM wardrobe_items WHERE session_id=? AND id=?',(self.session_id,item_id)).fetchone()
            return json.loads(r['data']) if r else None
    def add_item(self,item_data):
        item=dict(item_data); item['id']=item.get('id') or uuid.uuid4().hex[:12]; item['dateAdded']=item.get('dateAdded') or datetime.now().strftime('%Y-%m-%d'); item.setdefault('timesUsed',0); item.setdefault('versatility',70); item['is_demo']=False
        with self._conn() as c: c.execute('INSERT INTO wardrobe_items VALUES (?,?,?)',(self.session_id,item['id'],json.dumps(item))); c.commit()
        return item
    def update_item(self,item_id,updates):
        item=self.get_item_by_id(item_id)
        if not item:return None
        item.update(updates)
        with self._conn() as c:c.execute('UPDATE wardrobe_items SET data=? WHERE session_id=? AND id=?',(json.dumps(item),self.session_id,item_id));c.commit()
        return item
    def delete_item(self,item_id):
        with self._conn() as c:r=c.execute('DELETE FROM wardrobe_items WHERE session_id=? AND id=?',(self.session_id,item_id));c.commit();return r.rowcount>0
    def toggle_favorite(self,item_id):
        item=self.get_item_by_id(item_id)
        return self.update_item(item_id,{'favorite':not item.get('favorite',False)}) if item else None
    def get_saved_outfits(self):
        with self._conn() as c:return [json.loads(r['data']) for r in c.execute('SELECT data FROM saved_outfits WHERE session_id=? ORDER BY rowid DESC',(self.session_id,))]
    def save_outfit(self,outfit_data):
        o=dict(outfit_data); o['id']=o.get('id') or f"o{int(datetime.now().timestamp()*1000)}";o['saved']=True;o['created_at']=datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        with self._conn() as c:c.execute('INSERT OR REPLACE INTO saved_outfits VALUES (?,?,?)',(self.session_id,o['id'],json.dumps(o)));c.commit()
        return o
    def delete_saved_outfit(self,outfit_id):
        with self._conn() as c:r=c.execute('DELETE FROM saved_outfits WHERE session_id=? AND id=?',(self.session_id,outfit_id));c.commit();return r.rowcount>0
    def toggle_outfit_favorite(self,outfit_id):
        o=next((x for x in self.get_saved_outfits() if x.get('id')==outfit_id),None)
        if not o:return None
        o['favorite']=not o.get('favorite',False); self.save_outfit(o); return o
    def record_feedback(self,item_ids,is_liked,outfit_id=None):
        fb=self.get_feedback(); items=[self.get_item_by_id(i) for i in item_ids]; colors={c for it in items if it for c in it.get('colors',[])}
        for c in colors:
            target='liked_colors' if is_liked else 'disliked_colors'; other='disliked_colors' if is_liked else 'liked_colors'
            if c not in fb[target]:fb[target].append(c)
            if c in fb[other]:fb[other].remove(c)
        fb.setdefault('ratings',[]).append({'item_ids':item_ids,'is_liked':is_liked,'outfit_id':outfit_id,'timestamp':datetime.utcnow().isoformat()})
        with self._conn() as c:c.execute('INSERT OR REPLACE INTO feedback VALUES (?,?)',(self.session_id,json.dumps(fb)));c.commit()
    def get_feedback(self):
        with self._conn() as c:r=c.execute('SELECT data FROM feedback WHERE session_id=?',(self.session_id,)).fetchone();return json.loads(r['data']) if r else {"liked_colors":[],"disliked_colors":[],"ratings":[]}
    def get_profile(self):
        with self._conn() as c:r=c.execute('SELECT data FROM profiles WHERE session_id=?',(self.session_id,)).fetchone();return json.loads(r['data']) if r else dict(DEFAULT_PROFILE)
    def update_profile(self,updates):
        p=self.get_profile();p.update(updates)
        with self._conn() as c:c.execute('INSERT OR REPLACE INTO profiles VALUES (?,?)',(self.session_id,json.dumps(p)));c.commit();return p
    def get_gap_status(self):
        with self._conn() as c:return {r['gap_id']:r['status'] for r in c.execute('SELECT gap_id,status FROM dismissed_gaps WHERE session_id=?',(self.session_id,))}
    def set_gap_status(self,gap_id,status):
        with self._conn() as c:c.execute('INSERT OR REPLACE INTO dismissed_gaps VALUES (?,?,?,?)',(self.session_id,gap_id,status,datetime.utcnow().isoformat()));c.commit();return {'gap_id':gap_id,'status':status}
    def clear_gap_status(self,gap_id):
        with self._conn() as c:r=c.execute('DELETE FROM dismissed_gaps WHERE session_id=? AND gap_id=?',(self.session_id,gap_id));c.commit();return r.rowcount>0