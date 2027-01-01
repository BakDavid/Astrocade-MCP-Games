# Send staged files: reads the one-time upload links from the session log and matches them by exact file size.
import re,sys,os,glob,time,subprocess
t=open(sys.argv[1],encoding='utf8').read().replace('\\\\','\\').replace('\\"','"'); links={}
for m in re.finditer(r'"upload_id":"([\w-]+)","upload_url":"([^"]+/game_file/[^"]+)","method":"PUT","headers":\{"Content-Length":"(\d+)"\},"expires_at_seconds":(\d+)',t):
    if int(m[4])>time.time(): links[int(m[3])]=(m[1],m[2])
out={}
for f in ['index.html','game.js','asset_map.json']+sorted(glob.glob('src/*.js')):
    f=f.replace('\\','/'); n=os.path.getsize(f)
    if n not in links: print('no link',f,n); continue
    i,u=links[n]; r=subprocess.run(['curl','-s','-o',os.devnull,'-w','%{http_code}','-X','PUT','-T',f,u],capture_output=True,text=True).stdout; print(f,n,r,i)
