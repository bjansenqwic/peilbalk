"""Emulatortest: installeert de APK, start de app en leest console-fouten via WebView-devtools."""
import json, subprocess, time, urllib.request, sys, os
import websocket
import atexit
OUT = 'emu-out'; os.makedirs(OUT, exist_ok=True)
def sh(c, **k): return subprocess.run(c, shell=True, capture_output=True, text=True, **k).stdout
def shot(n): subprocess.run(f'adb exec-out screencap -p > {OUT}/{n}.png', shell=True)
log = open(f'{OUT}/cdp.txt', 'w')
def L(*a): print(*a); print(*a, file=log); log.flush()
print(sh('adb install -r Peilbalk.apk'))
sh('adb logcat -c')
LOGP = subprocess.Popen('adb logcat -v time > emu-out/logcat-live.txt', shell=True)
def _hook(t, v, tb):
    import traceback; traceback.print_exception(t, v, tb)
    try:
        lines = open('emu-out/logcat-live.txt', errors='ignore').read().splitlines()
        print('==== laatste logcat-regels (fout) ====')
        for l in lines[-400:]:
            if any(k in l for k in ('F/','E/AndroidRuntime','libc','DEBUG','Fatal','died','Kill','peilbalk','CaptureService','AudioRecord')): print(l[:300])
    except Exception as e: print('geen logcat', e)
sys.excepthook = _hook
sh('adb shell pm grant nl.peilbalk.app android.permission.POST_NOTIFICATIONS')
sh('adb shell am start -n nl.peilbalk.app/.MainActivity')
sock = None
for i in range(60):
    u = sh('adb shell cat /proc/net/unix')
    for line in u.splitlines():
        if 'webview_devtools_remote' in line: sock = line.split('@')[-1].strip()
    if sock: break
    time.sleep(1)
L('socket', sock)
time.sleep(8); shot('1-start')
sh(f'adb forward tcp:9222 localabstract:{sock}')
pages = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'))
L('pages', [(p.get('type'), p.get('url')) for p in pages])
ws = websocket.create_connection([p for p in pages if p.get('type') == 'page'][0]['webSocketDebuggerUrl'], timeout=30, suppress_origin=True)
mid = [0]; events = []
def call(m, **p):
    mid[0] += 1; ws.send(json.dumps({'id': mid[0], 'method': m, 'params': p}))
    while True:
        r = json.loads(ws.recv())
        if r.get('id') == mid[0]: return r
        events.append(r)
def ev(expr, wait=True):
    r = call('Runtime.evaluate', expression=expr, awaitPromise=wait, returnByValue=True)
    return r.get('result', {}).get('result', {}).get('value', r)
def drain(t):
    end = time.time() + t; ws.settimeout(0.5)
    while time.time() < end:
        try: events.append(json.loads(ws.recv()))
        except Exception: pass
    ws.settimeout(30)
def dump():
    for e in events:
        m = e.get('method')
        if m == 'Runtime.consoleAPICalled': L('console', e['params']['type'], ' '.join(str(a.get('value', a.get('description', ''))) for a in e['params']['args'])[:400])
        elif m == 'Runtime.exceptionThrown': L('EXCEPTION', json.dumps(e['params']['exceptionDetails'])[:1500])
        elif m == 'Log.entryAdded': L('log', e['params']['entry'].get('level'), e['params']['entry'].get('text', '')[:400])
    events.clear()
call('Runtime.enable'); call('Log.enable')
# herlaad om fouten tijdens het opstarten te zien
call('Page.enable'); call('Page.reload', ignoreCache=True); drain(8); dump()
L('state', ev("JSON.stringify({ua:navigator.userAgent,cap:!!window.Capacitor,native:window.Capacitor&&Capacitor.isNativePlatform(),plugins:window.Capacitor&&Object.keys(Capacitor.Plugins||{}),aw:!!(window.AudioContext&&AudioContext.prototype&&('audioWorklet' in AudioContext.prototype)),info:document.getElementById('liveInfo')&&document.getElementById('liveInfo').textContent,toast:document.getElementById('toast').textContent})"))
shot('2-loaded')
# track laden via synthetische wav
ev("""(()=>{const sr=44100,n=sr*6,b=new ArrayBuffer(44+n*4),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*4,true);
for(let i=0;i<n;i++){const s=Math.round((Math.sin(2*Math.PI*220*i/sr)*.3+Math.sin(2*Math.PI*3000*i/sr)*.1)*32767);v.setInt16(44+i*4,s,true);v.setInt16(46+i*4,s,true)}
const f=new File([b],'test.wav',{type:'audio/wav'}),dt=new DataTransfer();dt.items.add(f);const inp=document.getElementById('fTrack');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));return 'ok'})()""")
drain(6); dump()
L('after load', ev("document.getElementById('tTime').textContent+' | '+document.getElementById('toast').textContent"))
ev("document.getElementById('play').click()"); drain(4); dump()
L('after play', ev("document.getElementById('tTime').textContent+' | '+document.getElementById('toast').textContent+' | '+document.querySelector('.mod')?.textContent?.slice(0,80)"))
shot('3-play')
ev("document.getElementById('play').click()"); drain(1)
# intern geluid
ev("document.querySelector('#srcSw [data-side=int]').click()"); drain(1)
ev("document.getElementById('liveGo').click()"); drain(4); dump(); shot('4-intern')
xml = sh('adb shell uiautomator dump /sdcard/u.xml >/dev/null && adb shell cat /sdcard/u.xml')
open(f'{OUT}/ui.xml', 'w').write(xml)
import re
for label in ['Allow', 'Toestaan', 'While using the app', 'Start now', 'Start', 'Starten', 'Nu starten']:
    m = re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % label, xml)
    if m:
        x1, y1, x2, y2 = map(int, m.groups()); sh(f'adb shell input tap {(x1+x2)//2} {(y1+y2)//2}'); L('tap', label); time.sleep(3)
        xml = sh('adb shell uiautomator dump /sdcard/u.xml >/dev/null && adb shell cat /sdcard/u.xml')
