#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PYINSTALLER_CONFIG_DIR="$PWD/build/pyi"
out="$PWD/build/pkg"
venv=${OPENDATODUO_VENV:-"$PWD/.venv"}
"$venv/bin/pyinstaller" --noconfirm --clean --windowed --exclude-module crcmod._crcfunext --icon "$PWD/web/OpenDatoDuo.icns" --onedir --name OpenDatoDuo --specpath "$out" --distpath "$out/dist" --workpath "$out/work" --add-data "$PWD/helper/data:data" --add-binary "$venv/lib/python3.12/site-packages/libusbsio/bin/osx_$(uname -m)/libusbsio.dylib:libusbsio/bin/osx_$(uname -m)" --collect-data spsdk --collect-all libusb_package --copy-metadata spsdk --hidden-import usb.backend.libusb1 --hidden-import spsdk.sdp.interfaces.usb --hidden-import spsdk.mboot.interfaces.usb --osx-bundle-identifier org.opendatoduo.local "$PWD/helper/app.py"
