# Third-party work

`firmware/OpenDatoDuo-2.1.bin` is compiled from Dato's firmware plus `firmware.patch`. `firmware/dato-2.3.0-rc1.bin` is Dato's own unmodified [2.3.0-rc1 release](https://github.com/datomusic/duo-imxrt/releases/tag/2.3.0-rc1), kept here so the installer can put it back. The web app, `docs/index.html`, carries a copy of both. They contain work from the projects below. Their notices are in [`licenses/`](licenses), and `docs/index.html` carries them all at the top of its source.

| Project | License | Notice |
| --- | --- | --- |
| [Dato DUO firmware](https://github.com/datomusic/duo-imxrt) | MIT | [text](LICENSE) |
| [Teensy Audio Library](https://github.com/PaulStoffregen/Audio) | MIT, with funding notice | [text](licenses/Teensy_Audio-MIT.txt) |
| [Arduino core for i.MX RT](https://github.com/Seeed-Studio/ArduinoCore-imxrt), Seeed parts | MIT | [text](licenses/Seeed_ArduinoCore-MIT.txt) |
| Arduino core, Arduino parts | LGPL 2.1 or later | [text](licenses/LGPL-2.1.txt) |
| Keypad library, Mark Stanley and Alexander Brevig | LGPL 2.1 | [text](licenses/LGPL-2.1.txt) |
| [TinyUSB](https://github.com/hathach/tinyusb) | MIT | [text](licenses/tinyusb-MIT.txt) |
| [Arduino MIDI Library](https://github.com/FortySevenEffects/arduino_midi_library) | MIT | [text](licenses/arduino_midi_library-MIT.txt) |
| [Arduino-USBMIDI](https://github.com/lathoub/Arduino-USBMIDI) | MIT | [text](licenses/Arduino-USBMIDI-MIT.txt) |
| [FastLED](https://github.com/FastLED/FastLED) color code | MIT | [text](licenses/FastLED-MIT.txt) |
| Note stack, Olivier Gillet | MIT | [text](licenses/note_stack-MIT.txt) |
| NXP and Freescale MCUXpresso SDK | BSD 3-Clause | [text](licenses/NXP_SDK-BSD-3-Clause.txt) |
| Arm CMSIS | Apache 2.0 | [text](licenses/CMSIS-Apache-2.0.txt) |

The LED driver is Dato's C++ port of [ws2812-flexio](https://github.com/Finomnis/ws2812-flexio) by Finomnis.

**Rebuilding with changed LGPL parts:** the source is Dato's repository at commit `d5abf45c9bf540929cb42a3cc8c134bbf2858235` with its submodules, plus the patch and scripts here. [`build.sh`](build.sh) fetches and compiles all of it, so you can change those libraries and relink the firmware.

## Not included here

- The USB loader. The installers download it from Dato's repository.
- The installer's Python packages, including [NXP SPSDK](https://github.com/nxp-mcuxpresso/spsdk), [python-rtmidi](https://github.com/SpotlightKid/python-rtmidi) and PyUSB. uv downloads them, and each keeps its own license. Check those licenses before you share a packaged app made with `package.sh`.
- Any game audio, artwork or music.
