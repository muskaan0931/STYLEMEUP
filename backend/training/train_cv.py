import argparse, os, pickle, sys
from collections import Counter
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path: sys.path.insert(0, backend_dir)
from app.cv.garment_classifier import ARTICLE_TO_CATEGORY, MODEL_PATH, GarmentClassifier

IMAGE_EXTS = {'.jpg','.jpeg','.png','.webp'}

def map_article(article):
    return ARTICLE_TO_CATEGORY.get(str(article), (None, None))[0]

def collect_records(dataset_dir, max_samples=None):
    csv_path = os.path.join(dataset_dir, 'styles.csv')
    image_dir = os.path.join(dataset_dir, 'images')
    if not os.path.exists(csv_path): raise FileNotFoundError(csv_path)
    df = pd.read_csv(csv_path, on_bad_lines='skip')
    df['label'] = df['articleType'].map(map_article)
    df = df[df['label'].notna()].copy()
    records = []
    for r in df.itertuples(index=False):
        path = os.path.join(image_dir, f'{int(r.id)}.jpg')
        if os.path.exists(path): records.append((path, r.label))
    if max_samples and len(records) > max_samples:
        # Stratified sampling before feature extraction.
        paths = np.array([r[0] for r in records]); labels = np.array([r[1] for r in records])
        keep, _ = train_test_split(np.arange(len(records)), train_size=max_samples, stratify=labels, random_state=42)
        records = [records[i] for i in keep]
    return records

def run_cv_training(dataset_dir=None, max_samples=8000):
    dataset_dir = dataset_dir or os.path.join(backend_dir,'data','fashion_products')
    records = collect_records(dataset_dir, max_samples)
    print(f'Records with real images + styles.csv labels: {len(records)}')
    if len(set(y for _,y in records)) < 2: raise RuntimeError('Need at least two classes with images.')
    paths = [p for p,_ in records]; y = np.array([y for _,y in records])
    from collections import Counter

    counts = Counter(y)
    keep = np.array([i for i, label in enumerate(y) if counts[label] >= 4])

    paths = [paths[i] for i in keep]
    y = np.array([y[i] for i in keep])

    train_idx, temp_idx = train_test_split(
        np.arange(len(paths)),
        test_size=0.30,
        stratify=y,
        random_state=42
    )
    val_idx, test_idx = train_test_split(temp_idx, test_size=0.50, stratify=y[temp_idx], random_state=42)
    clf_engine = GarmentClassifier()
    X=[]
    for i,p in enumerate(paths):
        X.append(clf_engine._embedding(p))
        if (i+1)%250==0: print(f'Embedded {i+1}/{len(paths)}')
    X=np.asarray(X,np.float32)
    scaler=StandardScaler(); Xtr=scaler.fit_transform(X[train_idx])
    clf=LogisticRegression(max_iter=1000, class_weight='balanced', random_state=42)
    clf.fit(Xtr,y[train_idx])
    def evaluate(idx):
        pred=clf.predict(scaler.transform(X[idx])); return {
            'accuracy': float(accuracy_score(y[idx],pred)),
            'macro_f1': float(f1_score(y[idx],pred,average='macro')),
            'weighted_f1': float(f1_score(y[idx],pred,average='weighted')),
            'classification_report': classification_report(y[idx],pred,output_dict=True,zero_division=0),
            'confusion_matrix': confusion_matrix(y[idx],pred,labels=clf.classes_).tolist(),
            'classes': clf.classes_.tolist(),
        }
    metrics={'train':evaluate(train_idx),'validation':evaluate(val_idx),'test':evaluate(test_idx),
             'dataset':'Fashion Product Images (Small)','split':'stratified 70/15/15','backbone':'MobileNetV2 frozen ImageNet weights',
             'samples':len(records),'class_counts':dict(Counter(y))}
    with open(MODEL_PATH,'wb') as f: pickle.dump({'classifier':clf,'scaler':scaler,'classes':clf.classes_.tolist(),'backbone':'MobileNetV2-ImageNet'},f)
    print('TEST accuracy:',metrics['test']['accuracy']); print('TEST macro F1:',metrics['test']['macro_f1']); print('Confusion matrix:',metrics['test']['confusion_matrix'])
    return metrics

if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('--dataset-dir'); ap.add_argument('--max-samples',type=int,default=4000); args=ap.parse_args(); run_cv_training(args.dataset_dir,args.max_samples)
