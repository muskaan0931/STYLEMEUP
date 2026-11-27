import os
import sys
import tempfile
import unittest
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.cv.preprocessor import validate_image_file, load_and_preprocess_image

class TestImagePreprocessing(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_valid_image_accepted(self):
        img_path = os.path.join(self.temp_dir, "test_valid.jpg")
        img = Image.new("RGB", (200, 200), color=(100, 150, 200))
        img.save(img_path)

        valid, msg = validate_image_file(img_path)
        self.assertTrue(valid)
        self.assertEqual(msg, "Valid image")

    def test_invalid_extension_rejected(self):
        txt_path = os.path.join(self.temp_dir, "test_invalid.txt")
        with open(txt_path, "w") as f:
            f.write("not an image")

        valid, msg = validate_image_file(txt_path)
        self.assertFalse(valid)
        self.assertIn("Unsupported file extension", msg)

    def test_nonexistent_file_rejected(self):
        non_path = os.path.join(self.temp_dir, "nonexistent.jpg")
        valid, msg = validate_image_file(non_path)
        self.assertFalse(valid)
        self.assertIn("does not exist", msg)

    def test_corrupt_file_rejected(self):
        corrupt_path = os.path.join(self.temp_dir, "corrupt.jpg")
        with open(corrupt_path, "wb") as f:
            f.write(b"this is corrupt binary data that is not a JPEG")

        valid, msg = validate_image_file(corrupt_path)
        self.assertFalse(valid)
        self.assertIn("Corrupted", msg)

    def test_preprocessing_output_dimensions(self):
        img_path = os.path.join(self.temp_dir, "test_preprocess.png")
        img = Image.new("RGB", (300, 400), color=(50, 100, 150))
        img.save(img_path)

        orig_np, resized_np, mask = load_and_preprocess_image(img_path, target_size=(128, 128))
        self.assertEqual(orig_np.shape, (400, 300, 3))
        self.assertEqual(resized_np.shape, (128, 128, 3))
        self.assertEqual(mask.shape, (128, 128))

    def test_inspect_image_quality(self):
        from app.cv.preprocessor import inspect_image_quality
        img_path = os.path.join(self.temp_dir, "test_quality.png")
        img = Image.new("RGB", (400, 400), color=(120, 120, 120))
        img.save(img_path)
        metrics = inspect_image_quality(img_path)
        self.assertIn('blur_score', metrics)
        self.assertIn('mean_luminance', metrics)
        self.assertIn('is_blurry', metrics)
        self.assertEqual(metrics['width'], 400)
        self.assertEqual(metrics['height'], 400)

if __name__ == "__main__":
    unittest.main()