for label in ['Start now', 'Start', 'Starten', 'Nu starten']:
    m = re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % label, xml)
    if m:
        x1, y1, x2, y2 = map(int, m.groups()); sh(f'adb shell input tap {(x1+x2)//2} {(y1+y2)//2}'); L('tap', label); time.sleep(3)
open(f'{OUT}/ui2.xml', 'w').write(xml)
drain(5); dump(); shot('5-intern-na')
L('intern', ev("document.getElementById('liveInfo').textContent+' | '+document.getElementById('liveGo').textContent+' | '+document.getElementById('toast').textContent"))
L('service', sh('adb shell dumpsys activity services nl.peilbalk.app | head -20'))
sh(f'adb logcat -d > {OUT}/logcat.txt')
# ---- eigen video + balk ----
import base64
b64 = base64.b64encode(open('.github/emu/test.mp4','rb').read()).decode()
ev("document.querySelector('#tabbar [data-tab=vid]').click()"); drain(1)
ev("(()=>{const s=atob('%s'),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);const f=new File([a],'test.mp4',{type:'video/mp4'}),dt=new DataTransfer();dt.items.add(f);const inp=document.getElementById('fOwn');inp.files=dt.files;inp.dispatchEvent(new Event('change'));return 1})()" % b64)
time.sleep(6); L('eigen video', ev("document.getElementById('ovStat').textContent")); shot('9-eigen-video')
ev("document.getElementById('ovGo').click()")
for _ in range(60):
    time.sleep(2); st = ev("document.getElementById('ovStat').textContent")
    if 'Klaar' in str(st) or 'Mislukt' in str(st): break
drain(4); dump(); L('eigen video klaar', st, '|', ev("document.getElementById('toast').textContent"))
time.sleep(3); L('galerij2', sh('adb shell ls -la /sdcard/DCIM/Peilbalk/'))
sh(f'adb logcat -d > {OUT}/logcat.txt')
try:
    for t in ['ana','vid','out','set']:
        L('tab', t)
        ev(f"document.querySelector('#tabbar [data-tab={t}]').click()"); drain(1); shot('8-tab-'+t)
    dump()
except Exception as e:
    L('FOUT bij tabwissel', repr(e)); time.sleep(2)
    lines = open(f'{OUT}/logcat-live.txt', errors='ignore').read().splitlines()
    print('==== laatste logcat-regels ====')
    for l in lines[-150:]:
        if any(k in l for k in ('F/','E/','W/chromium','AndroidRuntime','libc','DEBUG','crash','Crash','died','Kill','lowmemory','Camera','chromium')): print(l[:300])
    raise
# ---- cameramodus ----
def tap_any(labels, rounds=3):
    for _ in range(rounds):
        x = sh('adb shell uiautomator dump /sdcard/u.xml >/dev/null && adb shell cat /sdcard/u.xml'); hit = False
        for label in labels:
            m = re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % label, x)
            if m:
                x1, y1, x2, y2 = map(int, m.groups()); sh(f'adb shell input tap {(x1+x2)//2} {(y1+y2)//2}'); L('tap', label); time.sleep(2); hit = True; break
        if not hit: break
ev("document.getElementById('liveGo').textContent.includes('Stop')&&document.getElementById('liveGo').click()"); drain(1)
ev("document.querySelector('#tabbar [data-tab=cam]').click()"); time.sleep(3)
tap_any(['While using the app', 'Only this time', 'Allow', 'Toestaan'])
drain(5); dump(); shot('6-camera')
L('camera', ev("JSON.stringify({open:!document.querySelector('[data-page=cam]').hidden,w:document.getElementById('camCv').width,h:document.getElementById('camCv').height,inp:document.getElementById('camIn').options.length,toast:document.getElementById('toast').textContent})"))
ev("document.querySelector('#camPos [data-y=\"0.5\"]').click()"); drain(1)
ev("document.getElementById('camRec').click()"); drain(4); shot('7-cam-rec')
ev("document.getElementById('camRec').click()"); drain(6); dump()
L('camera opname', ev("document.getElementById('toast').textContent"))
time.sleep(3); L('galerij', sh('adb shell ls -la /sdcard/DCIM/Peilbalk/')); L('toast2', ev("document.getElementById('toast').textContent"))

sh(f'adb logcat -d > {OUT}/logcat.txt')
print('==== logcat (Capacitor/chromium/AndroidRuntime) ====')
for l in open(f'{OUT}/logcat.txt', errors='ignore'):
    if any(k in l for k in ('Capacitor', 'chromium', 'AndroidRuntime', 'peilbalk', 'CaptureService', 'MediaProjection', 'AudioRecord')): print(l.rstrip()[:400])
