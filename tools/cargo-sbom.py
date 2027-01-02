"""Emit a lockfile-wide CycloneDX inventory, including build/all-platform dependencies."""
import datetime
import json
from pathlib import Path
import tomllib
import uuid

root = Path(__file__).resolve().parent.parent
lock = tomllib.loads((root / 'Cargo.lock').read_text(encoding='utf-8'))
components = []
for package in lock['package']:
    reference = f"pkg:cargo/{package['name']}@{package['version']}"
    component = {'type': 'library', 'bom-ref': reference, 'name': package['name'],
                 'version': package['version'], 'purl': reference}
    if 'checksum' in package:
        component['hashes'] = [{'alg': 'SHA-256', 'content': package['checksum']}]
    components.append(component)
print(json.dumps({'bomFormat': 'CycloneDX', 'specVersion': '1.6',
                  'serialNumber': 'urn:uuid:' + str(uuid.uuid4()), 'version': 1,
                  'metadata': {'timestamp': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                               'component': {'type': 'application', 'name': 'Haven Shield', 'version': '0.2.0'},
                               'properties': [{'name': 'haven:scope', 'value': 'Cargo.lock inventory, all platforms and build dependencies; not binary-specific reachability'}]},
                  'components': components}, indent=2))
