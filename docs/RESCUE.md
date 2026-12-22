<p align="center"><img src="art/rescue.svg" width="100%" alt="Continue? An update stopped halfway. Breathe first."></p>

```text
        +--------------------------------------------+
        |   DO NOT UNPLUG THE DUO YET.               |
        |   Leave it powered and connected.          |
        +--------------------------------------------+
```

> [!WARNING]
> This page is a best guess, not a guarantee. These recovery steps haven't been tested with the OpenDatoDuo installer, and a damaged DUO may not be recoverable. Dato doesn't support this firmware.

## Which one is you?

### The DUO restarted and plays

Open the web app and choose **Check my DUO**. If OpenDatoDuo is on it, you'll be offered a restore to Dato 2.3.0-rc1. If you're offered an install instead, you're already back on Dato's firmware.

### The web app says "Stopped before erasing"

Your old firmware is still there. Switch the DUO off and on, and it should start as before.

### The DUO is dark, silent or stopped partway

It may be waiting in its USB loader mode, where the chip listens for new firmware.

1. Keep the DUO connected. If you closed the web app, open it again in Chrome or Edge on a Mac or Windows PC.
2. In the **Install** tab, choose **Rescue my DUO** or **My DUO went dark during an update**.
3. Read and tick the boxes, then pick the only device in the list. The web app writes Dato 2.3.0-rc1.
4. If the list is empty, reconnect the cable, switch the DUO on, and try once more.

Only use this on the Brains 2.1 DUO you were updating. A DUO in this mode can't say which board it has.

### The rescue didn't work

Try [Dato's updater](https://github.com/datomusic/duo-imxrt#updating-the-firmware) with [Dato's 2.3.0-rc1 file](https://github.com/datomusic/duo-imxrt/releases/tag/2.3.0-rc1), the version your Brains 2.1 DUO ran before. It needs a terminal. If it asks you to enter the bootloader manually, press Enter so it can look for a DUO that's already waiting there.

Dato's updater uses the same loader mode to fill brand new, blank boards. That's a reason for hope, but not a promise.

### The installer refuses my DUO

That's the safety check doing its job. The board or firmware version isn't one it knows. Don't try to work around it. See [Can your DUO take this update?](INSTALL.md#level-0-can-your-duo-take-this-update)

### `Could not match a single DUO MIDI port`

Close other music apps, leave only one DUO connected, and check again.

### `A firmware file is damaged`

A file isn't the one we expected, so nothing was written. Download the web app again.

## Still stuck?

[Open an issue](https://github.com/analog-beats-digital/OpenDatoDuo/issues) with your computer type, the last message you saw, and the firmware you started from. Leave out your serial number. This is a hobby project, so nobody can promise a fix. Please don't send OpenDatoDuo problems to Dato.
