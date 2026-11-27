import os
from typing import Optional, List, Dict, Any
import pandas as pd

class FashionProductLoader:
    """Loader for Kaggle Fashion Product Images (Small).

    Labels come from styles.csv articleType; filenames are used only to locate images.
    """
    def __init__(self, dataset_dir: Optional[str]=None):
        self.dataset_dir=dataset_dir or os.path.join(os.path.dirname(os.path.dirname(__file__)),'data','fashion_products')
        self.csv_path=os.path.join(self.dataset_dir,'styles.csv'); self.image_dir=os.path.join(self.dataset_dir,'images')
    def is_dataset_available(self): return os.path.exists(self.csv_path) and os.path.isdir(self.image_dir)
    def load_records(self, allowed_articles=None, max_items=None)->List[Dict[str,Any]]:
        if not self.is_dataset_available(): return []
        df=pd.read_csv(self.csv_path,on_bad_lines='skip')
        if allowed_articles: df=df[df['articleType'].isin(allowed_articles)]
        out=[]
        for r in df.itertuples(index=False):
            path=os.path.join(self.image_dir,f'{int(r.id)}.jpg')
            if os.path.exists(path): out.append({'id':int(r.id),'image_path':path,'articleType':str(r.articleType),'masterCategory':str(r.masterCategory),'subCategory':str(r.subCategory),'baseColour':str(r.baseColour),'season':str(r.season),'usage':str(r.usage),'productDisplayName':str(r.productDisplayName)})
            if max_items and len(out)>=max_items: break
        return out
