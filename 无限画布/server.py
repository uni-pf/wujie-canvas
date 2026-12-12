#!/usr/bin/env python3
"""Local, single-user creative canvas. Python standard library only."""
import json, os, re, sys, uuid, threading, mimetypes, urllib.request, urllib.error, urllib.parse, time, base64, webbrowser
import copy
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from concurrent.futures import ThreadPoolExecutor
ROOT = Path(__file__).resolve().parent
LAB = ROOT.parent / '液态玻璃实验室'
STATIC = {
    '/': ROOT / 'index.html',
    '/index.html': ROOT / 'index.html',
    '/app.js': ROOT / 'app.js',
    '/style.css': ROOT / 'style.css',
    '/glass-ui.js': ROOT / 'glass-ui.js',
    '/optics/renderer.js': LAB / 'src' / 'renderer.js',
    '/optics/glass.frag': LAB / 'src' / 'glass.frag',
    '/vendor/smooth-min/poly.glsl': LAB / 'vendor' / 'smooth-min' / 'poly.glsl',
}
PRIVATE = ROOT / '.private'
PRIVATE.mkdir(mode=0o700, exist_ok=True)
MEDIA = PRIVATE / 'media'
MEDIA.mkdir(exist_ok=True)
LOCK = threading.RLock()
JOBS = {}
ACTIVE_JOBS = set()
MAX_BATCH = 4
REFERENCE_TYPES = {'png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp'}
REFERENCE_LIMIT = 20*1024*1024
BANANA_NAMES = {
    'gemini-nano-banana-2.1': 'Nano Banana 2.1',
    'gemini-3.1-flash-image-preview': 'Nano Banana 2',
    'gemini-3-pro-image-preview': 'Nano Banana Pro',
}
IMAGE_RATIOS = {'1024x1024':'1:1', '1536x1024':'3:2', '1024x1536':'2:3'}
KEY_FIELDS = {'default':'api_key','banana':'banana_api_key','seedream':'seedream_api_key'}
SEEDREAM_URL = 'https://api.lk888.ai'
SEEDREAM_MODEL = 'doubao-seedream-5-5-261028'
SEEDREAM_RATIOS = ['1:1','4:3','3:4','16:9','9:16','3:2','2:3','21:9']
SEEDREAM_RESOLUTIONS = ['1K','2K']

class NoUpstreamRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

UPSTREAM_OPENER = urllib.request.build_opener(NoUpstreamRedirect())

def config():
    try: return json.loads((PRIVATE / 'config.json').read_text())
    except FileNotFoundError: return {'base_url':'https://luisclaw.cloud','api_key':''}

def atomic(path, data):
    with LOCK:
        tmp = path.with_suffix('.tmp')
        tmp.write_text(json.dumps(data, ensure_ascii=False))
        tmp.chmod(0o600)
        tmp.replace(path)

def concurrency_limit():
    value = config().get('concurrency',3)
    return value if type(value) is int and 1 <= value <= 6 else 3

def job_snapshot():
    with LOCK:
        return copy.deepcopy(JOBS)

def batch_response(request_id):
    with LOCK:
        first = JOBS.get(request_id)
        if first is None:
            return None
        jobs = [{'id':jid, **copy.deepcopy(job)} for jid,job in JOBS.items()
                if jid == request_id or job.get('batch_id') == request_id]
        return {**copy.deepcopy(first), 'id':request_id, 'jobs':jobs}

def run_queued_job(job_id, body):
    try:
        generate(job_id,body)
    finally:
        with LOCK:
            ACTIVE_JOBS.discard(job_id)
        start_pending()

def start_pending():
    with LOCK:
        pending = [(jid,job) for jid,job in JOBS.items() if job['status'] == 'queued']
        slots = max(0,concurrency_limit()-len(ACTIVE_JOBS))
        starting = pending[:slots]
        for jid,job in starting:
            ACTIVE_JOBS.add(jid)
            job.update(status='running',started=time.time())
        if starting:
            atomic(PRIVATE/'jobs.json',JOBS)
        for jid,job in starting:
            threading.Thread(target=run_queued_job,args=(jid,copy.deepcopy(job)),daemon=True).start()

