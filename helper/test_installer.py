"""Offline only. Never call a physical USB or MIDI device."""
import unittest
from unittest.mock import patch
import app,device

UNIT=device.Unit("demo","2.3.0-rc1","2faccfc3",device.BOARD)
OK={"printed_serial":"5000","hardware":True,"damage":True,"warranty":True}
NEW=UNIT._replace(version="0.1.0-alpha.5",commit="od010a5")
OLD=UNIT._replace(version="0.1.0-alpha.1",commit="od010a1")

class Memory:
    def __init__(self,fail=None):
        self.fail=fail
        self.reset_called=False
        self.memory=b""
    def flash_erase_region(self,start,n):
        if start!=device.START: raise ValueError
        self.memory=b'\xff'*n
        return self.fail!='erase'
    def write_memory(self,start,data):
        if start!=device.START or len(self.memory)!=len(data): raise ValueError
        self.memory=data
        return self.fail!='write'
    def read_memory(self,start,n):
        i=start-device.START
        if self.fail=='read' and i>0:return b""
        return self.memory[i:i+n]
    def reset(self,reopen): self.reset_called=True

class Tests(unittest.TestCase):
    def test_files_and_roundtrip(self):
        bundle=device.files(app.BASE/'data')
        for unit,action in [(UNIT,"install"),(NEW,"restore")]:
            self.assertEqual(device.options(unit),[action])
            m=Memory()
            device.write_checked(m,bundle[action],lambda *_:None)
            self.assertTrue(m.reset_called)
            self.assertEqual(m.memory,bundle[action])
    def test_no_reset_on_partial_transfer(self):
        for reason in ('erase','write','read'):
            m=Memory(reason)
            with self.assertRaises(device.Halt):device.write_checked(m,bytes(79000),lambda *_:None)
            self.assertFalse(m.reset_called)
    def test_older_release_can_update_or_go_back(self):
        for version,commit,*_ in device.OLDER:
            self.assertEqual(device.options(OLD._replace(version=version,commit=commit)),["install","restore"])
        self.assertEqual(device.options(OLD._replace(version="0.1.0-alpha.2")),[])
    def test_unknown_versions(self):
        for u in [UNIT._replace(board='2.3'),UNIT._replace(commit='dev'),NEW._replace(serial=''),NEW._replace(version='custom')]:
            self.assertEqual(device.options(u),[])
    def test_no_write_without_matching_check(self):
        with patch.object(device,'scan',return_value=(UNIT,0)),patch.object(app.threading,'Thread') as thread:
            app.state={'phase':'idle'}
            app.current=None
            app.dispatch('/write',{'action':'install'})
            challenge=app.dispatch('/check',{})['challenge']
            app.dispatch('/write',{'action':'restore','challenge':challenge})
            app.dispatch('/write',{'action':'install','challenge':'bad'})
            thread.assert_not_called()
            app.dispatch('/write',{'action':'install','challenge':challenge})
            app.dispatch('/write',{**OK,'action':'install','challenge':challenge,'printed_serial':'4999'})
            thread.assert_not_called()
            app.dispatch('/write',{**OK,'action':'install','challenge':challenge})
            app.dispatch('/write',{**OK,'action':'install','challenge':challenge})
            thread.assert_called_once()
    def test_owner_check(self):
        for serial in ('5000','#6000',' 12345 '):
            self.assertIsNone(device.owner_check('install',{**OK,'printed_serial':serial}))
        for serial in ('','4999','0','-6000','5e3','6000.5','abc',None,'1234567','\u0665\u0660\u0660\u0660'):
            self.assertIsNotNone(device.owner_check('install',{**OK,'printed_serial':serial}))
        for promise in device.INSTALL_PROMISES:
            self.assertIsNotNone(device.owner_check('install',{**OK,promise:False}))
            self.assertIsNotNone(device.owner_check('install',{**OK,promise:'true'}))
        self.assertIsNotNone(device.owner_check('restore',{}))
        self.assertIsNone(device.owner_check('restore',{'damage':True}))
    def test_newer_boards_stop(self):
        import libusb_package,usb.util
        for board in ('DUO_BRAINS_2.2','DUO_BRAINS_2.3','DUO_BRAINS_2.0','',None):
            names={3:'demo',4:'Dev build',6:'ed8a5eaf',7:board}
            with patch.object(libusb_package,'find',return_value=[object()]),patch.object(usb.util,'dispose_resources'),\
                 patch.object(usb.util,'get_string',side_effect=lambda d,i:names[i]):
                with self.assertRaisesRegex(device.Halt,'Stop'):device.scan()
    def test_wrong_unit(self):
        with patch.object(device,'scan',return_value=(UNIT._replace(serial="changed"),0)),patch.object(device,'stage',return_value=None):
            with self.assertRaisesRegex(device.Halt,"changed"):
                device.update(UNIT,'install',{},lambda *_:None)
    def test_tampered_bundle(self):
        with patch.object(device.Path,'read_bytes',return_value=b'bad bytes'):
            with self.assertRaises(device.Halt):device.files(app.BASE/'data')

if __name__=='__main__': unittest.main()
