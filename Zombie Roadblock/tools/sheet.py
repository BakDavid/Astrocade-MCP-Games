import sys,os
from PIL import Image
d,o=sys.argv[1:3]; L=[l for l in sys.argv[3:] if os.path.exists(f'{d}/{l}.jpg')]; W,H=432,768; im=Image.new('RGB',(W*len(L),H))
for i,l in enumerate(L): im.paste(Image.open(f'{d}/{l}.jpg').resize((W,H),Image.LANCZOS),(i*W,0))
im.save(f'{d}/{o}.jpg',quality=86); print(o,L)
