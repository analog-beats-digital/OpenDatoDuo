"""One local session, one connected device, no remote resources or arbitrary paths."""
from socketserver import TCPServer
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import json, secrets, sys, threading, time, webbrowser
import os
os.environ["SPSDK_CACHE_DISABLED"]="True"
import device

BASE=Path(__file__).resolve().parent
TOKEN=secrets.token_urlsafe(32)
guard=threading.Lock()
current=None
state={"phase":"idle","message":"Connect your DUO to check compatibility."}
last=time.monotonic()

def progress(msg,percent):
    global state
    state=dict(phase="writing",message=msg,percent=percent)

def worker(unit,action):
    global state
    try:
        bundle=device.files(BASE/'data')
        updated=device.update(unit,action,bundle,progress)
        state=dict(phase="complete",message="Verified on restart • "+updated.version,percent=100)
    except Exception as exc:
        msg=str(exc) if isinstance(exc,device.Halt) else "USB communication stopped."
        state=dict(phase="failed",message=msg+" Keep the DUO powered. Check its USB state before recovery.")

def dispatch(route,body):
    global state,current,last
    with guard:
        last=time.monotonic()
        if route=='/status': return state
        if state['phase']=='writing': return state
        if route=='/check':
            current=None
            try:
                device.files(BASE/'data')
                unit,_=device.scan()
                actions=device.options(unit)
                current=(unit,secrets.token_hex(16))
                state=dict(phase="ready",version=unit.version,board="Brains 2.1",
                           challenge=current[1],actions=actions,
                           message="Firmware check passed" if actions else "Custom or unknown firmware. Read-only mode protects this build.")
            except Exception as exc:
                state=dict(phase="idle",message=str(exc) if isinstance(exc,device.Halt) else "Cannot check USB or local files. Review the setup guide.")
            return state
        if route=='/write' and current and body.get('challenge')==current[1] and body.get('action') in device.options(current[0]):
            refusal=device.owner_check(body['action'],body)
            if refusal: return dict(state,message=refusal)
            unit=current[0]
            current=None
            progress("Checking the firmware files",3)
            threading.Thread(target=worker,args=(unit,body['action'])).start()
            return state
        return {"phase":"idle","message":"Check your DUO again before continuing."}

class LocalServer(ThreadingHTTPServer):
    def server_bind(self):
        # A numeric loopback address needs no DNS lookups, even offline.
        TCPServer.server_bind(self)
        self.server_name,self.server_port=self.server_address

class UI(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def deliver(self,data,kind):
        self.send_response(200)
        self.send_header("Content-Type",kind)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Content-Security-Policy","default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get("Host")!=self.server.address or self.path!='/':
            return self.send_error(404)
        self.deliver((BASE/'data/index.html').read_bytes(),'text/html; charset=utf-8')
    def do_POST(self):
        if (self.headers.get("Host")!=self.server.address or self.headers.get("Origin")!="http://"+self.server.address
            or self.headers.get("X-OpenDatoDuo")!=TOKEN or self.headers.get("Content-Type")!="application/json"):
            return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<=1024: raise ValueError
            body=json.loads(self.rfile.read(n))
            if not isinstance(body,dict): raise ValueError
        except ValueError: return self.send_error(400)
        self.deliver(json.dumps(dispatch(self.path,body)).encode(),'application/json')

if __name__=="__main__":
    if '--check' in sys.argv:
        from spsdk.sdp import SDP
        from spsdk.mboot import McuBoot
        from spsdk.sdp.interfaces.usb import SdpUSBInterface
        from spsdk.mboot.interfaces.usb import MbootUSBInterface
        device.stage(SdpUSBInterface,device.SDP_ID)
        device.stage(MbootUSBInterface,device.BOOT_ID)
        print(dispatch('/check',{})['message'])
        sys.exit(0 if state['phase']=='ready' else 1)
    server=LocalServer(('127.0.0.1',0),UI)
    server.address="127.0.0.1:"+str(server.server_port)
    server.timeout=1
    url='http://'+server.address+'/#'+TOKEN
    if '--headless' in sys.argv: print(url,flush=True)
    else: webbrowser.open(url)
    while time.monotonic()-last<1800 or state['phase']=='writing':
        server.handle_request()
