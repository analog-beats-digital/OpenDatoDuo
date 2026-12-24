"""OpenDatoDuo local USB adapter. Only fixed, verified release bundles can be written."""
import hashlib
import time
from pathlib import Path
from typing import NamedTuple

BOARD = "DUO_BRAINS_2.1"
# Dato's 2.3.0-rc1 release notes give this as the lowest printed serial number.
MIN_PRINTED_SERIAL = 5000
# The board name over USB is compiled into the firmware, not read from the
# hardware. Brains 2.2 and 2.3 have a different speaker amp, and a downgraded
# one would still say 2.1. So the owner has to answer for the hardware too.
INSTALL_PROMISES = ("hardware", "damage", "warranty")
RESTORE_PROMISES = ("damage",)
IMAGES = {
    "install": ("OpenDatoDuo-2.1.bin", "45419033ddf7b042ee21e7d730616add2e2ff3100cef7e6105fda8153036001f", "od010a8"),
    "restore": ("factory.bin", "c1249c7fa15fe12e750b5a34a4ec94fe977fbec1c079e9dc8004c0574abe3df5", "2faccfc3"),
    "loader": ("ivt_flashloader.bin", "c25f390d9368b54acab91b2b1b8c378577455f752725e7903165b02d07f98f89", None),
}
VERSION = "0.1.0-alpha.8"
# Every earlier OpenDatoDuo release, so a DUO that runs one can update or go back.
OLDER = [("0.1.0-alpha.1", "od010a1", 961824, "c79e241c3c890099e192daf1699f0d8c8dead96a08a14a64d081fae92da31c0a"),
         ("0.1.0-alpha.2", "od010a2", 967424, "f5c697711846070f8026b2616c6f2acdb07d747aca51a6fa5d17a643bcfc0a9b"),
         ("0.1.0-alpha.3", "od010a3", 967576, "a68fd4276174b1c0ecb87d19c7e65a0da40a6325f1a6804d19de80183032c9c1"),
         # From here on, an image has room for the owner's pad sounds: where, and how many bytes.
         ("0.1.0-alpha.4", "od010a4", 1138080, "77b570e8a3deab56c5389c1513ce9abd250617ef732598bf4c9ba3db9e149206", 146768, 132308),
         ("0.1.0-alpha.5", "od010a5", 1140464, "1eef9d39758ced694188e735c937ce5f12101c5b5ebeb720310e9a682cd38128", 149004, 132308),
         # A test build that was never released.
         ("0.1.0-alpha.6", "od010a6", 1140940, "e59b0b960a6008e35019e0c288050e787816725bcb0ba0bbefff33e43edd7040", 149468, 132308),
         # From here on, all eight voices can hold the owner's sounds.
         ("0.1.0-alpha.7", "od010a7", 1538228, "43ea9f1a4d845103097513e655f0f14824f38ac8fdd5619247dbdfb20e3d5d5b", 149800, 529264)]
START = 0x60000400
SDP_ID = "0x1FC9,0x0145"
BOOT_ID = "0x15A2,0x0073"
class Halt(Exception):
    pass

class Unit(NamedTuple):
    serial: str
    version: str
    commit: str
    board: str

def files(directory):
    result = {}
    for kind,(name,digest,commit) in IMAGES.items():
        data = (directory/name).read_bytes()
        if hashlib.sha256(data).hexdigest()!=digest:
            raise Halt("File check failed. Reinstall the complete helper.")
        if commit and (commit.encode() not in data or BOARD.encode() not in data):
            raise Halt("Unexpected firmware metadata.")
        result[kind]=data
    return result

def scan():
    import libusb_package, usb.util, rtmidi
    found = list(libusb_package.find(find_all=True,idVendor=0x16d0,idProduct=0x10a7))
    if len(found)!=1:
        raise Halt("Connect one powered DUO using a USB data cable." if not found else "Leave only one DUO connected.")
    d = found[0]
    try:
        unit=Unit(*(usb.util.get_string(d,i) for i in (3,4,6,7)))
    finally:
        usb.util.dispose_resources(d)
    if not all(unit) or unit.board!=BOARD:
        if unit.board and unit.board.startswith("DUO_BRAINS_2.") and unit.board!=BOARD:
            raise Halt("Stop. This DUO reports Brains "+unit.board.rsplit("_",1)[1]+". OpenDatoDuo is only for Brains 2.1. Do not downgrade it to get past this check.")
        raise Halt("Stop. This is not a verified Brains 2.1 DUO.")
    ports=rtmidi.MidiOut().get_ports()
    matches=[i for i,v in enumerate(ports) if 'dato duo' in v.lower()]
    if len(matches)!=1:
        raise Halt("Could not match a single DUO MIDI port. Close MIDI apps and retry.")
    return unit,matches[0]

