"""Stamp a Music Lab build before signing it. The cache is shared by local and Universal builds."""
import fcntl
import hashlib
import json
import os
import plistlib
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP_ID = 'org.classroomos.musiclabstudio'


def parse(value):
    if not isinstance(value, str) or not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', value):
        raise ValueError(f'Invalid Studio version {value!r}')
    return tuple(map(int, value.split('.')))


def allocate(floor, published, previous, digest):
    # A rebuild of the same inputs can reuse an unpublished version.
    highest = max([parse(v) for v in published] + [(0, 0, 0)])
    if previous and previous.get('digest') == digest:
        old = parse(previous['version'])
        if old >= parse(floor) and old > highest:
            return previous['version']
    if previous:
        highest = max(highest, parse(previous['version']))
    major, minor, patch = highest
    return '.'.join(map(str, max(parse(floor), (major, minor, patch+1))))


def fingerprint():
    h = hashlib.sha256()
    shared = ROOT.parent / 'shared'
    files = [ROOT / x for x in ['CMakeLists.txt', 'icon.png', 'build.sh', 'tools/version.py']]
    files += [shared / x for x in ['AppUpdater.swift', 'stamp.sh', 'update-key.pub']]
    files += [p for p in (ROOT / 'src').rglob('*') if p.is_file() and not p.name.startswith('.')]
    for p in sorted(files):
        if p.name == 'update-key.pub' and not p.exists():
            continue
        h.update(str(p.relative_to(ROOT.parent)).encode() + b'\0')
        h.update(hashlib.sha256(p.read_bytes()).digest())
    return h.hexdigest()


def bundle(path):
    if path.is_file():
        with path.open('rb') as stream:
            info = plistlib.load(stream)
        if info.get('CFBundleIdentifier') == APP_ID:
            return info
    return {}


def stamp(app, cache, digest):
    if digest != fingerprint():
        raise RuntimeError('Studio source changed during compilation. Rebuild to stamp a consistent version.')
    floor = re.search(r'project\(MusicLabStudio VERSION ([0-9.]+)', (ROOT / 'CMakeLists.txt').read_text())[1]
    versions = []
    feed = ROOT.parents[1] / 'downloads/app-updates.json'
    if feed.exists():
        entry = json.loads(json.loads(feed.read_text())['payload'])['apps']['music-lab-studio']
        versions.append(entry['version'])
    if (ROOT.parents[1] / '.git').exists():
        tags = subprocess.check_output(['git', '-C', str(ROOT), 'tag', '--list', 'music-lab-studio-v*'], text=True)
        versions += re.findall(r'^music-lab-studio-v([0-9]+\.[0-9]+\.[0-9]+)$', tags, re.M)
    plist = app / 'Contents/Info.plist'
    info = bundle(plist)
    if not info:
        raise RuntimeError('Expected the Music Lab Studio bundle')
    state = cache / 'studio-version.json'
    with (cache / 'studio-version.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        previous = json.loads(state.read_text()) if state.exists() else None
        installed = [bundle(folder / 'Music Lab Studio.app/Contents/Info.plist')
                     for folder in [Path.home() / 'Applications', Path('/Applications')]]
        known = [previous] if previous else []
        for item in installed:
            if item:
                known.append(dict(version=item['CFBundleShortVersionString'], digest=item.get('StudioSourceID')))
        last = max(known, key=lambda x: parse(x['version']), default=None)
        version = allocate(floor, versions, last, digest)
        info.update(CFBundleVersion=version, CFBundleShortVersionString=version, StudioSourceID=digest)
        plist.write_bytes(plistlib.dumps(info))
        temp = state.with_suffix('.new')
        temp.write_text(json.dumps(dict(version=version, digest=digest)) + '\n')
        os.replace(temp, state)
    print(f'Music Lab Studio {version} | source {digest[:12]}')


if __name__ == '__main__':
    if sys.argv[1:] == ['--fingerprint']:
        print(fingerprint())
    else:
        stamp(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
