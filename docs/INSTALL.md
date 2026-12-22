<p align="center"><img src="art/install.svg" width="100%" alt="Install. Slow is smooth, smooth is not bricked."></p>

> [!CAUTION]
> **This can permanently damage your DUO and may void your warranty.** This version isn't confirmed on a real DUO. The web app installed an earlier one on one DUO, from a Mac. Installing from Windows and restoring haven't been tested on a real DUO, and might not work. Dato doesn't support this. Read the [disclaimer](../DISCLAIMER.md) first.

## Level 0: Can your DUO take this update?

```text
   +----------------------------------------------------------+
   |  STOP if any answer is "no" or "I'm not sure".           |
   |                                                          |
   |  [ ] The serial number on my DUO is 5000 or higher       |
   |  [ ] It has a Brains 2.1 board                           |
   |  [ ] It runs Dato 2.3.0-rc1 right now                    |
   |  [ ] As far as I know, it has never run 2.4.0 or newer   |
   |  [ ] Its speaker works with the headphone jack empty     |
   |  [ ] I can live with it if this DUO never works again    |
   +----------------------------------------------------------+
```

| Check | Needed | Who checks it |
| --- | --- | --- |
| Printed serial number | 5000 or higher | **You** type it in. The web app refuses a lower number. |
| Board | Brains 2.1 | **Both.** The installer reads the name the DUO reports, and you confirm the real hardware. |
| Firmware | Dato 2.3.0-rc1 | The installer reads it and refuses anything else. |

### Why the installer can't do this alone

The DUO doesn't report its printed serial number over USB. The board name it does report is **written into the firmware, not read from the hardware**. The wrong firmware on a board makes that name wrong too.

That matters because Dato's notes say Brains 2.2 and 2.3 can have a different speaker amp, with its on/off signal the other way around. Dato made [2.4.0](https://github.com/datomusic/duo-imxrt/releases/tag/2.4.0) to support those boards. OpenDatoDuo and 2.3.0-rc1 are for Brains 2.1 and don't have that support.

> [!CAUTION]
> **If your DUO runs 2.4.0 or newer, stop here. Don't downgrade it to get past the check.** A Brains 2.2 or 2.3 unit would then claim to be a 2.1, and the installer couldn't tell the difference.

A serial number of 5000 or higher comes from [Dato's 2.3.0-rc1 notes](https://github.com/datomusic/duo-imxrt/releases/tag/2.3.0-rc1). It's a minimum, not proof. We don't know which serial numbers have newer boards. If you're not sure which board you have, ask Dato before you do anything, or stay with the [browser version](../README.md#play-it-right-now).

## Level 1: Pack your bag

- A **Mac** or **Windows PC** with [Chrome](https://www.google.com/chrome/) or [Edge](https://www.microsoft.com/edge). Safari and Firefox can play the voices, but they can't talk to a DUO. Windows installing is new and hasn't been tested on a real DUO. Linux, phones and tablets aren't ready.
- A USB **data** cable. Many charging cables don't carry data.
- An internet connection, for one small download from Dato's GitHub page.
- A computer that will stay awake, on power, with other music apps closed.
- A note of any pattern you want to keep.

No terminal, and nothing to install.

## Level 2: Open the web app

1. Download [**OpenDatoDuo.html**](https://github.com/analog-beats-digital/OpenDatoDuo/releases/download/v0.1.0-alpha.3/OpenDatoDuo.html).
2. Open Chrome or Edge, then drag the downloaded file into the window.
3. Choose the **Install** tab and read the red box.

## Level 3: Look, don't touch

1. Connect one DUO and switch it on.
2. Choose **Check my DUO**. The first time, pick **Dato DUO** in the browser's list. The browser remembers it after that.
3. If the browser asks to use MIDI devices, allow it.

On Windows the browser can't read the DUO's version, so you choose **Install OpenDatoDuo** or **Restore Dato 2.3.0-rc1** yourself. Before it erases anything, the page reads all the firmware on your DUO. If it isn't an exact copy of a version it knows, it stops and restarts your DUO unchanged.

Already on an older OpenDatoDuo? Choose **Update OpenDatoDuo**. You don't need to go back to Dato's firmware first.

`Firmware check passed` means the software side matches. It does **not** prove which board you have, so Level 0 still counts. Any other message means stop. Nothing has been changed.

## Boss level: Install

> [!WARNING]
> This is the point of no return. Once the erase starts, your old firmware is gone.

1. The risk questions open by themselves. Type the serial number printed on your DUO, then read and tick all three boxes. The button stays locked until you do.
2. Choose **Install at my own risk**. Your DUO goes quiet and turns into a new USB device, and your browser opens a list. Pick the only device in it and choose **Connect**. It can take a few seconds to appear. Its name will look strange, and that's normal.
3. It changes once more and a second list opens. Pick the only device again.
4. **Hands off.** Don't unplug anything, close the tab, or let the computer sleep. The erase step can sit still for a while.
5. Wait for **Done**. The web app has now compared every byte and seen your DUO come back.

If you take your time, the page may show a button before a list. Browsers only let a page open that list just after a click.

```text
   ERASE        WRITE        COMPARE       RESTART
  [####]  -->  [####]  -->  [####]  -->  [####]  -->  \o/
          keep the cable in the whole way across
```

Turn the volume down, then go and [be a frog](PLAY.md).

> [!IMPORTANT]
> Don't install OpenDatoDuo with Dato's own updater. OpenDatoDuo is much bigger than the official firmware, and on our test DUO that updater timed out while erasing for a similarly large file. The OpenDatoDuo installers wait longer.

## Going home

Open the web app again, choose **Check my DUO**, then **Restore Dato 2.3.0-rc1**. If something stopped halfway, go to [Continue?](RESCUE.md) instead.

## What the web app does with your data

It runs on your computer only. The firmware is already inside the file. The one thing it downloads is Dato's USB loader, from Dato's own GitHub page, and it checks the fingerprint of every file before it writes. There's no account, tracking or telemetry. The serial number you type is checked, then forgotten. The browser remembers which USB devices you allowed, and you can remove them in its site settings.

Prefer a terminal? There's [a version for that](TERMINAL.md) too.