def options(unit):
    if unit.board!=BOARD or not unit.serial:
        return []
    if (unit.version,unit.commit)==("2.3.0-rc1","2faccfc3"):
        return ["install"]
    if (unit.version,unit.commit)==(VERSION,IMAGES["install"][2]):
        return ["restore"]
    if (unit.version,unit.commit) in [release[:2] for release in OLDER]:
        return ["install","restore"]
    return []

def owner_check(action,answers):
    """Return a reason to refuse, or None. The printed serial is never stored."""
    promises=INSTALL_PROMISES if action=="install" else RESTORE_PROMISES
    if any(answers.get(p) is not True for p in promises):
        return "Read and tick every box before continuing."
    if action!="install":
        return None
    number=str(answers.get("printed_serial","")).strip().lstrip("#")
    if not (number.isascii() and number.isdigit() and len(number)<=6):
        return "Type the serial number printed on your DUO, digits only."
    if int(number)<MIN_PRINTED_SERIAL:
        return "Stop. OpenDatoDuo needs a DUO with serial number 5000 or higher."
    return None

def write_checked(m,data,report):
    report("Erasing the firmware area",35)
    if not m.flash_erase_region(START,len(data)):
        raise Halt("Erase did not finish.")
    report("Writing firmware",50)
    if not m.write_memory(START,data):
        raise Halt("Write did not finish.")
    for i in range(0,len(data),65536):
        report("Comparing every byte",65+int(25*i/len(data)))
        section=data[i:i+65536]
        if m.read_memory(START+i,len(section))!=section:
            raise Halt("Readback failed. No reset was sent.")
    report("Restarting the DUO",92)
    m.reset(reopen=False)

def wait_for(probe,seconds=18):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        item=probe()
        if item is not None:
            return item
        time.sleep(.3)
    raise Halt("The DUO did not reappear in time.")

def stage(api,ident):
    found=api.scan(ident,timeout=60000)
    if len(found)>1:
        raise Halt("Multiple flashloaders detected. Stopped.")
    return found[0] if found else None

def update(expected,kind,bundle,report):
    from spsdk.sdp import SDP
    from spsdk.sdp.interfaces.usb import SdpUSBInterface
    from spsdk.mboot import McuBoot
    from spsdk.mboot.interfaces.usb import MbootUSBInterface
    import rtmidi
    if kind not in options(expected):
        raise Halt("Unsupported update path.")
    if stage(SdpUSBInterface,SDP_ID) or stage(MbootUSBInterface,BOOT_ID):
        raise Halt("Another bootloader is present. No reset sent.")
    unit,index=scan()
    if unit!=expected:
        raise Halt("Device changed. Check the connection again.")
    report("Entering USB update mode",10)
    out=rtmidi.MidiOut()
    try:
        out.open_port(index)
        out.send_message([0xF0,0x7D,0x64,0x0B,0xF7])
        time.sleep(.15)
    finally:
        out.close_port()
    time.sleep(1)
    interface=wait_for(lambda:stage(SdpUSBInterface,SDP_ID))
    report("Loading the Dato flash tool",20)
    with SDP(interface) as s:
        if not s.write_file(0x20205800,bundle["loader"]):
            raise Halt("Loader transfer failed.")
        s.jump_and_run(0x20205800)
    boot=wait_for(lambda:stage(MbootUSBInterface,BOOT_ID))
    with McuBoot(boot) as m:
        if (not m.get_property(1,0) or not m.fill_memory(0x20202000,4,0xC0000007)
                or not m.fill_memory(0x20202004,4,0) or not m.configure_memory(0x20202000,9)):
            raise Halt("Flash configuration failed.")
        write_checked(m,bundle[kind],report)
    def ready():
        try:
            new,_=scan()
        except Exception:
            return None
        if new.serial!=expected.serial or new.commit!=IMAGES[kind][2] or not options(new):
            raise Halt("Unexpected device or firmware after restart.")
        return new
    return wait_for(ready)
