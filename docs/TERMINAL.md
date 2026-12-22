# The terminal route

Most people should use the [web app](INSTALL.md). This is the same install for people who like a command line. It checks the same things and carries the same risks.

> [!CAUTION]
> **This can permanently damage your DUO and may void your warranty.** It has never written to a real DUO. Read the [disclaimer](../DISCLAIMER.md) and do the [hardware checks](INSTALL.md#level-0-can-your-duo-take-this-update) first.

You need [Git](https://git-scm.com) and [uv](https://docs.astral.sh/uv/#installation). It has only been opened on a Mac.

## Get the files

Run these one at a time in a terminal.

```sh
git clone https://github.com/analog-beats-digital/OpenDatoDuo.git
```
```sh
cd OpenDatoDuo
```
```sh
uv venv --python 3.12 .venv
```
```sh
uv pip install --python .venv/bin/python -r helper/requirements.txt
```
```sh
.venv/bin/python prepare.py
```

The last command downloads Dato's USB loader from Dato's own repository, then checks the fingerprint of every file. It should end with `Ready. Nothing has been written to a DUO.`

On Windows, use `.venv\Scripts\python` in place of `.venv/bin/python`.

## Look, don't touch

Connect one DUO, switch it on, and run a check that only reads:

```sh
.venv/bin/python helper/app.py --check
```

`Firmware check passed` means the software side matches. It does **not** prove which board you have, so the [hardware checks](INSTALL.md#level-0-can-your-duo-take-this-update) still count. Any other message means stop. Nothing has been changed.

## Install or restore

```sh
.venv/bin/python helper/app.py
```

A page opens in your browser, and any browser will do. Choose **Check DUO**, then **Install OpenDatoDuo** or **Restore Dato 2.3.0-rc1**. Leave everything connected until you see **Verified on restart**. If it stops halfway, go to [Continue?](RESCUE.md).

The page talks to a private address on your own machine, writes need a one-time code, and it closes after 30 idle minutes.
