import os
import sys
import unittest
import tempfile
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.cv.color_extractor import (
    extract_colors_and_texture,
    match_closest_color,
    rgb_to_hex,
    FASHION_PALETTE
)

class TestColorPatternExtractor(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_rgb_to_hex(self):
        self.assertEqual(rgb_to_hex((255, 255, 255)), "#ffffff")
        self.assertEqual(rgb_to_hex((0, 0, 0)), "#000000")
        self.assertEqual(rgb_to_hex((43, 58, 74)), "#2b3a4a")

    def test_match_closest_color(self):
        self.assertEqual(match_closest_color((245, 245, 245)), "White")
        self.assertEqual(match_closest_color((20, 20, 20)), "Black")
        self.assertEqual(match_closest_color((40, 55, 75)), "Navy")
        self.assertEqual(match_closest_color((105, 120, 95)), "Olive")

    def test_extract_pure_color(self):
        # Create solid navy blue image
        img_path = os.path.join(self.temp_dir, "solid_navy.jpg")
        img = Image.new("RGB", (100, 100), color=(43, 58, 74))
        img.save(img_path)

        res = extract_colors_and_texture(img_path)
        self.assertIn("Navy", res["colors"])
        self.assertEqual(res["pattern"], "Solid")
        self.assertIn("dominant_hex", res)

    def test_extract_high_variance_pattern(self):
        # Create striped/checker pattern image with high edge variance
        img_path = os.path.join(self.temp_dir, "pattern.png")
        arr = np.zeros((100, 100, 3), dtype=np.uint8)
        arr[::4, :] = 255
        arr[:, ::4] = 255
        img = Image.fromarray(arr)
        img.save(img_path)

        res = extract_colors_and_texture(img_path)
        self.assertIn(res["pattern"], ["Striped", "Geometric", "Textured"])

if __name__ == "__main__":
    unittest.main()
