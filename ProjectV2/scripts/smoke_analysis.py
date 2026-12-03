"""End-to-end check using the real configured model, without changing user records.

python scripts/smoke_analysis.py --image <path> --weight 350
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
import main

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--image', required=True, type=Path)
parser.add_argument('--weight', type=float, default=350)
args = parser.parse_args()

with tempfile.TemporaryDirectory() as temporary:
    root = Path(temporary)
    with patch.multiple(main, RECORDS_PATH=root / 'records.json', UPLOADS_PATH=root / 'uploads'), TestClient(main.app) as client:
        response = client.post('/analyze', files={'file': (args.image.name, args.image.read_bytes(), 'application/octet-stream')}, data={'weight_g': args.weight, 'meal_type': 'lunch', 'note': '真实模型联调测试（临时记录）'})
        if response.status_code != 200:
            print(json.dumps({'status': response.status_code, 'error': response.json()}, ensure_ascii=False))
            sys.exit(1)
        report = response.json()
        assert client.get('/reports').json() == [report]
        assert client.get('/reports/' + report['id']).json() == report
        image = client.get(report['source']['image_url'])
        assert image.status_code == 200 and image.content == args.image.read_bytes()
        print(json.dumps({'status': 'passed', 'weight_g': report['weight_g'], 'foods': [food['name'] for food in report['foods']], 'total': report['total'], 'original_image': 'byte-for-byte verified', 'persistence': 'list + detail verified in temporary storage'}, ensure_ascii=False, indent=2))
