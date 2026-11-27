import os
import sys
import unittest
import io
from PIL import Image
from starlette.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app

class TestApiEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "healthy")
        self.assertIn("wardrobe_items_count", data)
        self.assertIn("models", data)

    def test_get_wardrobe_items(self):
        resp = self.client.get("/api/wardrobe")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0)

    def test_get_wardrobe_with_category_filter(self):
        resp = self.client.get("/api/wardrobe?category=Tops")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        for item in data:
            self.assertEqual(item["category"], "Tops")

    def test_create_and_delete_wardrobe_item(self):
        new_payload = {
            "name": "Integration Test Top",
            "image": "https://example.com/item.jpg",
            "category": "Tops",
            "subcategory": "T-shirt",
            "colors": ["White"],
            "pattern": "Solid",
            "style": "Minimalist",
            "formality": "Casual",
            "season": "Summer"
        }
        create_resp = self.client.post("/api/wardrobe", json=new_payload)
        self.assertEqual(create_resp.status_code, 200)
        created_item = create_resp.json()
        item_id = created_item["id"]

        # Retrieve
        get_resp = self.client.get(f"/api/wardrobe/{item_id}")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.json()["name"], "Integration Test Top")

        # Update
        update_resp = self.client.put(f"/api/wardrobe/{item_id}", json={"name": "Updated Top Name"})
        self.assertEqual(update_resp.status_code, 200)
        self.assertEqual(update_resp.json()["name"], "Updated Top Name")

        # Toggle favorite
        fav_resp = self.client.post(f"/api/wardrobe/{item_id}/favorite")
        self.assertEqual(fav_resp.status_code, 200)

        # Delete
        del_resp = self.client.delete(f"/api/wardrobe/{item_id}")
        self.assertEqual(del_resp.status_code, 200)

    def test_cv_analyze_endpoint(self):
        # Create an in-memory test image
        img = Image.new("RGB", (100, 100), color=(240, 240, 240))
        img_bytes = io.BytesIO()
        img.save(img_bytes, format="JPEG")
        img_bytes.seek(0)

        files = {"file": ("test_upload.jpg", img_bytes, "image/jpeg")}
        resp = self.client.post("/api/cv/analyze", files=files)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("category", data)
        self.assertIn("colors", data)
        self.assertIn("confidence", data)
        self.assertIn("image_url", data)

    def test_generate_outfits_endpoint(self):
        payload = {
            "occasion": "Casual",
            "style": "Any",
            "season": "All Season",
            "max_outfits": 3
        }
        resp = self.client.post("/api/outfits/generate", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0)
        self.assertIn("score", data[0])
        self.assertIn("factors", data[0])

    def test_score_outfit_endpoint(self):
        payload = {
            "item_ids": ["w1", "w2", "w8"],
            "occasion": "Casual",
            "model_type": "rf"
        }
        resp = self.client.post("/api/outfits/score", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("score", data)
        self.assertIn("factors", data)
        self.assertIn("whyItWorks", data)

    def test_gap_analysis_endpoint(self):
        resp = self.client.get("/api/gaps/analyze")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("summary", data)
        self.assertIn("gaps", data)
        self.assertIn("simulations", data)

    def test_profile_and_insights_endpoints(self):
        prof_resp = self.client.get("/api/profile")
        self.assertEqual(prof_resp.status_code, 200)

        ins_resp = self.client.get("/api/insights")
        self.assertEqual(ins_resp.status_code, 200)
        data = ins_resp.json()
        self.assertIn("style_distribution", data)
        self.assertIn("total_items", data)

    def test_not_found_handling(self):
        resp = self.client.get("/api/wardrobe/nonexistent_id_999999")
        self.assertEqual(resp.status_code, 404)

if __name__ == "__main__":
    unittest.main()
