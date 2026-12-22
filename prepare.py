"""Gather the three verified files and the page that the installer needs.

    python prepare.py          use the prebuilt image in firmware/
    python prepare.py OUT      use an image you built with: bash build.sh OUT

The USB loader is downloaded from Dato's own repository.
Nothing here talks to a DUO. A file with an unexpected hash stops the script.
"""
from pathlib import Path
import hashlib, subprocess, sys, urllib.request
from helper.device import IMAGES, files

LOADER = ('https://raw.githubusercontent.com/datomusic/duo-imxrt/'
          'd5abf45c9bf540929cb42a3cc8c134bbf2858235/tools/updater/data/ivt_flashloader.bin')

root = Path(__file__).resolve().parent
out = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
folder = root/'helper/data'
folder.mkdir(parents=True, exist_ok=True)

def download(url):
    with urllib.request.urlopen(url, timeout=45) as r:
        return r.read()

for kind, (name, digest, _) in IMAGES.items():
    if kind == 'install':
        data = ((out or root/'firmware')/name).read_bytes()
    else:
        data = download(LOADER) if kind == 'loader' else (root/'firmware/dato-2.3.0-rc1.bin').read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit('Unexpected hash for '+name+'. Stopped. Do not install it.')
    (folder/name).write_bytes(data)
    print('verified', name)
files(folder)
if out:
    subprocess.run([sys.executable, root/'web/render.py', out/'source', folder/'index.html', out/'OpenDatoDuo-2.1.bin'], check=True)
else:
    (folder/'index.html').write_bytes((root/'docs/index.html').read_bytes())
print('Ready. Nothing has been written to a DUO.')
