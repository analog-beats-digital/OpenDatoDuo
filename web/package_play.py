"""Build the offline Play Edition and its distribution ZIP without a firmware build."""
import argparse
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, help='Destination directory')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
dest = args.output / 'play.html'
with tempfile.TemporaryDirectory() as folder:
    temp = Path(folder)
    (temp / 'brains2/apps/duo').mkdir(parents=True)
    subprocess.run([sys.executable, root / 'sounds.py', temp], check=True)
    page = temp / 'play.html'
    subprocess.run([sys.executable, root / 'web/render.py', temp, page, '--play-only'], check=True)
    html = page.read_text()
    for token in ('navigator.usb', 'navigator.hid', 'requestMIDIAccess', 'fetch(', 'data-tab="install"',
                  '"sha256"', '__TUNES__', '/Users/', str(root)):
        if token in html:
            raise ValueError(f'Unexpected content in Play Edition: {token}')
    dest.write_bytes(page.read_bytes())

archive = args.output / 'OpenDatoDuo-Play.zip'
with zipfile.ZipFile(archive, 'w') as output:
    for name, path in [
        ('play.html', dest),
        ('START-HERE.txt', root / 'web/PLAY.txt'),
        ('Songbook.svg', root / 'docs/art/songbook.svg'),
        ('LICENSE.txt', root / 'LICENSE'),
    ]:
        info = zipfile.ZipInfo(name)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        output.writestr(info, path.read_bytes(), zipfile.ZIP_DEFLATED, compresslevel=9)
print(dest, archive, sep='\n')
