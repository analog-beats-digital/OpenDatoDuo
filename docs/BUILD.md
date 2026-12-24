<p align="center"><img src="art/workshop.svg" width="100%" alt="The workshop. Build it yourself from source."></p>

> [!CAUTION]
> Firmware you build yourself is even riskier than the prebuilt image. It could permanently damage your DUO and may void your warranty. It's only for Brains 2.1 boards.

## What's in the workshop

```text
  OpenDatoDuo/
  |-- firmware.patch     every change to Dato's code
  |-- sounds.py          all 30 sounds, made from math
  |-- build.sh           fetch Dato's source, patch, test, compile
  |-- prepare.py         collect the terminal installer's files
  |-- package.sh         optional Mac app, for developers
  |-- firmware/          our image, Dato's original, fingerprints
  |-- helper/            the terminal installer and its tests
  |-- web/               source of the web app and its installer
  `-- docs/
      |-- index.html     the full web app with installer
      |-- play.html      the offline Play Edition
      `-- art/           our creatures, and the script that draws them
```

## Build the firmware

You need Bash, Git, Make, CMake 3.x, a C++ compiler, [uv](https://docs.astral.sh/uv/#installation) and the [Arm GNU Toolchain](https://developer.arm.com/downloads/-/arm-gnu-toolchain-downloads) **12.3.rel1** for `arm-none-eabi`. It's only been built on a Mac.

Point to the toolchain, using the folder where yours is installed:

```sh
export TOOLCHAIN_DIR=/Applications/ArmGNUToolchain/12.3.rel1/arm-none-eabi
```
```sh
bash build.sh out
```

The script downloads a pinned version of Dato's source, applies the patch, makes the sounds, runs seven test suites and compiles `out/OpenDatoDuo-2.1.bin`. Use a new folder name each time.

Compare it with the prebuilt one:

```sh
shasum -a 256 out/OpenDatoDuo-2.1.bin firmware/OpenDatoDuo-2.1.bin
```

They match on our machine. A different computer or compiler package may give a different file.

## Test the installer without a DUO

The web app's installer is `web/installer.js`. `web/fake_duo.js` is a pretend DUO: load it before the page in a browser test, and set `fake.mode` to choose what goes wrong. `web/test_browser.cjs` covers the Mac flow and `web/test_windows.cjs` covers Windows. Both need `playwright-core` and Dato's USB loader file.

The terminal installer has its own tests. After [getting the files](TERMINAL.md#get-the-files):

```sh
.venv/bin/python helper/test_installer.py
```

These tests use a pretend DUO and never touch USB.

## Share the Play Edition

From the repository root, run the following to build the offline player with its synthesized sounds. This path skips the firmware toolchain and the USB loader.

```sh
uv run --no-project --with numpy==2.2.6 python web/package_play.py out/play
```

Open `out/play/play.html` or share `out/play/OpenDatoDuo-Play.zip`. The ZIP includes instructions, a printable song chart and the MIT license. For a static website, serve the player as `index.html` in a separate directory. No backend is needed.

## Test the browser app

The test reads both generated pages in `docs/`. Install `playwright-core` in a temporary directory and point `CHROME_PATH` at Chrome. For example, on a Mac use the following commands.

```sh
testdir=$(mktemp -d)
npm install --prefix "$testdir" playwright-core
export NODE_PATH="$testdir/node_modules"
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node web/test_browser.cjs
node web/test_browser.cjs out/source/tools/updater/data/ivt_flashloader.bin
```

The first run tests the player and a failed loader download. The second uses a local copy of the matching loader to test install, restore, corrupted readback and rescue on the simulated DUO. The test replaces the browser device APIs before opening the full page. It does not test physical hardware.

## Change the sounds

Edit `sounds.py`, then build into a new folder. To hear it in the web app:

```sh
python3 web/render.py out/source docs/index.html
python3 web/render.py out/source docs/play.html --play-only
```

The renderer checks the notes in `docs/SONGBOOK.md` against the printable chart in `docs/art/make_art.py`. Edit tempo values in beats the zero-based voice choices and the milliseconds per beat in `web/lessons.json`.

**The installer only accepts the exact released image.** That's deliberate. If you publish your own version, give it a new version and commit ID in `build.sh`, and update both the IDs and the fingerprint in `helper/device.py`. Don't switch the checks off, especially the board and serial number checks.

## Redraw the art

Each sprite in `docs/art/make_art.py` is typed text, one letter per pixel. Change some letters and run:

```sh
python3 docs/art/make_art.py
```

The web app's pixel font comes from the same letters. After changing one, run `make_font.py` in the same folder. The command is at the top of that file.

## House rules

- Only share sounds and art you made or have permission to share. No game rips, please.
- Keep the license notices in [THIRD_PARTY.md](../THIRD_PARTY.md) with any firmware image you share.
