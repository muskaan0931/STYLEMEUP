import os
import cv2
import numpy as np
from PIL import Image, ImageOps
from typing import Tuple, Dict, Any, List

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

def validate_image_file(file_path: str) -> Tuple[bool, str]:
    """
    Validates file existence, format, and size.
    """
    if not os.path.exists(file_path):
        return False, f"File does not exist: {file_path}"
    
    ext = os.path.splitext(file_path)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        return False, f"Unsupported file extension '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
    
    size = os.path.getsize(file_path)
    if size > MAX_FILE_SIZE:
        return False, f"File size ({size / (1024*1024):.2f}MB) exceeds limit of 10MB."
    
    try:
        with Image.open(file_path) as img:
            img.verify()
    except Exception as e:
        return False, f"Corrupted or invalid image data: {str(e)}"
    
    return True, "Valid image"

def inspect_image_quality(file_path: str) -> Dict[str, Any]:
    """
    Evaluates image blurriness, lighting adequacy, and resolution.
    Returns quantitative quality metrics and human-readable warnings.
    """
    warnings: List[str] = []
    try:
        with Image.open(file_path) as pil_img:
            w, h = pil_img.size
            if w < 300 or h < 300:
                warnings.append(f"Low resolution: {w}x{h}px. At least 300x300px recommended.")
            
            # Convert to grayscale numpy for blur & lighting checks
            gray = np.array(pil_img.convert('L'))
            
        # Laplacian variance for blur
        lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        is_blurry = lap_var < 80.0
        if is_blurry:
            warnings.append("Image appears soft or blurry; high-frequency garment details may be lost.")
            
        # Lighting / luminance statistics
        mean_lum = float(np.mean(gray))
        contrast = float(np.std(gray))
        is_poor_lighting = mean_lum < 40 or mean_lum > 230 or contrast < 25
        if mean_lum < 40:
            warnings.append("Low lighting: garment is underexposed.")
        elif mean_lum > 230:
            warnings.append("Harsh lighting: garment is overexposed or washed out.")
            
        return {
            'width': w,
            'height': h,
            'blur_score': round(lap_var, 2),
            'is_blurry': is_blurry,
            'mean_luminance': round(mean_lum, 2),
            'contrast': round(contrast, 2),
            'is_poor_lighting': is_poor_lighting,
            'quality_ok': len(warnings) == 0,
            'warnings': warnings
        }
    except Exception as e:
        return {
            'width': 0, 'height': 0, 'blur_score': 0.0, 'is_blurry': False,
            'mean_luminance': 128.0, 'contrast': 50.0, 'is_poor_lighting': False,
            'quality_ok': True, 'warnings': [f"Could not compute image metrics: {e}"]
        }

def load_and_preprocess_image(file_path: str, target_size: Tuple[int, int] = (128, 128)) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Loads image, applies EXIF orientation transpose, converts to RGB,
    and returns (original_rgb_np, resized_rgb_np, foreground_mask).
    Uses combined HSV and Otsu thresholding for robust foreground garment segmentation.
    """
    with Image.open(file_path) as pil_img:
        pil_img = ImageOps.exif_transpose(pil_img)
        pil_img = pil_img.convert("RGB")
        orig_np = np.array(pil_img)

    resized_np = cv2.resize(orig_np, target_size, interpolation=cv2.INTER_AREA)

    # Convert to HSV and Grayscale
    hsv = cv2.cvtColor(resized_np, cv2.COLOR_RGB2HSV)
    gray = cv2.cvtColor(resized_np, cv2.COLOR_RGB2GRAY)
    sat = hsv[:, :, 1]
    val = hsv[:, :, 2]

    # Mask 1: Exclude near-white plain studio backgrounds and near-black noise
    hsv_mask = ((sat > 18) | (val < 225)) & (val > 15)

    # Mask 2: Adaptive Otsu thresholding to capture contrast differences
    _, otsu_thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    otsu_mask = otsu_thresh > 0

    # Combine masks: prefer HSV mask when informative, blend with Otsu
    combined_mask = hsv_mask | (otsu_mask & (val > 20))

    # Fallback to full image if mask isolated too few pixels
    if np.sum(combined_mask) < 80:
        combined_mask = np.ones(target_size, dtype=bool)

    return orig_np, resized_np, combined_mask
