<p align="center"><img src="art/play.svg" width="100%" alt="How to play. Pick a color, press a key, be a frog."></p>

> [!NOTE]
> This page is for a DUO that already has OpenDatoDuo on it. Installing it could permanently damage your DUO and may void your warranty, so read the [disclaimer](../DISCLAIMER.md) and [hardware checks](INSTALL.md) first. You can try every voice safely in the [browser version](../README.md#play-it-right-now).

## Switch voices

<p align="center"><img src="art/select.svg" width="100%" alt="Instrument select. 1: hold both red arrow buttons for 2 seconds. 2: let go when the ring lights up. 3: tap any ring button within 10 seconds."></p>

1. **Hold both red arrow buttons** at the same time for 2 seconds. They're the ones that change the pitch.
2. **Let go** when the eight buttons in the ring light up in eight colors.
3. **Tap a ring button** within 10 seconds to pick its voice. It changes when you let go. Voice 1 is just right of the top, and the numbers go clockwise.

You'll hear a short preview. If you change your mind, wait ten seconds and the menu closes. Your loop keeps playing and keeps its notes. Only the keys you press next use the new voice's scale.

<p align="center"><img src="art/voices.svg" width="100%" alt="Meet the band. 1 Pip, original DUO. 2 Toot, ocarina. 3 Glimmer, crystal harp. 4 Bleep, arcade. 5 Burple, frog choir. 6 Fwee, woodland flute. 7 Dongle, cathedral. 8 Mewzak, cat piano."></p>

## Duet mode

The loop keeps one voice while your keys play another.

<p align="center"><img src="art/duet.svg" width="720" alt="Duet mode in four steps. 1: play a loop. 2: hold both red arrows for 2 seconds, then let go. 3: hold a color for 1 second. 4: solo. The loop keeps its voice."></p>

**No loop yet?** With the loop stopped, each key you play fills a step.

**Back to one voice?** Do step 2 again, then **tap** any color. Repeat steps 2 and 3 to change your voice.

Nothing you play in a duet is recorded. To try one without a DUO, press **Start a duet** in the web app.

| | The loop | You |
| --- | --- | --- |
| **Lights** | The ring turns its color | The play button turns yours |
| **Controls** | Step buttons mute and unmute. Tempo and Length follow it | All ten keys, both pads, Wave, Freq, Release, Detune and Res |
| **Sound** | Keeps the slider, Glide and Accent settings you left it with | Changes as you play |
| **Pitch** | Holds the pitch it had when the duet began | The red arrows move only your keys |

Volume, Delay and Crush change both. When the duet ends, your keys go back to the loop's pitch.

- **Original DUO** uses different notes from the other voices. In a duet with one of them, it plays one semitone lower so they fit. Your steps aren't changed, and it goes back up when the duet ends.
- **Over MIDI**, both voices send on the same channel. A keyboard plugged into the DUO plays your voice, not the loop's.
- **After switching off**, the DUO starts with one voice, the loop's.

## Lock mode

Tap an Ocarina key and the note rings until you tap it again. Your hands are free to bend it with Detune. It's good for slow songs and for small hands.

<p align="center"><img src="art/lock.svg" width="720" alt="Lock mode in four steps. 1: hold both red arrows for 2 seconds, then let go. 2: tap blue, or in a duet hold it for 1 second. 3: tap a key and it rings on. 4: slide Detune to bend it."></p>

- **A short way to remember it:** tap a color to change everything, hold it to change only your keys. Picking blue again when you already have it turns lock on or off.
- **Move the note:** tap another key. The red arrows shift it too.
- **Lights:** with lock on, the keys go dim and the ringing one stays bright.
- **With one voice**, lock waits while the loop plays, because they share that voice. Pressing play ends the ringing note. In a duet, both go on together.
- **Turn it off** the same way, or pick another voice.

Lock works on the Ocarina, on a real DUO. The web app doesn't have it.

## Start here

Put every knob and slider in the middle and turn the volume low. Then:

| Voice | Do this |
| --- | --- |
| 🔵 **Ocarina** | Hold a key. The vibrato arrives late, like a real player's. Now slide Detune to bend it, and come back to the middle to be in tune. |
| 🟣 **Crystal Harp** | Bounce between keys 1 and 5. Move Detune for a deep harp or a sparkling one. |
| 🔴 **Arcade** | Slide Wave past two thirds and a robot takes over. |
| 🟢 **Frog Choir** | Tap short notes. Push Wave up for slow, creaky croaks, or down for smooth peeps. Raise Release and they keep croaking. Add delay for a whole pond. |
| 🩵 **Woodland Flute** | Hold long notes and push Wave for a breathy growl. Detune adds a second flute. |
| 🟡 **Cathedral** | Hold a key and let it swell. Raise Release for a huge hall. |
| 🩷 **Cat Piano** | Go from low to high to turn a cat into a kitten. Raise Release and it won't stop meowing. |

## What the sliders do

On voices 2 to 8, the middle is home. Each slider goes somewhere different to the left and to the right. The original DUO sound works as it always has.

| Slider | Down | Middle | Up |
| --- | --- | --- | --- |
| **Wave** | Flutter, purr and tremble. Frogs peep | Home | Growl. The winds get breathy, and frogs creak |
| **Freq** | Dark and muffled | Home | Bright and sharp |
| **Release** | Stops dead | Home | A tail of up to 3 seconds. Frogs and cats keep calling |
| **Detune** | A deep partner, an octave down | Home | A wide shimmer. Harps and frogs bring their second player forward |
| **Res** | Short plucks | Home | A singing sweep |

**The Ocarina has its own rules.** Detune bends the note, up to two semitones each way. A slider doesn't spring back, so the whole middle is in tune, and there's a small flat spot one semitone up and one down. Wave adds vibrato on the way down and breath on the way up.

```text
 DETUNE ON THE OCARINA
 -2    -1   IN TUNE   +1    +2
  |----[=]--[=====]--[=]----|
 low          home        high
```

Practice this in **Guide**, under **Bend school**, in the app.

Arcade is the odd one out. Its Wave slider thins the pulse and then brings in the robot.

## The pads have five pitches each

```text
 LEFT EDGE           RIGHT EDGE
 +-----+----+---+----+-----+
 | -12 | -5 | 0 | +7 | +12 |
 +-----+----+---+----+-----+
  BIG FROG ....... tiny frog
```

The numbers are semitones. This works on voices 2 to 8. If a pad feels backwards on your DUO, please [open an issue](https://github.com/analog-beats-digital/OpenDatoDuo/issues). The right pad's direction was set by feel on a single unit.

## Put your own sounds on the pads

Open the web app's **Sounds** tab to swap the two pads of any voice for noises of your own. Pick the voice, then choose an audio file or record one, then trim it to 1.5 seconds or less. It plays on the page right away. To hear it on the DUO, install again from the **Install** tab. That replaces the whole firmware, with the same risks as the first time. It has worked on one real DUO, with 0.1.0-alpha.7. Any pad you leave alone keeps its standard sound.

Please only use sounds you made or have permission to use. They stay in your browser and nothing is uploaded.

## Same fingers, new creature

Ocarina, Crystal Harp, Frog Choir and Woodland Flute share the same keys, so a tune you learn on one works on all four. The first five keys play D, F, A, B and high D. More tunes are in the [songbook](SONGBOOK.md).

## Secrets

Hold a step button **while switching on**, then let go during the light show:

| Hold | You get |
| :-: | --- |
| 1 | Ocarina |
| 2 | Original synth in D Dorian |
| 3 | Original synth in C whole tone, for instant dream sequences |
| 4 | Crystal Harp |
| 5 | Arcade |

The DUO remembers your last voice when you use the power button. It may forget if you unplug it.
