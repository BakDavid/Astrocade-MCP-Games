# Pull asset entries out of the session log, download files, build the icon atlas.
import json,re,os,sys,shutil,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
log=sys.argv[1]; ids={'icons_a':'01MB6Y5RQQ0SFTFYXCY8NV11BY','icons_b':'01MB6Y5TA8S16DF1G0SXAHTR09','icons_c':'01MB6Y5VA91EPYEE71RMBQ1BYC','icons_d':'01MB6Y5W4BVSKHPJDB7PH4MRCB','chest_closed':'01MB6Y5WXD46S9XT5WAWYZK14A','logo':'01MB6Y5XQXVT5R8BPG83J19S3Z','music_menu':'01MB6Y5YHA8G725VG8KQPQ2AY1','music_battle':'01MB6Y5ZCR7XYQBJVRNN0JZM8M','music_battle2':'01MB6Y9XGR35E48R1JGK06P20B','music_boss':'01MB6Y9YXRS8W7HEN2WFCEHDEC','s_horde':'01MB6YA050VMN1E542S50HJ7N1','s_roar':'01MB6YA0XCXS7MPQG3BF5FMKP3','s_pop':'01MB6YA20VTD170EK6RA9GCXRN','s_burst':'01MB6YA3A8T7Q2CFKN2MN541FZ','s_bite':'01MB6YDHHV4A3QQ6E38N6C891Q','s_siren':'01MB6YDK5PKTCVPATXHTPHSJM4','s_moon':'01MB6YDMQ05MR6AKY9ZCPM6XAC','s_truck':'01MB6YDNM4R3TQ5EYH5ZN1ECCV','s_cure':'01MB6YDQ3JWC7D93307EQCZZ80','s_slime':'01MB6YDQXNTX2W153N6FXAA3ZN','chest_open':'01MB6YF240VGKBNRVZRDT4AYD2','splash':'01MB6YF354EQXZPWJMX29A53PY','s_scream':'01MB6YF3Y4WB37BPCN49QXJY1Y'}
found={}
def walk(o):
    if isinstance(o,dict):
        if 'asset_map_entry' in o:
            e=o['asset_map_entry']; t=json.dumps(o)
            for k,i in ids.items():
                if i in t and k not in found: found[k]=e
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
    elif isinstance(o,str) and 'asset_map_entry' in o:
        for m in [o]+re.findall(r'\{.*\}',o,re.S):
            try: walk(json.loads(m)); break
            except Exception: pass
for l in open(log,encoding='utf8'):
    if 'asset_map_entry' in l:
        try: walk(json.loads(l))
        except Exception as x: pass
print('found',len(found),'missing',[k for k in ids if k not in found]); print(json.dumps(found.get('s_roar'))[:400])
# an entry may be {"key":{...}}
out={}
for k,e in found.items():
    if isinstance(e,str): e=json.loads(e)
    if 'url' not in e: e=list(e.values())[0]
    out[k]=e
os.makedirs('local-assets',exist_ok=True); os.makedirs('tools/raw',exist_ok=True)
def get(k):
    u=out[k]['url']; ext=os.path.splitext(u.split('?')[0])[1]; p=('tools/raw/' if k.startswith('icons_') else 'local-assets/')+k+ext
    if not os.path.exists(p):
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read(); open(p,'wb').write(r)
    return k,p,os.path.getsize(p)
with ThreadPoolExecutor(8) as ex:
    for r in ex.map(get,out): print(*r)
amap={k:v for k,v in out.items() if not k.startswith('icons_')}
old=json.load(open('../Hold the Bridge/asset_map.json',encoding='utf8')); src=old.get('assets',old)
import glob
for k in 's_rifle s_laser s_gate s_plasma s_fall s_flame s_win s_ice s_coin s_boom s_fail s_level s_zap s_power s_bad s_shotgun s_click s_rocket s_smack s_break s_stone'.split():
    amap[k]=src[k]
    for f in glob.glob('../Hold the Bridge/local-assets/'+k+'.*'): shutil.copy(f,'local-assets/')
if os.path.exists('asset_map.json'):
    cur=json.load(open('asset_map.json',encoding='utf8'))
    for k in ('ui_icons','boss_faces'):
        if k in cur: amap[k]=cur[k]
json.dump(amap,open('asset_map.json','w',encoding='utf8'),indent=1)
# atlas 8x5
C=192; order={'a':0,'b':9,'c':18,'d':27}; at=Image.new('RGBA',(C*8,C*5)); n=0
for s in 'abcd':
    im=Image.open('tools/raw/icons_%s.webp'%s).convert('RGBA'); Q=300; al=im.getchannel('A').resize((Q,Q),Image.BOX).point(lambda v:255 if v>30 else 0); px=al.load(); lab=Image.new('L',(Q,Q),255); lp=lab.load(); seen=set()
    for y in range(Q):
        for x in range(Q):
            if px[x,y] and (x,y) not in seen:
                st=[(x,y)]; seen.add((x,y)); pts=[]
                while st:
                    a,b=st.pop(); pts.append((a,b))
                    for c,d in ((a+1,b),(a-1,b),(a,b+1),(a,b-1),(a+1,b+1),(a-1,b-1),(a+1,b-1),(a-1,b+1)):
                        if 0<=c<Q and 0<=d<Q and px[c,d] and (c,d) not in seen: seen.add((c,d)); st.append((c,d))
                cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts); cell=int(cx*3//Q)+3*int(cy*3//Q)
                for p in pts: lp[p]=cell
    for cell in range(9):
        from PIL import ImageChops, ImageFilter
        mask=lab.point(lambda v:255 if v==cell else 0).filter(ImageFilter.MaxFilter(3)).resize(im.size,Image.BILINEAR); t=im.copy(); t.putalpha(ImageChops.darker(im.getchannel('A'),mask)); b=t.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); t=t.crop(b); k=(C-14)/max(t.size); t=t.resize((max(1,int(t.width*k)),max(1,int(t.height*k))),Image.LANCZOS)
        at.paste(t,((n%8)*C+(C-t.width)//2,(n//8)*C+(C-t.height)//2)); n+=1
at.save('local-assets/ui_icons.webp',quality=90,method=6); print('icons',n,os.path.getsize('local-assets/ui_icons.webp'))
pv=Image.new('RGB',at.size,(70,50,110)); pv.paste(at,(0,0),at); pv.resize((1152,720)).save(sys.argv[2])
