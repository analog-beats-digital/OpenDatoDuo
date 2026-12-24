#!/bin/bash
# Run in a fresh output directory. DATO_SOURCE optionally points to a local clone.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
dest=${1:?supply empty output directory}
mkdir -p "$dest"; cd "$dest"
dest=$PWD
test ! -e source || { echo "Choose a new output directory"; exit 1; }
rev=d5abf45c9bf540929cb42a3cc8c134bbf2858235
if [[ -z "${DATO_SOURCE:-}" ]]; then
  git clone https://github.com/datomusic/duo-imxrt.git upstream
  git -C upstream checkout --detach "$rev"
  git -C upstream submodule update --init
  DATO_SOURCE=$dest/upstream
fi
mkdir source
git -C "$DATO_SOURCE" archive "$rev" | tar -xf - -C source
for mod in tinyusb Arduino-USBMIDI MIDI; do
  path=brains2/libraries/$mod
  hash=$(git -C "$DATO_SOURCE" rev-parse "$rev:$path")
  mkdir -p "source/$path"
  git -C "$DATO_SOURCE/$path" archive "$hash" | tar -xf - -C "source/$path"
done
cd source
GIT_CEILING_DIRECTORIES="$dest" git apply --no-index "$here/firmware.patch"
cat >brains2/cmake/add_git_defines.cmake <<'CMAKE'
add_definitions("-DGIT_BRANCH=\"opendatoduo\"")
add_definitions("-DGIT_HASH=\"od010a5\"")
add_definitions("-DGIT_TAG=\"0.1.0-alpha.5\"")
CMAKE
uv run --no-project --with numpy==2.2.6 python "$here/sounds.py" .
cmake -S shared/duo/test -B tests
cmake --build tests -j 3
ctest --test-dir tests --output-on-failure
cd brains2/apps
../scripts/build.sh duo
cp duo/build/flexspi_nor_release/duo_firmware.bin "$dest/OpenDatoDuo-2.1.bin"
