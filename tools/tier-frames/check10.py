import cairosvg,io,re,sys,glob
import numpy as np
from PIL import Image,ImageDraw
D=sys.argv[1]; names=sys.argv[3:]; S=420
tiles=[]
for n in names:
    s=open(f'{D}/{n}-all.svg').read()
    wide=re.sub(r'viewBox="[^"]*" width="[^"]*" height="[^"]*"','viewBox="0 0 240 240" width="240" height="240"',s,count=1)
    im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=wide.encode(),output_width=S,output_height=S))).convert('RGBA')
    a=np.array(im)[:,:,3]; ys,xs=np.nonzero(a>40); r=np.hypot(xs+.5-S/2,ys+.5-S/2)*240/S
    print(n,'max r %.1f'%r.max(),'beyond94',int((r>94).sum()))
    base=Image.new('RGBA',(S,S),(52,58,110,255));d=ImageDraw.Draw(base);fr=66*S/240
    d.ellipse((S/2-fr,S/2-fr,S/2+fr,S/2+fr),fill=(150,170,220,255));base.alpha_composite(im)
    g=94*S/240;ImageDraw.Draw(base).ellipse((S/2-g,S/2-g,S/2+g,S/2+g),outline=(255,80,80,255))
    c=int(96*S/240);tiles.append(base.crop((S//2-c,S//2-c,S//2+c,S//2+c)))
w=tiles[0].width;cols=3;rows=(len(tiles)+2)//3
sheet=Image.new('RGB',(w*cols,w*rows))
for i,t in enumerate(tiles): sheet.paste(t,((i%cols)*w,(i//cols)*w))
sheet.save(sys.argv[2],quality=90)
