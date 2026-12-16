"""遺物/流派徽章的綠幕(或黑底)去背 —— 2026-12-15 處理那 234 張用的就是這一支。
用法: python3 tools/clean-relic.py 原圖資料夾/ 輸出資料夾/   (輸出 192px 透明 PNG)
STRICT:主體本身是綠色的(只從四邊 flood);CIRCLE:背景跟主體混在一起,改裁成圓形。

綠幕/黑底去背:邊緣估背景色 → 從四邊 flood → 綠底再清掉內部純綠 → 邊緣去溢色 → 裁切置中"""
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def key(path, size=192, pad=0.04, strict=False):
    im=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    h,w,_=im.shape
    # 外面多一圈白框(圖被生成成一張有白邊的卡片)→ 先往內裁到背景
    q=h//12; inner=np.median(np.concatenate([im[q:q+4].reshape(-1,3),im[-q-4:-q].reshape(-1,3)]),0)
    framed = inner[1] > max(inner[0],inner[2]) + 25
    while framed and np.median(np.concatenate([im[:4].reshape(-1,3),im[-4:].reshape(-1,3)]),0).min() > 230 and h > 200:
        k=max(4,h//60); im=im[k:-k,k:-k]; h,w,_=im.shape
        cropped=True
    if 'cropped' in dir():   # 白框是圓角的,再多裁一點把四個角的白邊去掉
        k=h//22; im=im[k:-k,k:-k]; h,w,_=im.shape
    if os.path.basename(path) in CIRCLE:   # 背景跟主體混在一起去不乾淨:裁成圓形徽章
        img=Image.fromarray(im.astype(np.uint8)).convert('RGBA')
        yy,xx=np.mgrid[:h,:w]; r=np.hypot(xx-w/2,yy-h/2)/(min(h,w)/2)
        img.putalpha(Image.fromarray((np.clip((0.97-r)/0.03,0,1)*255).astype(np.uint8)))
        return img.resize((size,size),Image.LANCZOS)
    edge=np.concatenate([im[:6].reshape(-1,3),im[-6:].reshape(-1,3),im[:,:6].reshape(-1,3),im[:,-6:].reshape(-1,3)])
    bg=np.median(edge,0)
    R,G,B=im[...,0],im[...,1],im[...,2]
    dist=np.sqrt(((im-bg)**2).sum(-1))
    green = bg[1] > max(bg[0],bg[2]) + 25
    if strict:
        cand = dist < 34
        lab,n=nd.label(cand)
        border=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
        bgm=np.isin(lab,border[border>0])
        return finish(im,bgm,dist,h,w,size,pad)
    if green:
        gx = G - np.maximum(R,B)              # 綠的程度
        bgx = bg[1]-max(bg[0],bg[2])
        cand = (dist < 70) | (gx > bgx*0.55)
    else:
        cand = dist < 40
    lab,n=nd.label(cand)
    border=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
    bgm=np.isin(lab,border[border>0])
    if green:  # 被包住的純背景色小洞也清掉
        hole = (dist < 24) & ~bgm
        hl, hn = nd.label(hole)
        if hn:
            sizes = nd.sum(hole, hl, range(1, hn+1))
            md = nd.mean(dist, hl, range(1, hn+1))
            small = np.isin(hl, 1+np.where((sizes < h*w*0.05) | (np.asarray(md) < 20))[0])
            bgm |= small
    return finish(im,bgm,dist,h,w,size,pad,green,gx if green else None,bgx if green else 0)

def finish(im,bgm,dist,h,w,size,pad,green=False,gx=None,bgx=0):
    R,G,B=im[...,0],im[...,1],im[...,2]
    # 柔邊:背景旁 2px 的帶子依距離給半透明
    band = nd.binary_dilation(bgm, iterations=2) & ~bgm
    a = np.where(bgm, 0.0, 1.0)
    if green:
        soft = np.clip((dist-30)/70,0,1) * np.clip(1-(gx-bgx*0.3)/(bgx*0.6+1e-3),0,1)
    else:
        soft = np.clip((dist-20)/60,0,1)
    a = np.where(band, np.minimum(a, np.maximum(soft,0.0)), a)
    a = nd.uniform_filter(a,3)*0.5 + a*0.5
    a = np.where(bgm, 0, a)
    out=im.copy()
    if green:  # 去溢色:只在靠近邊的那一圈
        near = nd.binary_dilation(bgm, iterations=4) & ~bgm
        mx=np.maximum(R,B)
        out[...,1]=np.where(near & (G>mx), mx+(G-mx)*0.25, G)
    rgba=np.dstack([out, a*255]).clip(0,255).astype(np.uint8)
    img=Image.fromarray(rgba,'RGBA')
    bb=img.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox() or (0,0,w,h)
    img=img.crop(bb)
    s=max(img.size); p=int(s*pad); c=Image.new('RGBA',(s+2*p,s+2*p),(0,0,0,0))
    c.paste(img,((s-img.size[0])//2+p,(s-img.size[1])//2+p),img)
    return c.resize((size,size),Image.LANCZOS)

STRICT={'school-ganzhi.png'}
CIRCLE={'relic-baguaChain.png'}
if __name__=='__main__':
    src,dst=sys.argv[1],sys.argv[2]; os.makedirs(dst,exist_ok=True)
    for f in sorted(os.listdir(src)):
        if f.endswith('.png'): key(os.path.join(src,f), strict=f in STRICT).save(os.path.join(dst,f))
