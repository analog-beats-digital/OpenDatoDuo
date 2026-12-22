<p align="center"><img src="docs/art/hero.svg" width="100%" alt="OpenDatoDuo. Eight voices, one DUO. A pixel forest with a frog, an ocarina and a cat."></p>

**OpenDatoDuo** is a homemade firmware hack for the [Dato DUO](https://dato.mu) synthesizer. It turns the eight step buttons into a voice picker, so one small synth can be an ocarina, a harp, a flute, a choir of frogs or a piano made of cats.

It is free, it is silly, and it is not an official Dato product. **[Download OpenDatoDuo.html](https://github.com/analog-beats-digital/OpenDatoDuo/releases/download/v0.1.0-alpha.3/OpenDatoDuo.html)** and open it in Chrome or Edge. That one file plays all eight voices on any computer, with no DUO needed. It also has the experimental installer for a Mac or Windows PC.

<p align="center"><img src="docs/art/warning.svg" width="100%" alt="It's dangerous to flash alone! Unofficial, barely tested, unsupported. It could damage your DUO for good. It may void your warranty. Brains 2.1 only, serial 5000 or higher, never downgrade from 2.4.0."></p>

> [!CAUTION]
> **Replacing firmware can permanently damage your DUO.** OpenDatoDuo is experimental. It is not made, tested, approved or supported by Dato, and installing it may void your warranty. This firmware has been installed and played on **one real DUO**, and nobody has tried it on a second one. **Restoring Dato's firmware and installing from Windows are untested on a real DUO** and might not work. You use it entirely at your own risk. If you can't afford to lose the instrument, play the [browser version](#play-it-right-now) instead. [Read the full disclaimer](DISCLAIMER.md).

> [!IMPORTANT]
> **Only for Brains 2.1 units with serial number 5000 or higher, running Dato 2.3.0-rc1.** If your DUO runs 2.4.0 or newer, it may have different hardware. Don't install this, and don't downgrade to get around the check. [See why](docs/INSTALL.md#level-0-can-your-duo-take-this-update).

<p align="center"><img src="docs/art/voices.svg" width="100%" alt="Voice select screen with the eight voices"></p>

| Step | Voice | Keys | Left pad | Right pad | Try this |
| :-: | --- | --- | --- | --- | --- |
| 🟠 1 | **Original DUO** | Factory | Kick | Hi-hat | The synth you already love |
| 🔵 2 | **Ocarina** | D, five + five | Boom | Chirp | Hold a note and bend it with Detune |
| 🟣 3 | **Crystal Harp** | D, five + five | Sparkle | Chime | Detune for deep or sparkling harps |
| 🔴 4 | **Arcade** | A minor | Blast | Coin | Push Wave up for a robot |
| 🟢 5 | **Frog Choir** | D, five + five | Bullfrog | Cricket | Detune adds a second frog |
| 🩵 6 | **Woodland Flute** | D, five + five | Wood block | Bird | Detune adds a second flute |
| 🟡 7 | **Cathedral** | D Dorian | Bell | Gong | Detune fades choir into strings |
| 🩷 8 | **Cat Piano** | C pentatonic | Purr | Hiss | Low keys cat, high keys kitten |

## Play it right now

Download [**play.html**](https://github.com/analog-beats-digital/OpenDatoDuo/releases/download/v0.1.0-alpha.3/play.html) for the free, offline **Play Edition**. It contains all eight browser voices, the interactive songbook and Loop lab. There is no installer or firmware in this file. It makes no network requests. The browser approximates the instrument's sound.

- **Play** with the colored keys or `A S D F G H J K L ;`. Try `Z` and `X` for the two pads.
- **Sliders** Wave, Freq, Release, Detune and Res change the sound while you hold a key. Double-click one to center it.
- **Songs** lets you listen at your own speed. Follow the highlighted keys to earn a star. Tap any numbered note to practice from there. Songs with arrows show when to slide Detune or Wave.
- **Make your own song** records what you play, or lets you tap it in. Play it back with the same colored keys.
- **Guide** has Bend school, six short lessons in bending and vibrato.
- **Edit loop** takes you to eight steps. Choose Clear, enter eight keys or rests, then add the left and right pads with L and R. Change voices while the loop plays.
- **Share or load a loop** lets you exchange patterns as text. Try the Frog Choir code `OD1-5-120-13435431-10002000`. Undo brings your previous pattern back.

The latest loop, your stars and your own songs are saved in this browser if it allows storage. Keep a copy of your loop code before moving the file or clearing browser data. Browser songs and loops stay separate from a physical DUO.

The [**full app**](https://github.com/analog-beats-digital/OpenDatoDuo/releases/download/v0.1.0-alpha.3/OpenDatoDuo.html) also includes the experimental installer for Chrome or Edge on a Mac or Windows PC. [Read the hardware requirements and risks first](docs/INSTALL.md).

## Pick your path

<p align="center"><img src="docs/art/quest.svg" width="100%" alt="Quest map: read the warning, check your DUO, connect one USB cable, install, play the frogs"></p>

| | Scroll | What's inside |
| :-: | --- | --- |
| 📜 | [**Disclaimer**](DISCLAIMER.md) | Read this first. Really. |
| 🗝️ | [**Install**](docs/INSTALL.md) | Which DUOs can take it, and every step |
| 🐸 | [**How to play**](docs/PLAY.md) | Switching voices, knobs, pads, secrets |
| 🎵 | [**Songbook**](docs/SONGBOOK.md) | 15 color-coded tunes, with slide marks for the Ocarina |
| ❤️ | [**Continue?**](docs/RESCUE.md) | An update stopped, or you want help getting back |
| ⚒️ | [**The Forge**](docs/BUILD.md) | Build it from source, change the sounds |

## What has and hasn't been tested

```text
 [x] Builds from Dato's public source to the exact same file twice
 [x] 6 of 6 automated test suites pass on a computer
 [x] A sibling build, same playing code but a different sound
     bank, runs on one Brains 2.1 DUO
 [x] The web app installs, restores and rescues a pretend DUO, and
     stops safely when something goes wrong
 [x] It refuses low serial numbers, newer boards and unticked warnings
 [x] It sends the same USB messages as NXP's own tool
 [x] The web app installed an earlier version, 0.1.0-alpha.1,
     on one real Brains 2.1 DUO from a Mac, and it plays
 [x] This exact image, 0.1.0-alpha.3, is installed on that same
     DUO, and the Ocarina's pitch bend plays
 [ ] The web app restoring or rescuing a real DUO
 [ ] The terminal installer on a real DUO
 [ ] More than one DUO
 [ ] Installing from Windows on a real DUO (pretend DUO only)
 [ ] Linux
```

If you're brave enough to tick one of those boxes, please [open an issue](https://github.com/analog-beats-digital/OpenDatoDuo/issues) and say how it went. Leave your serial number out.

## Credits

Built on [Dato's DUO firmware](https://github.com/datomusic/duo-imxrt), which Dato generously shares under the MIT license. OpenDatoDuo is [MIT](LICENSE) too. The firmware image also contains other people's open source work, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

Every sound is made from math in [`sounds.py`](sounds.py), and every picture is typed out in [`make_art.py`](docs/art/make_art.py). There are no game recordings or game artwork here. It's a love letter to 8-bit adventures, with no connection to Nintendo or Dato.

```text
        *           .              *
   .        @..@          .                 .
           (----)      ribbit.      /\_/\
    *     ( >__< )                 ( o.o )   *
          ^^ ~~ ^^      .           > ^ <   meow.
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
          T H A N K S   F O R   P L A Y I N G
```
