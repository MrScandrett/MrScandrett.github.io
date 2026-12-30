"""Run with python3 -B tests/versioning.py from the Studio directory."""
import plistlib
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import version


class VersionTests(unittest.TestCase):
    def test_order(self):
        previous = {'version': '0.2.9', 'digest': 'A'}
        self.assertEqual(version.allocate('0.2.0', ['0.2.8'], previous, 'A'), '0.2.9')
        self.assertEqual(version.allocate('0.2.0', ['0.2.8'], previous, 'B'), '0.2.10')
        self.assertEqual(version.allocate('0.2.0', ['0.2.9'], previous, 'A'), '0.2.10')
        self.assertEqual(version.allocate('0.2.0', ['0.10.0'], previous, 'A'), '0.10.1')
        self.assertEqual(version.allocate('1.0.0', [], previous, 'A'), '1.0.0')
        self.assertEqual(version.allocate('0.2.0', [], None, 'A'), '0.2.0')
        with self.assertRaises(ValueError):
            version.allocate('0.2.0', ['x'], None, 'A')

    def test_bundle(self):
        with tempfile.TemporaryDirectory() as folder:
            cache = Path(folder)
            app = cache / 'Studio.app'
            plist = app / 'Contents/Info.plist'
            plist.parent.mkdir(parents=True)
            plist.write_bytes(plistlib.dumps({'CFBundleIdentifier': version.APP_ID, 'ClassroomUpdateID': 'music-lab-studio'}))
            with self.assertRaises(RuntimeError):
                version.stamp(app, cache, 'stale')
            digest = version.fingerprint()
            version.stamp(app, cache, digest)
            first = plist.read_bytes()
            version.stamp(app, cache, digest)
            self.assertEqual(plist.read_bytes(), first)
            info = version.bundle(plist)
            self.assertEqual(info['StudioSourceID'], digest)
            self.assertEqual(info['CFBundleShortVersionString'], info['CFBundleVersion'])
            self.assertEqual(info['ClassroomUpdateID'], 'music-lab-studio')


if __name__ == '__main__':
    unittest.main()
