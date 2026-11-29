"""Local smoke test. URL must point to the rehearsal server, never to the broadcast."""
import argparse
import json
import io
import mimetypes
import wave
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--url',default='http://127.0.0.1:4173/')
p.add_argument('--captures',type=Path)
p.add_argument('--static-export',type=Path,help='Exercise a local built export with fixture API responses')
args=p.parse_args()
if urlparse(args.url).hostname not in {'localhost','127.0.0.1','::1'}:
    raise SystemExit('Start a local copy of SSP SOFT for the rehearsal')
if args.captures: args.captures.mkdir(parents=True,exist_ok=True)
def use_export(ctx):
    if not args.static_export:
        return
    root = args.static_export.resolve()
    def serve(route):
        request = route.request
        filename = urlparse(request.url).path
        if filename == '/api/config':
            return route.fulfill(json={})
        if filename == '/api/messages':
            return route.fulfill(json=[])
        path = (root / filename.lstrip('/')).resolve()
        if path.is_dir():
            path = path / 'index.html'
        if root not in path.parents or not path.is_file():
            return route.fulfill(status=404,body='Not found')
        mime = 'model/gltf-binary' if path.suffix == '.glb' else mimetypes.guess_type(path)[0]
        return route.fulfill(path=path,content_type=mime or 'application/octet-stream')
    ctx.route('**/*',serve)

checks=[]
def passed(label):
    checks.append(label);print('PASS',label,flush=True)
def capture(page,name):
    if args.captures: page.screenshot(path=args.captures/(name+'.png'),timeout=75000)
def at(page,selector,ratio=.35):
    page.evaluate("""([selector,ratio])=>{const r=document.querySelector(selector).getBoundingClientRect();
    window.scrollTo({top:scrollY+r.top-innerHeight*ratio,behavior:'instant'})}""",[selector,ratio])
    page.wait_for_timeout(220)
def await_visible(locator):
    locator.wait_for(state='visible',timeout=60000)

