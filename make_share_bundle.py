"""
Run from the STYLEMEUP root folder:  python make_share_bundle.py

Creates two small zips you can attach in chat:
  1. stylemeup_code.zip     - your project WITHOUT datasets / node_modules / venv / caches
  2. dataset_peek.zip       - all small non-image dataset files (json/csv/txt) + a few sample images per folder
Nothing is modified; the originals are only read.
"""
import os
import zipfile

ROOT = os.path.abspath(".")
EXCLUDE_DIRS = {
    "node_modules", ".git", "venv", ".venv", "env", "__pycache__", "dist", "build",
    ".pytest_cache", ".mypy_cache", ".idea", ".vscode",
}
DATA_DIRS = [
    os.path.join("backend", "data", "fashion_products"),
    os.path.join("backend", "data", "polyvore_outfits"),
]
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"}
MAX_SMALL_FILE_MB = 80      # non-image dataset files larger than this are skipped (listed in the report)
SAMPLE_IMAGES_PER_DIR = 8   # sample images per folder
MAX_CODE_FILE_MB = 25       # skip huge files in the code zip

def norm(p):
    return p.replace("\\", "/")

def is_under(path, rel_dirs):
    rel = os.path.relpath(path, ROOT)
    return any(rel == d or rel.startswith(d + os.sep) for d in rel_dirs)

def build_code_zip():
    out = "stylemeup_code.zip"
    skipped = []
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
            if is_under(dirpath, DATA_DIRS):
                dirnames[:] = []
                continue
            for f in filenames:
                full = os.path.join(dirpath, f)
                if f in (out, "dataset_peek.zip"):
                    continue
                size_mb = os.path.getsize(full) / 1e6
                if size_mb > MAX_CODE_FILE_MB:
                    skipped.append((os.path.relpath(full, ROOT), round(size_mb, 1)))
                    continue
                z.write(full, norm(os.path.relpath(full, ROOT)))
    return out, skipped

def build_peek_zip():
    out = "dataset_peek.zip"
    skipped, report = [], []
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for d in DATA_DIRS:
            base = os.path.join(ROOT, d)
            if not os.path.isdir(base):
                report.append(f"MISSING folder: {d}")
                continue
            img_count, file_count, tree = {}, 0, []
            for dirpath, dirnames, filenames in os.walk(base):
                dirnames.sort()
                rel_dir = os.path.relpath(dirpath, ROOT)
                n_img = sum(1 for f in filenames if os.path.splitext(f)[1].lower() in IMG_EXT)
                tree.append(f"{norm(rel_dir)}  ({len(filenames)} files, {n_img} images)")
                taken = 0
                for f in sorted(filenames):
                    full = os.path.join(dirpath, f)
                    ext = os.path.splitext(f)[1].lower()
                    arc = norm(os.path.relpath(full, ROOT))
                    if ext in IMG_EXT:
                        if taken < SAMPLE_IMAGES_PER_DIR:
                            z.write(full, arc)
                            taken += 1
                    else:
                        size_mb = os.path.getsize(full) / 1e6
                        if size_mb > MAX_SMALL_FILE_MB:
                            skipped.append((arc, round(size_mb, 1)))
                        else:
                            z.write(full, arc)
                            file_count += 1
            # folder tree summary, truncated
            z.writestr(norm(os.path.join(d, "_TREE.txt")), "\n".join(tree[:400]))
    return out, skipped, report

if __name__ == "__main__":
    c, c_skip = build_code_zip()
    p, p_skip, rep = build_peek_zip()
    for name in (c, p):
        print(f"{name}: {os.path.getsize(name)/1e6:.1f} MB")
    for r in rep:
        print(r)
    if c_skip:
        print("Skipped big code-side files:", c_skip)
    if p_skip:
        print("Skipped big dataset files (tell me their names):", p_skip)
    print("Attach both zips in chat. If either is over 512 MB, tell me the size and I'll adjust.")