def redact_keys(message, settings):
    for field in KEY_FIELDS.values():
        if settings.get(field):
            message = message.replace(settings[field], '[hidden]')
    return message

def upstream(path, payload=None, idem=None, *, content_type='application/json', connection='default'):
    c = config()
    key = c.get(KEY_FIELDS[connection])
    if not key: raise ValueError('请先在连接设置中保存 API Key')
    headers = {'Authorization':'Bearer '+key, 'Accept':'application/json', 'User-Agent':'BoundlessCanvas/1.0'}
    if payload is not None: headers['Content-Type'] = content_type
    if idem: headers['Idempotency-Key'] = idem
    data = payload if isinstance(payload,bytes) else json.dumps(payload).encode() if payload is not None else None
    base_url = SEEDREAM_URL if connection == 'seedream' else c['base_url']
    req = urllib.request.Request(base_url+path, data=data, headers=headers)
    try:
        with UPSTREAM_OPENER.open(req, timeout=180 if data is not None else 12) as r:
            if 'json' not in r.headers.get('Content-Type',''): raise ValueError('平台此接口返回网页，尚未开放或路由未配置。请联系平台确认接口。')
            return json.load(r)
    except urllib.error.HTTPError as e:
        raw = e.read().decode(errors='replace')
        try:
            obj = json.loads(raw); err = obj.get('error',obj)
            message = err.get('message',str(err)) if isinstance(err,dict) else str(err)
        except Exception: message = '上游服务未返回有效 JSON'
        raise ValueError('平台 HTTP %s：%s' % (e.code,redact_keys(message,c)[:400])) from None
    except (urllib.error.URLError, TimeoutError):
        service = '共同演示' if connection == 'seedream' else 'Luisclaw'
        raise ValueError('无法连接 '+service+'，请稍后检查连接') from None

def image_models(connection='default'):
    if connection == 'seedream':
        catalog = upstream('/v1/models',connection='seedream')
        if not any(m.get('id') == SEEDREAM_MODEL for m in catalog.get('data',[])):
            raise ValueError('当前 Key 的目录未返回即梦 5.5，请核对共同演示的模型授权')
        return [{'id':'seedream:'+SEEDREAM_MODEL,'name':'即梦 5.5 · Seedream','kind':'image',
                 'callable':True,'connection':'seedream','ratios':SEEDREAM_RATIOS,
                 'resolutions':SEEDREAM_RESOLUTIONS}]
    if connection == 'banana':
        catalog = upstream('/v1beta/models', connection='banana')
        entries = []
        for item in catalog.get('models',[]):
            model = item['name'].removeprefix('models/')
            if 'generateContent' in item.get('supportedGenerationMethods',[]) and re.search(r'image|banana',model,re.I):
                entries.append({'id':'banana:'+model,'name':BANANA_NAMES.get(model,item.get('displayName') or model),
                                'kind':'image','callable':True,'connection':'banana'})
        return sorted(entries, key=lambda model: model['id'] != 'banana:gemini-nano-banana-2.1')
    obj = upstream('/v1/models')
    return [
        {'id':m['id'], 'name':m.get('display_name') or m['id'],
         'kind':'image', 'callable':True, 'connection':'default'}
        for m in obj.get('data',[])
    ]

def video_models(banana=False):
    result = []
    try:
        catalog = upstream('/media-gateway/api/videos/catalog', connection='banana' if banana else 'default')
        for m in catalog.get('models',[]):
            result.append({'id':m['id'],'name':m.get('display_name',m['id']), 'kind':'video', 'callable':False, 'ratios':m.get('ratios',[]), 'durations':m.get('durations',[]), 'resolutions':m.get('resolutions',[]), 'prices':m.get('prices',{}), 'default_ratio':m.get('default_ratio'), 'default_duration':m.get('default_duration'), 'default_resolution':m.get('default_resolution')})
    except Exception:
        pass
    return result

