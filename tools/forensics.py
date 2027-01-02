"""Explicit, offline defensive adapters. Not invoked by the app or bundled into releases.

Install optional dependencies in a dedicated virtual environment. Never use live
memory acquisition, privileged collection, credentials plugins, or unknown rules.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import threading
import time

PLUGINS = ('windows.pslist.PsList', 'windows.dlllist.DllList', 'linux.pslist.PsList')
MAX_OUTPUT = 900_000


def authorized_file(value, limit):
    path = Path(value).expanduser()
    if path.is_symlink() or not path.is_file() or path.stat().st_size > limit:
        raise ValueError('Only a regular, non-symlink file within the size limit is supported.')
    return path.resolve()


def digest(path):
    value = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            value.update(chunk)
    return value.hexdigest()


def bounded_tool(arguments):
    process = subprocess.Popen(arguments, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                               stderr=subprocess.DEVNULL, shell=False)
    output = bytearray()

    def collect():
        while len(output) <= MAX_OUTPUT:
            chunk = process.stdout.read(4096)
            if not chunk:
                return
            output.extend(chunk)

    reader = threading.Thread(target=collect, daemon=True)
    reader.start()
    deadline = time.monotonic() + 90
    try:
        while process.poll() is None:
            if time.monotonic() > deadline or len(output) > MAX_OUTPUT:
                raise ValueError('Offline tool time/output limit exceeded.')
            time.sleep(.05)
        reader.join(timeout=2)
        if process.returncode or len(output) > MAX_OUTPUT or reader.is_alive():
            raise ValueError('Tool unavailable, incompatible image, or bounded analysis failed.')
        return json.loads(output.decode('utf-8'))
    finally:
        if process.poll() is None:
            process.kill()
        process.wait(timeout=5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=('yara', 'volatility'))
    parser.add_argument('file', help='Explicit authorized file or offline memory image')
    parser.add_argument('--authorized', action='store_true', help='Confirm lawful authority and non-explicit input')
    parser.add_argument('--plugin', choices=PLUGINS, default=PLUGINS[0])
    args = parser.parse_args()
    if not args.authorized:
        parser.error('Explicit --authorized confirmation is required.')
    path = authorized_file(args.file, 20 * 1024**3 if args.engine == 'volatility' else 20 * 1024**2)
    before = digest(path)
    if args.engine == 'yara':
        import yara  # Optional dependency; installation is never automatic.
        rule_path = Path(__file__).resolve().parent.parent / 'rules' / 'reviewed.yar'
        rules = yara.compile(source=rule_path.read_text(encoding='utf-8'), includes=False)
        matches = rules.match(data=path.read_bytes(), timeout=20)
        observations = [{'rule': str(m), 'meaning': 'Rule indicator only; not a malware verdict.'} for m in matches[:1000]]
    else:
        result = bounded_tool([sys.executable, '-I', '-m', 'volatility3.cli', '-q', '-f', str(path),
                               '-r', 'json', args.plugin])
        observations = result if isinstance(result, list) else [result]
        if len(observations) > 1000:
            raise ValueError('Observation count exceeds the import limit.')
    after = digest(path)
    if before != after:
        raise ValueError('Input changed during analysis. Results rejected.')
    report = {'format': 'haven-offline-forensics', 'version': 1, 'engine': args.engine,
              'plugin': args.plugin if args.engine == 'volatility' else 'bundled-reviewed-rules',
              'inputSHA256': before, 'observations': observations,
              'scope': 'User-authorized offline observations; no independent verification or credential extraction.'}
    encoded = json.dumps(report, ensure_ascii=False)
    if len(encoded.encode('utf-8')) > MAX_OUTPUT:
        raise ValueError('Report exceeds the import limit.')
    print(encoded)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, ImportError, OSError, subprocess.SubprocessError) as error:
        print('Analysis stopped safely: ' + str(error), file=sys.stderr)
        sys.exit(1)
