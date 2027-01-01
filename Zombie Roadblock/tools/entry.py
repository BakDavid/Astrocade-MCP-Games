import json,sys
m=json.load(open('asset_map.json',encoding='utf8')); m[sys.argv[1]]={'url':sys.argv[2],'type':'image'}; json.dump(m,open('asset_map.json','w',encoding='utf8'),indent=1)