def model_directory():
    settings = config()
    connected = {name:bool(settings.get(field)) for name,field in KEY_FIELDS.items()}
    def read_images(connection):
        try:
            return image_models(connection), ''
        except Exception as error:
            return [], redact_keys(str(error),settings)
    with ThreadPoolExecutor(max_workers=4) as pool:
        requests = {name:pool.submit(read_images,name) for name in connected if connected[name]}
        videos = pool.submit(video_models, not connected['default']) if connected['default'] or connected['banana'] else None
        entries = []
        connections = {}
        for name, configured in connected.items():
            images, error = requests[name].result() if configured else ([], '')
            entries.extend(images)
            connections[name] = {'configured':configured, 'count':len(images), 'error':error}
        if videos:
            entries.extend(videos.result())
    return {'models':entries, 'connections':connections}

def save_result(item):
    if item.get('b64_json'):
        data = base64.b64decode(item['b64_json'])
        ext = {'image/jpeg':'.jpg','image/webp':'.webp'}.get(item.get('mime_type'),'.png')
    elif item.get('url'):
        url = urllib.parse.urlparse(item['url'])
        if url.scheme != 'https' or not url.hostname: raise ValueError('平台返回不安全的媒体地址')
        # No API credentials are forwarded to result storage.
        with urllib.request.urlopen(item['url'], timeout=120) as r:
            content = r.headers.get('Content-Type','')
            if not content.startswith(('image/','video/')): raise ValueError('生成结果不是有效媒体')
            data = r.read(60*1024*1024+1)
            ext = mimetypes.guess_extension(content.split(';')[0]) or '.png'
        if len(data)>60*1024*1024: raise ValueError('生成结果超过 60 MB')
    else: raise ValueError('平台未返回图片或下载地址')
    name = uuid.uuid4().hex + ext
    (MEDIA / name).write_bytes(data)
    return '/media/' + name

def validate_references(refs):
    if not isinstance(refs,list) or len(refs)>4: raise ValueError('最多可添加 4 张参考图')
    clean, urls, labels, total = [], set(), set(), 0
    for ref in refs:
        if not isinstance(ref,dict): raise ValueError('参考图格式不正确')
        url, label = ref.get('url'), ref.get('label')
        if not isinstance(url,str) or not re.fullmatch(r'/media/[a-f0-9]{32}\.(png|jpe?g|webp)',url,re.I):
            raise ValueError('参考图必须是已上传的 PNG、JPEG 或 WebP')
        if not isinstance(label,str) or not re.fullmatch(r'图[1-9][0-9]*',label) or len(label)>10:
            raise ValueError('参考图编号无效')
        if url in urls or label in labels: raise ValueError('参考图不能重复')
        file = MEDIA / Path(url).name
        if not file.is_file(): raise ValueError(label+'已不在本机，请重新添加')
        size = file.stat().st_size
        if not 0<size<=REFERENCE_LIMIT: raise ValueError(label+'须为 20 MB 以内的图片')
        total += size
        if total>40*1024*1024: raise ValueError('参考图合计不能超过 40 MB')
        clean.append({'url':url,'label':label,'name':str(ref.get('name') or '参考图片')[:180]})
        urls.add(url)
        labels.add(label)
    return clean

