# python upload.py <session transcript .jsonl>, run inside the game folder.
# Sends the game files to the one-time addresses that begin_upload returned in this session (the newest per file, not expired).
import time,json,sys,re,urllib.request,os
t=sys.argv[1]; use={}; res={}
for line in open(t,encoding='utf8'):
    try: d=json.loads(line)
    except: continue
    c=(d.get('message') or {}).get('content')
    if not isinstance(c,list): continue
    for b in c:
        if b.get('type')=='tool_use' and b['name'].endswith('begin_upload'): use[b['id']]=b['input']
        if b.get('type')=='tool_result' and b['tool_use_id'] in use:
            x=b['content']; x=x if isinstance(x,str) else x[0]['text']; res[b['tool_use_id']]=json.loads(x)
last={}
for k,i in use.items():
    if k in res and res[k].get('status')=='issued' and i['purpose']=='game_file' and res[k]['expires_at_seconds']>time.time(): last[i.get('file_path') or i['filename']]=(i,res[k])
out={}
if not last: sys.exit('No open upload addresses in this transcript: call begin_upload first')
for p,(i,r) in last.items():
    data=open(p,'rb').read(); assert len(data)==i['size_bytes'],(p,len(data))
    q=urllib.request.Request(r['upload_url'],data=data,method='PUT'); q.add_unredirected_header('Content-Length',str(len(data))); q.add_unredirected_header('Content-Type','')
    print(p,urllib.request.urlopen(q).status); out[p]=r['upload_id']
print(json.dumps(out))
