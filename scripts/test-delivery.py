"""Check real hosted response bytes, including exactly one HTTP decompression."""
import argparse, concurrent.futures, getpass, gzip, hashlib, json, sys, urllib.request
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--origin',default='https://ssp-cheatcode-2027.megapolismedia.chatgpt.site')
p.add_argument('--export-dir',default='out')
a=p.parse_args()
if not sys.stdin.isatty(): raise SystemExit('Run in a terminal; the private verification token is read without echo.')
token=getpass.getpass('Private verification token (hidden; empty for public): ')
root=Path(a.export_dir)
js=sorted(root.glob('_next/static/chunks/*.js'),key=lambda x:x.stat().st_size)
files=[root/'index.html',root/'admin/index.html',root/'snake.html',next(root.glob('_next/static/css/*.css')),js[0],js[-1],root/'assets/ssp-logo-white.svg',root/'assets/megapolis-media-official.svg',root/'fonts/Montserrat-Variable.woff2',root/'favicon.ico',root/'models/softik.glb',root/'media/seedance/radio.mp4',root/'media/seedance/game.mp4',root/'media/seedance/snake-head.png',root/'audio/softik-song-30s.mp3']


def check(file):
    route='/' + file.relative_to(root).as_posix()
    if route=='/index.html': route='/'
    headers={'Accept-Encoding':'gzip','Cache-Control':'no-cache'}
    if token: headers['OAI-Sites-Authorization']='Bearer '+token
    try:
        with urllib.request.urlopen(urllib.request.Request(a.origin.rstrip('/')+route,headers=headers),timeout=40) as r:
            body=r.read()
            encoding=r.headers.get('Content-Encoding','')
            if encoding=='gzip': body=gzip.decompress(body)
            elif encoding not in ('','identity'): raise ValueError('Unexpected encoding '+encoding)
            if body[:2]==b'\x1f\x8b': raise ValueError('A second gzip layer remains after HTTP decoding')
            expected=file.read_bytes()
            if hashlib.sha256(body).digest()!=hashlib.sha256(expected).digest(): raise ValueError('Decoded response differs from the exported file')
            return {'path':route,'status':'PASS','bytes':len(body)}
    except Exception as e: return {'path':route,'status':'FAIL','error':str(e)}

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(check,files))
for r in results: print(json.dumps(r,ensure_ascii=False))
headers={'Accept-Encoding':'identity','Cache-Control':'no-cache'}
if token: headers['OAI-Sites-Authorization']='Bearer '+token
for file in [root/'media/seedance/radio.mp4',*list((root/'audio').glob('*.mp3'))[:1]]:
    route='/'+file.relative_to(root).as_posix()
    try:
        with urllib.request.urlopen(urllib.request.Request(a.origin.rstrip('/')+route,headers={**headers,'Range':'bytes=0-31'}),timeout=40) as r:
            body=r.read()
            if r.status!=206 or body!=file.read_bytes()[:32]: raise ValueError('Range response differs')
            print(json.dumps({'path':route,'status':'PASS','range':r.headers.get('Content-Range')}))
    except Exception as e: results.append({'status':'FAIL'});print(json.dumps({'path':route,'status':'FAIL','error':str(e)}))
try:
    with urllib.request.urlopen(urllib.request.Request(a.origin.rstrip('/')+'/api/config',headers=headers),timeout=40) as r:
        config=json.load(r)
        print(json.dumps({'production_config':{'radio_stream_configured':bool(config.get('streamUrl')),'telegram_url_configured':bool(config.get('telegramUrl')),'max_url_configured':bool(config.get('maxUrl'))}}))
except Exception as e: results.append({'status':'FAIL'});print(json.dumps({'config_status':'FAIL','error':str(e)}))
sys.exit(1 if any(r['status']=='FAIL' for r in results) else 0)