def image_edit(payload, refs, job_id):
    boundary = 'canvas-'+uuid.uuid4().hex
    marker = ('--'+boundary+'\r\n').encode()
    payload['prompt'] = '参考图按上传顺序依次为：'+'、'.join(ref['label'] for ref in refs)+'。\n'+payload['prompt']
    parts = []
    for key,value in payload.items():
        parts.extend((marker, f'Content-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()))
    for ref in refs:
        file = MEDIA / Path(ref['url']).name
        content_type = REFERENCE_TYPES[file.suffix[1:].lower()]
        parts.extend((marker, f'Content-Disposition: form-data; name="image[]"; filename="{file.name}"\r\nContent-Type: {content_type}\r\n\r\n'.encode(),file.read_bytes(),b'\r\n'))
    parts.append(('--'+boundary+'--\r\n').encode())
    return upstream('/v1/images/edits', b''.join(parts), job_id, content_type='multipart/form-data; boundary='+boundary)

def banana_generate(payload, refs, job_id):
    parts = []
    for ref in refs:
        file = MEDIA / Path(ref['url']).name
        parts.extend((
            {'text':ref['label']},
            {'inlineData':{'mimeType':REFERENCE_TYPES[file.suffix[1:].lower()],
                           'data':base64.b64encode(file.read_bytes()).decode('ascii')}},
        ))
    parts.append({'text':payload['prompt']})
    request = {
        'contents':[{'role':'user','parts':parts}],
        'generationConfig':{
            'responseModalities':['TEXT','IMAGE'],
            'imageConfig':{'aspectRatio':IMAGE_RATIOS.get(payload['size'],'1:1')},
        },
    }
    model = urllib.parse.quote(payload['model'],safe='')
    result = upstream('/v1beta/models/'+model+':generateContent',request,job_id,connection='banana')
    images = []
    for candidate in result.get('candidates',[]):
        for part in candidate.get('content',{}).get('parts',[]):
            inline = part.get('inlineData') or part.get('inline_data') or {}
            mime = inline.get('mimeType') or inline.get('mime_type')
            if mime in REFERENCE_TYPES.values() and inline.get('data'):
                images.append({'b64_json':inline['data'], 'mime_type':mime})
    if not images:
        reason = result.get('promptFeedback',{}).get('blockReason')
        if not reason:
            reason = next((c['finishReason'] for c in result.get('candidates',[]) if c.get('finishReason')), '')
        raise ValueError('Banana 未返回图片'+('（'+str(reason)+'）' if reason else ''))
    return images

def seedream_generate(job_id, body):
    job = JOBS[job_id]
    task_id = job.get('upstream_task_id')
    if not task_id:
        params = {'aspect_ratio':body.get('size','1:1'),
                  'size':body.get('resolution','1K'),'output_format':'png'}
        prompt = body['prompt']
        refs = body.get('references',[])
        if refs:
            params['images'] = []
            for ref in refs:
                file = MEDIA / Path(ref['url']).name
                mime = REFERENCE_TYPES[file.suffix[1:].lower()]
                encoded = base64.b64encode(file.read_bytes()).decode('ascii')
                params['images'].append('data:'+mime+';base64,'+encoded)
            prompt = '参考图按上传顺序依次为：'+'、'.join(ref['label'] for ref in refs)+'。\n'+prompt
        result = upstream('/v1/media/generate',{'model':SEEDREAM_MODEL,'prompt':prompt,'params':params},
                          job_id,connection='seedream')
        task_id = (result.get('data') or {}).get('task_id')
        if not task_id:
            raise ValueError(str(result.get('msg') or '共同演示未返回任务编号，请在任务日志核对'))
        with LOCK:
            job['upstream_task_id'] = task_id
            atomic(PRIVATE/'jobs.json',JOBS)
    status_path = '/v1/media/status?'+urllib.parse.urlencode({'task_id':task_id})
    deadline = time.monotonic()+600
    consecutive_errors = 0
    while time.monotonic() < deadline:
        try:
            result = upstream(status_path,connection='seedream')
        except ValueError as error:
            consecutive_errors += 1
            if consecutive_errors >= 3:
                raise ValueError(f'无法读取共同演示任务 {task_id}，请在任务日志核对。{error}') from None
        else:
            consecutive_errors = 0
            if result.get('is_final') is True:
                if result.get('state') == 'success' and result.get('result_url'):
                    return [{'url': result['result_url']}]
                raise ValueError(str(result.get('error') or f'共同演示任务 {task_id} 未返回图片'))
        time.sleep(5)
    raise ValueError(f'共同演示任务 {task_id} 等待超时，请在任务日志查看结果')

def model_connection(model):
    for name in ('banana','seedream'):
        if model.startswith(name+':'):
            return name
    return 'default'

def generate(job_id, body):
    try:
        model = body['model']
        banana = model.startswith('banana:')
        payload = {'model':model.removeprefix('banana:'), 'prompt':body['prompt'], 'n':1, 'size':body.get('size','1024x1024')}
        refs = body.get('references',[])
        if model_connection(model) == 'seedream':
            images = seedream_generate(job_id,body)
        elif banana:
            images = banana_generate(payload,refs,job_id)
        else:
            result = image_edit(payload,refs,job_id) if refs else upstream('/v1/images/generations',payload,job_id)
            images = result.get('data')
            if not images: raise ValueError('平台没有返回 data 图片结果；请核对该模型的生成接口')
        urls = [save_result(image) for image in images]
        with LOCK:
            JOBS[job_id].update(status='completed', urls=urls,finished=time.time())
    except Exception as e:
        message = redact_keys(str(e),config())
        with LOCK:
            JOBS[job_id].update(status='failed', error=message[:600],finished=time.time())
    finally: atomic(PRIVATE / 'jobs.json', JOBS)

try:
    JOBS = json.loads((PRIVATE/'jobs.json').read_text())
    for job in JOBS.values():
        if job['status']=='running':
            if job.get('upstream_task_id'):
                job['status'] = 'queued'
            else:
                job.update(status='failed',error='本地服务曾重启，请先到平台核对任务结果，避免重复扣费。')
except FileNotFoundError: pass

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def send_json(self, obj, status=200):
        data = json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        try:
            if path=='/api/config':
                settings = config()
                return self.send_json({'configured':bool(settings.get('api_key')),
                                       'banana_configured':bool(settings.get('banana_api_key')),
                                       'seedream_configured':bool(settings.get('seedream_api_key')),
                                       'concurrency':concurrency_limit(),
                                       'base_url':settings['base_url']})
            if path=='/api/models': return self.send_json(model_directory())
            if path=='/api/board':
                p=PRIVATE/'board.json'; return self.send_json(json.loads(p.read_text()) if p.exists() else None)
            if path=='/api/jobs': return self.send_json(job_snapshot())
            if path.startswith('/api/jobs/'):
                return self.send_json(job_snapshot().get(urllib.parse.unquote(path.split('/')[-1]),{'status':'failed','error':'任务不存在'}))
            if path.startswith('/media/'):
                p=MEDIA / Path(path).name
            else:
                p = STATIC.get(path)
                if p is None: return self.send_json({'error':'Not found'},404)
            if not p.is_file(): return self.send_json({'error':'Not found'},404)
            data=p.read_bytes();self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(str(p))[0] or 'application/octet-stream');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        except Exception as e: self.send_json({'error':str(e)},502)
    def do_POST(self):
        # Reject requests from other websites; listen only on loopback.
        origin=self.headers.get('Origin')
        if self.headers.get('Host') not in ('127.0.0.1:'+str(self.server.server_port),'localhost:'+str(self.server.server_port)): return self.send_json({'error':'Invalid host'},403)
        if origin and origin not in ('http://'+self.headers.get('Host'),): return self.send_json({'error':'Invalid origin'},403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if size>60*1024*1024: return self.send_json({'error':'单次文件上限 60 MB'},413)
            raw=self.rfile.read(size)
            if self.path=='/api/upload':
                mime=self.headers.get('Content-Type','').split(';')[0]
                if not mime.startswith(('image/','video/')): raise ValueError('仅支持图片或视频素材')
                ext={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp'}.get(mime) or mimetypes.guess_extension(mime) or '.bin'
                name=uuid.uuid4().hex+ext;(MEDIA/name).write_bytes(raw)
                return self.send_json({'url':'/media/'+name})
            body=json.loads(raw)
            if self.path=='/api/config':
                c=config()
                concurrency = body.get('concurrency',concurrency_limit())
                if type(concurrency) is not int or not 1 <= concurrency <= 6:
                    raise ValueError('并发数须为 1–6')
                c['concurrency'] = concurrency
                for field in KEY_FIELDS.values():
                    value = body.get(field,'')
                    if not isinstance(value,str): raise ValueError('API Key 格式错误')
                    if value.strip(): c[field] = value.strip()
                atomic(PRIVATE/'config.json',c)
                start_pending()
                return self.send_json({'ok':True})
            if self.path=='/api/board':
                if not isinstance(body,dict) or not isinstance(body.get('nodes'),list): raise ValueError('无效画布文件')
                atomic(PRIVATE/'board.json',body);return self.send_json({'ok':True})
            if self.path=='/api/generate':
                jid=body.get('request_id') or uuid.uuid4().hex
                if not isinstance(jid,str) or not re.fullmatch(r'[a-zA-Z0-9_-]{1,100}',jid):
                    raise ValueError('请求编号无效')
                existing = batch_response(jid)
                if existing:
                    return self.send_json(existing,202)
                count = body.get('count',1)
                if type(count) is not int or not 1 <= count <= MAX_BATCH:
                    raise ValueError('每次可生成 1–4 张图片')
                if not body.get('prompt','').strip(): raise ValueError('请填写画面描述')
                if body.get('kind','image')!='image': raise ValueError('当前版本暂未开放视频生成')
                body['references'] = validate_references(body.get('references',[]))
                model = body.get('model')
                if not isinstance(model,str): raise ValueError('请选择图片模型')
                connection = model_connection(model)
                if connection == 'seedream':
                    body.setdefault('size','1:1')
                    body.setdefault('resolution','1K')
                    if body['size'] not in SEEDREAM_RATIOS or body['resolution'] not in SEEDREAM_RESOLUTIONS:
                        raise ValueError('请选择支持的即梦画幅和分辨率')
                    sizes = [(MEDIA / Path(ref['url']).name).stat().st_size for ref in body['references']]
                    if any(size>10*1024*1024 for size in sizes) or sum(sizes)>30*1024*1024:
                        raise ValueError('即梦参考图单张限 10 MB，合计限 30 MB')
                if model not in [m['id'] for m in image_models(connection)]:
                    raise ValueError('模型不在当前 Key 的可用目录')
                with LOCK:
                    added = jid not in JOBS
                    if added:
                        for index in range(count):
                            child_id = jid if index == 0 else jid+':'+str(index+1)
                            job = {'status':'queued','prompt':body['prompt'],'model':body['model'],
                                   'size':body.get('size','1024x1024'),'references':body['references'],
                                   'created':time.time(),'batch_id':jid,'batch_index':index+1,'batch_count':count}
                            if connection == 'seedream':
                                job['resolution'] = body['resolution']
                            JOBS[child_id] = job
                        atomic(PRIVATE/'jobs.json',JOBS)
                if added:
                    start_pending()
                return self.send_json(batch_response(jid),202)
            if self.path=='/api/cancel':
                jid = body.get('id')
                with LOCK:
                    job = JOBS.get(jid)
                    if not job: raise ValueError('任务不存在')
                    if job['status'] == 'queued' and not job.get('upstream_task_id'):
                        job.update(status='cancelled',finished=time.time())
                        atomic(PRIVATE/'jobs.json',JOBS)
                    elif job['status'] != 'cancelled':
                        raise ValueError('只能取消尚未发出的排队任务')
                return self.send_json({'ok':True})
            self.send_json({'error':'Not found'},404)
        except Exception as e: self.send_json({'error':str(e)},400)

if __name__=='__main__':
    port=int(os.getenv('CANVAS_PORT','8765'))
    with ThreadingHTTPServer(('127.0.0.1',port),Handler) as server:
        address = 'http://127.0.0.1:%s' % server.server_port
        print('无限画布 '+address,flush=True)
        start_pending()
        if '--open' in sys.argv:
            threading.Thread(target=webbrowser.open,args=(address,),daemon=True).start()
        try: server.serve_forever()
        except KeyboardInterrupt: pass
