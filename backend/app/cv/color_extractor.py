import cv2
import numpy as np
from PIL import Image
from sklearn.cluster import KMeans
from typing import Dict, List, Tuple, Any

# Standard fashion color palette mapping to RGB
FASHION_PALETTE: Dict[str, Tuple[int, int, int]] = {
    'White': (247, 245, 239),
    'Ivory': (240, 236, 224),
    'Beige': (227, 218, 198),
    'Cream': (239, 231, 214),
    'Camel': (193, 154, 107),
    'Tan': (179, 155, 120),
    'Brown': (107, 78, 53),
    'Black': (28, 27, 26),
    'Charcoal': (58, 58, 58),
    'Gray': (154, 149, 140),
    'Navy': (43, 58, 74),
    'Denim': (74, 101, 133),
    'Sage': (168, 182, 158),
    'Olive': (107, 122, 95),
    'Burgundy': (94, 43, 58),
    'Rust': (168, 92, 58),
    'Dusty Rose': (201, 160, 154),
}

def _rgb_to_lab(rgb: Tuple[int, int, int]) -> np.ndarray:
    """Convert an RGB tuple to CIELAB coordinates (L*, a*, b*) using OpenCV."""
    arr = np.uint8([[[rgb[0], rgb[1], rgb[2]]]])
    lab = cv2.cvtColor(arr, cv2.COLOR_RGB2LAB)[0, 0]
    return lab.astype(np.float32)

# Pre-compute CIELAB coordinates for all fashion palette colors
FASHION_PALETTE_LAB: Dict[str, np.ndarray] = {
    name: _rgb_to_lab(rgb) for name, rgb in FASHION_PALETTE.items()
}

def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    """Format RGB tuple as lowercase hex color string."""
    return f"#{int(rgb[0]):02x}{int(rgb[1]):02x}{int(rgb[2]):02x}"

def match_closest_color(rgb: Tuple[int, int, int]) -> str:
    """
    Finds the closest palette color name using standardized CIELAB Delta E (perceptual uniform distance).
    Delta E measures color differences matching the human visual system far better than Euclidean RGB.
    """
    target_lab = _rgb_to_lab(rgb)
    best_dist = float('inf')
    best_name = 'Gray'
    
    for name, palette_lab in FASHION_PALETTE_LAB.items():
        # CIE Delta E 1976 formula: sqrt( (L1-L2)^2 + (a1-a2)^2 + (b1-b2)^2 )
        delta_e = float(np.linalg.norm(target_lab - palette_lab))
        if delta_e < best_dist:
            best_dist = delta_e
            best_name = name
            
    return best_name

def extract_colors_and_texture(image_path: str) -> Dict[str, Any]:
    """
    Extracts dominant colors, hex codes, perceptual LAB distances,
    and texture/pattern estimation from an image.
    Uses K-Means clustering (K=3) on segmented foreground pixels.
    """
    try:
        from app.cv.preprocessor import load_and_preprocess_image
        orig_np, resized_np, mask = load_and_preprocess_image(image_path, target_size=(100, 100))
    except Exception:
        return {
            'dominant_rgb': (28, 27, 26),
            'dominant_hex': '#1c1b1a',
            'colors': ['Black'],
            'pattern': 'Solid',
            'texture_score': 0.0,
            'is_neutral': True,
            'color_space': 'CIELAB Delta E'
        }

    pixels = resized_np.reshape(-1, 3)
    flat_mask = mask.flatten()
    
    valid_pixels = pixels[flat_mask]
    if len(valid_pixels) < 50:
        valid_pixels = pixels

    # KMeans clustering for color segmentation
    n_clusters = 3
    kmeans = KMeans(n_clusters=n_clusters, n_init=3, random_state=42)
    kmeans.fit(valid_pixels)

    counts = np.bincount(kmeans.labels_)
    sorted_indices = np.argsort(counts)[::-1]

    # Primary color
    primary_rgb = tuple(int(c) for c in kmeans.cluster_centers_[sorted_indices[0]])
    primary_name = match_closest_color(primary_rgb)
    primary_hex = rgb_to_hex(primary_rgb)

    detected_colors = [primary_name]

    # Secondary color if significant (>20% pixels)
    if len(sorted_indices) > 1:
        second_ratio = counts[sorted_indices[1]] / float(len(valid_pixels))
        if second_ratio >= 0.20:
            second_rgb = tuple(int(c) for c in kmeans.cluster_centers_[sorted_indices[1]])
            second_name = match_closest_color(second_rgb)
            if second_name != primary_name and second_name not in detected_colors:
                detected_colors.append(second_name)

    # Texture & Pattern Estimation via Laplacian and Sobel gradient variance
    gray = cv2.cvtColor(resized_np, cv2.COLOR_RGB2GRAY)
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
    sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
    edge_ratio = float((np.var(sobelx) + np.var(sobely)) / 2.0)

    # High frequency edges suggest pattern or stripes; low suggests solid
    if laplacian_var > 600 or edge_ratio > 400:
        pattern = 'Geometric' if laplacian_var > 850 else 'Striped'
    elif laplacian_var > 220 or edge_ratio > 170:
        pattern = 'Textured'
    else:
        pattern = 'Solid'

    neutrals = {'White', 'Ivory', 'Beige', 'Cream', 'Camel', 'Tan', 'Black', 'Charcoal', 'Gray'}
    is_neutral = primary_name in neutrals

    return {
        'dominant_rgb': primary_rgb,
        'dominant_hex': primary_hex,
        'colors': detected_colors,
        'pattern': pattern,
        'laplacian_variance': round(laplacian_var, 2),
        'edge_variance': round(edge_ratio, 2),
        'is_neutral': is_neutral,
        'color_space': 'CIELAB Delta E'
    }