with sync_playwright() as pw:
    extra={'executable_path':os.environ['CHROME_BIN']} if os.getenv('CHROME_BIN') else {}
    browser=pw.chromium.launch(**extra,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,width,height in [('desktop',1200,760),('phone',390,844)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=label=='phone',is_mobile=label=='phone',device_scale_factor=1)
        use_export(ctx)
        page=ctx.new_page();errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        actions=[]
        page.expose_function('rememberReaction',lambda name:actions.append(name))
        page.add_init_script("window.addEventListener('softik:action',e=>window.rememberReaction(e.detail))")
        audio_buffer = io.BytesIO()
        with wave.open(audio_buffer, 'wb') as wav:
            wav.setparams((1, 2, 8000, 0, 'NONE', 'not compressed'))
            wav.writeframes(bytes(8000 * 2 * 30))
        page.route('**/api/config',lambda r:r.fulfill(json={'streamUrl':'/rehearsal-radio.wav'}))
        page.route('**/rehearsal-radio.wav',lambda r:r.fulfill(content_type='audio/wav',body=audio_buffer.getvalue()))
        page.goto(args.url,wait_until='domcontentloaded')
        intro_skip=page.get_by_role('button',name='Перейти к сайту',exact=True)
        if intro_skip.is_visible(): intro_skip.click()
        skip=page.get_by_role('button',name='Пропустить интро',exact=True)
        if skip.is_visible(): skip.click()
        await_visible(page.locator('[data-softik-director][data-clip] canvas'))
        page.wait_for_timeout(450);capture(page,label+'-01-portrait')
        page.mouse.move(width*.81,height*.35)
        assert page.locator('canvas').count()==1
        passed(label+' / one scene, model loaded')
        radio=page.locator('.radio-button')
        radio.click()
        page.wait_for_function("document.querySelector('[data-ssp-radio]').currentTime>0 && document.querySelector('.radio-button').getAttribute('aria-pressed')==='true'")
        await_visible(page.locator('[data-softik-director][data-clip="Listen"] canvas'))
        radio.click()
        page.wait_for_function("document.querySelector('[data-ssp-radio]').paused && document.querySelector('.radio-button').getAttribute('aria-pressed')==='false'")
        passed(label+' / local audio played, Listen clip and pause')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.evaluate("scrollTo({top:(document.querySelector('.story').offsetHeight-innerHeight)*.51,behavior:'instant'})")
        page.wait_for_function("Number(document.querySelector('[data-softik-director]').dataset.progress)>.48")
        page.wait_for_timeout(400);capture(page,label+'-02-walk')
        page.evaluate("scrollTo({top:document.querySelector('.story').offsetHeight-innerHeight,behavior:'instant'})")
        key=page.locator('.softik-key-hit');await_visible(key)
        await_visible(page.locator('[data-clip="PressEnter"] canvas'))
        capture(page,label+'-03-enter')
        key.tap() if label=='phone' else key.click()
        await_visible(page.get_by_role('dialog',name='Твой чит-код на 2027'))
        assert 'PressEnter' in actions
        page.get_by_role('button',name='Закрыть').click()
        passed(label+' / projected Enter, one real fortune dialog')
        at(page,'#play')
        page.get_by_role('button',name='Пройти тест',exact=True).click()
        for i in range(5):
            page.get_by_text('Вопрос '+str(i+1)+' из 5',exact=True).wait_for()
            page.locator('.answers button').first.click()
        await_visible(page.locator('.quiz-result'));page.get_by_role('button',name='Закрыть').click()
        assert 'Celebrate' in actions
        passed(label+' / five answers and result')
        at(page,'.snake-panel',.10)
        game=page.frame_locator('iframe.snake-frame')
        start=game.get_by_role('button',name='Играть',exact=True)
        before=len(actions);start.click(timeout=20000)
        page.wait_for_function("document.querySelector('iframe.snake-frame').contentDocument!=null")
        page.wait_for_timeout(350)
        assert 'Listen' in actions[before:]
        passed(label+' / snake starts and sends its own event')
        at(page,'#chat',.12)
        page.locator('input[name=name]').fill('Проверка')
        page.locator('textarea[name=message]').fill('Техническая проверка')
        page.route('**/api/messages',lambda r:r.fulfill(status=200,json={'id':'test','name':'Проверка','message':'Техническая проверка','createdAt':'2026-12-23T08:00:00Z'}) if r.request.method=='POST' else r.fallback())
        page.get_by_role('button',name='Отправить',exact=True).click()
        await_visible(page.get_by_text('Поздравление опубликовано!'))
        assert actions[-1]=='Celebrate'
        passed(label+' / chat form with local stub, submit confirmed')
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        await_visible(page.locator('[data-chapter=radio] canvas'))
        assert page.locator('[data-softik-director]').count()==1
        passed(label+' / reverse scroll to portrait')
        assert not errors,errors
        ctx.close()
    for mode in ['reduced-motion','missing-glb','no-webgl']:
        page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce' if mode=='reduced-motion' else 'no-preference')
        use_export(page.context)
        if mode=='missing-glb': page.route('**/*.glb',lambda r:r.fulfill(status=404,body='missing'))
        if mode=='no-webgl': page.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...v){return /^webgl|^experimental-webgl/.test(k)?null:g.call(this,k,...v)}")
        page.goto(args.url,wait_until='domcontentloaded')
        await_visible(page.locator('[data-renderer=illustration] .illustrated-actor img'))
        page.evaluate("scrollTo({top:document.querySelector('.story').offsetHeight-innerHeight,behavior:'instant'})")
        page.keyboard.press('Escape')
        page.get_by_role('button',name='Получить чит-код',exact=True).click()
        await_visible(page.get_by_role('dialog',name='Твой чит-код на 2027'))
        assert page.locator('[data-softik-director] canvas').count()==0
        passed(mode+' / accessible fallback and native fortune button')
        page.close()
    browser.close()
print(json.dumps(checks,ensure_ascii=False,indent=2))
