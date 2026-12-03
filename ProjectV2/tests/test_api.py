import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from PIL import Image

import main


def image_bytes():
    buffer = io.BytesIO()
    Image.new('RGB', (20, 20), '#70a060').save(buffer, format='PNG')
    return buffer.getvalue()


def model_response(weight=350):
    return json.dumps({
        'foods': [
            {'name': '米饭', 'ratio': .6, 'weight_g': weight * .6, 'calories_kcal': 273, 'protein_g': 5.7, 'fat_g': .6, 'carbs_g': 59.2},
            {'name': '鸡肉', 'ratio': .4, 'weight_g': weight * .4, 'calories_kcal': 231, 'protein_g': 43.4, 'fat_g': 5, 'carbs_g': 0},
        ], 'estimated': True,
    })


class NutritionApiTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        root = Path(self.directory.name)
        self.paths = patch.multiple(main, RECORDS_PATH=root / 'records.json', UPLOADS_PATH=root / 'uploads')
        self.paths.start()
        self.model = patch.object(main, '_call_deepseek', new_callable=AsyncMock, return_value=model_response())
        self.call = self.model.start()
        self.client = TestClient(main.app)

    def tearDown(self):
        self.client.close()
        self.model.stop()
        self.paths.stop()
        self.directory.cleanup()

    def upload(self, weight='350', content=None, **extra):
        return self.client.post('/analyze', files={'file': ('餐食.png', content if content is not None else image_bytes(), 'image/png')}, data={'weight_g': weight, **extra})

    def test_full_upload_persist_list_detail_and_original(self):
        response = self.upload(meal_type='dinner', note='  晚餐  ')
        self.assertEqual(response.status_code, 200, response.text)
        report = response.json()
        self.assertEqual(report['total']['calories_kcal'], 504)
        self.assertEqual(report['meal_type'], 'dinner')
        self.assertEqual(report['note'], '晚餐')
        self.assertEqual(report['source']['weight_g'], 350)
        self.assertEqual(report['source']['filename'], '餐食.png')
        self.assertEqual(self.client.get('/reports').json(), [report])
        self.assertEqual(self.client.get('/reports/' + report['id']).json(), report)
        image = self.client.get(report['source']['image_url'])
        self.assertEqual(image.status_code, 200)
        self.assertEqual(image.content, image_bytes())
        self.assertEqual(image.headers['content-type'], 'image/png')
        self.assertEqual(json.loads(main.RECORDS_PATH.read_text(encoding='utf-8')), [report])
        self.call.assert_awaited_once()

    def test_legacy_report_is_preserved(self):
        legacy = {'id': 'legacy', 'foods': [], 'total': {}, 'weight_g': 10}
        main.RECORDS_PATH.write_text(json.dumps([legacy]), encoding='utf-8')
        self.assertEqual(self.upload().status_code, 200)
        self.assertEqual(self.client.get('/reports').json()[0], legacy)
        self.assertEqual(self.client.get('/reports/legacy/image').status_code, 404)

    def test_invalid_weights_and_meal_type_never_call_model(self):
        for weight in ('0', '-1', 'nan', 'inf', 'abc', ''):
            self.assertEqual(self.upload(weight).status_code, 422, weight)
        self.assertEqual(self.upload(meal_type='invalid').status_code, 422)
        self.assertEqual(self.upload(note='x' * 301).status_code, 422)
        self.call.assert_not_awaited()

    def test_invalid_images_never_call_model(self):
        for content in (b'', b'not image', b'\x89PNG\r\n\x1a\nforged', b'x' * (main.MAX_IMAGE_BYTES + 1)):
            self.assertIn(self.upload(content=content).status_code, (400, 413))
        self.call.assert_not_awaited()

    def test_bad_model_json_does_not_save(self):
        for content in ('not json', model_response(100), model_response().replace('0.6', '0.1')):
            self.call.return_value = content
            self.assertEqual(self.upload().status_code, 502)
        self.assertFalse(main.UPLOADS_PATH.exists())
        self.assertEqual(self.client.get('/reports').json(), [])

    def test_provider_failure_does_not_save(self):
        from fastapi import HTTPException
        self.call.side_effect = HTTPException(status_code=504, detail='Nutrition analysis timed out. Please try again')
        self.assertEqual(self.upload().status_code, 504)
        self.assertFalse(main.UPLOADS_PATH.exists())

    def test_write_failure_cleans_up_image(self):
        with patch.object(main, '_append_record', side_effect=OSError('disk failure')):
            self.assertEqual(self.upload().status_code, 500)
        self.assertEqual(list(main.UPLOADS_PATH.iterdir()), [])

    def test_missing_report_and_traversal(self):
        self.assertEqual(self.client.get('/reports/missing').status_code, 404)
        self.assertEqual(self.client.get('/reports/meal_..%5C..%5C.env/image').status_code, 404)

    def test_health_does_not_expose_key(self):
        with patch.dict('os.environ', {'DEEPSEEK_API_KEY': 'private-key'}):
            response = self.client.get('/health')
        self.assertTrue(response.json()['analysis_ready'])
        self.assertNotIn('private-key', response.text)


if __name__ == '__main__':
    unittest.main()
