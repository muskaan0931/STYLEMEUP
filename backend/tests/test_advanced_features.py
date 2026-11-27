import unittest
import os
import sys
import numpy as np
import cv2

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.ml.compatibility_model import OutfitCompatibilityModel
from app.services.weather_service import get_current_weather
from app.services.recommender import OutfitRecommender, evaluate_occasion_alignment, evaluate_weather_suitability
from app.services.gap_analyzer import WardrobeGapAnalyzer
from app.services.tryon_service import TryOnService, get_system_hardware_info, validate_person_image


class TestAdvancedFeatures(unittest.TestCase):
    def setUp(self):
        self.compat = OutfitCompatibilityModel()
        self.recommender = OutfitRecommender(self.compat)
        self.gap_analyzer = WardrobeGapAnalyzer(self.compat)
        self.tryon = TryOnService()

        self.sample_wardrobe = [
            {'id': 't1', 'name': 'White Tee', 'category': 'Tops', 'subcategory': 'T-shirt', 'colors': ['White'], 'style': 'Casual', 'formality': 'Casual', 'season': 'All Season'},
            {'id': 't2', 'name': 'Blue Oxford Shirt', 'category': 'Tops', 'subcategory': 'Shirt', 'colors': ['Navy'], 'style': 'Classic', 'formality': 'Smart Casual', 'season': 'All Season'},
            {'id': 'b1', 'name': 'Dark Jeans', 'category': 'Bottoms', 'subcategory': 'Jeans', 'colors': ['Navy'], 'style': 'Casual', 'formality': 'Casual', 'season': 'All Season'},
            {'id': 'f1', 'name': 'White Low Sneakers', 'category': 'Footwear', 'subcategory': 'Sneakers', 'colors': ['White'], 'style': 'Minimalist', 'formality': 'Casual', 'season': 'All Season'},
            {'id': 'o1', 'name': 'Navy Tailored Blazer', 'category': 'Outerwear', 'subcategory': 'Blazer', 'colors': ['Navy'], 'style': 'Smart Casual', 'formality': 'Smart Casual', 'season': 'All Season'}
        ]

    # 1. XGBoost Compatibility Tests
    def test_xgboost_model_loaded_and_predicts(self):
        res = self.compat.predict_compatibility(
            top=self.sample_wardrobe[0],
            bottom=self.sample_wardrobe[2],
            footwear=self.sample_wardrobe[3],
            model_type='xgboost'
        )
        self.assertIn('score', res)
        self.assertTrue(0.0 <= res['score'] <= 100.0)
        self.assertIn('XGBoost', res['model_used'])

    def test_all_four_models_operational(self):
        for m in ['transformer', 'xgboost', 'rf', 'lr']:
            res = self.compat.predict_compatibility(
                top=self.sample_wardrobe[1],
                bottom=self.sample_wardrobe[2],
                footwear=self.sample_wardrobe[3],
                model_type=m
            )
            self.assertTrue(0.0 <= res['score'] <= 100.0)
            self.assertIsNotNone(res['model_used'])

    # 2. Weather-Aware Recommendation Tests
    def test_weather_retrieval(self):
        weather = get_current_weather('London')
        self.assertIn('temperature', weather)
        self.assertIn('category', weather)
        self.assertIn(weather['category'], ['Hot', 'Cold', 'Rainy', 'Mild', 'Warm'])

    def test_weather_suitability_rules(self):
        # Hot weather should penalize heavy outerwear
        outfit_with_outer = [self.sample_wardrobe[0], self.sample_wardrobe[2], self.sample_wardrobe[3], self.sample_wardrobe[4]]
        hot_score, hot_note = evaluate_weather_suitability(outfit_with_outer, 'Hot')
        self.assertLess(hot_score, 70.0)

        # Cold weather should reward outerwear
        cold_score, cold_note = evaluate_weather_suitability(outfit_with_outer, 'Cold')
        self.assertGreaterEqual(cold_score, 85.0)

    # 3. Occasion-Aware Recommendation Tests
    def test_occasion_alignment_rules(self):
        # Casual outfit for Casual Outing should score high
        casual_items = [self.sample_wardrobe[0], self.sample_wardrobe[2], self.sample_wardrobe[3]]
        cas_score, _ = evaluate_occasion_alignment(casual_items, 'Casual Outing')
        self.assertGreaterEqual(cas_score, 80.0)

        # Casual outfit for Job Interview should be penalized
        interview_score, _ = evaluate_occasion_alignment(casual_items, 'Job Interview')
        self.assertLess(interview_score, 65.0)

        # Adding a shirt and blazer should boost interview score
        formal_items = [self.sample_wardrobe[1], self.sample_wardrobe[2], self.sample_wardrobe[3], self.sample_wardrobe[4]]
        int_boost_score, _ = evaluate_occasion_alignment(formal_items, 'Job Interview')
        self.assertGreater(int_boost_score, interview_score)

    def test_combined_recommendation_ranking(self):
        recs = self.recommender.generate_recommendations(
            wardrobe_items=self.sample_wardrobe,
            occasion='College Presentation',
            weather='Cold',
            model_type='xgboost',
            max_outfits=5
        )
        self.assertGreater(len(recs), 0)
        # All items in recommendation must strictly come from owned wardrobe
        owned_ids = {i['id'] for i in self.sample_wardrobe}
        for r in recs:
            for iid in r['items']:
                self.assertIn(iid, owned_ids)

    # 4. Virtual Try-On Tests
    def test_tryon_image_validation(self):
        # Reject empty or too small image
        valid, msg, _ = validate_person_image(b"not an image")
        self.assertFalse(valid)

        # Valid image
        dummy = np.full((300, 300, 3), 200, dtype=np.uint8)
        _, buf = cv2.imencode('.png', dummy)
        valid, msg, img = validate_person_image(buf.tobytes())
        self.assertTrue(valid)
        self.assertIsNotNone(img)

    def test_tryon_job_lifecycle_and_deletion(self):
        dummy = np.full((320, 260, 3), 180, dtype=np.uint8)
        _, buf = cv2.imencode('.jpg', dummy)
        job = self.tryon.create_job(
            session_id='test_unit_session',
            person_bytes=buf.tobytes(),
            garment_items=[self.sample_wardrobe[0]]
        )
        self.assertIn('id', job)
        self.assertIn(job['status'], ['queued', 'processing', 'completed'])

        # Clean up
        deleted = self.tryon.delete_job(job['id'], 'test_unit_session')
        self.assertTrue(deleted)

    # 5. Intelligent Gap Analysis Tests
    def test_gap_analysis_hypothetical_flagging_and_utility_score(self):
        res = self.gap_analyzer.analyze(self.sample_wardrobe)
        self.assertIn('gaps', res)
        self.assertIn('baseline_combos', res)

        for gap in res['gaps']:
            self.assertEqual(gap['hypothetical_label'], 'HYPOTHETICAL — NOT OWNED')
            self.assertTrue(gap['hypothetical'])
            self.assertIn('utility_score', gap)
            self.assertTrue(0.0 <= gap['utility_score'] <= 100.0)
            self.assertIn('utility_score_breakdown', gap)


if __name__ == '__main__':
    unittest.main()
