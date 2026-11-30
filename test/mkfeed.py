# builds a fake camera feed (y4m) of a classroom holding up صقرقر cards
import random, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageOps
random.seed(4)
W,H=1280,720
bg=Image.new("RGB",(W,H),(200,190,170)); d=ImageDraw.Draw(bg)
for i in range(60): x=random.randint(0,W); y=random.randint(0,H); r=random.randint(20,90); c=tuple(random.randint(60,220) for _ in range(3)); d.ellipse((x-r,y-r,x+r,y+r),fill=c)
plan=[(1,0,140),(2,90,120),(3,180,110),(4,270,100),(5,0,90),(6,90,80),(7,180,130),(8,270,95)]
pos=[(150,160),(450,140),(760,170),(1080,160),(170,480),(470,500),(780,470),(1090,500)]
exp={}
for (n,rot,sz),(x,y) in zip(plan,pos):
    m=Image.open(f"cards/m{n}.png").convert("RGB"); m=ImageOps.expand(m,border=m.width//7,fill="white")
    m=m.resize((sz,sz)); tilt=random.uniform(-12,12); m=m.rotate(rot+tilt,expand=True,fillcolor=(255,255,255),resample=Image.BICUBIC)
    mask=Image.new("L",m.size,0); ImageDraw.Draw(mask).rectangle((0,0)+m.size,fill=255); mask=m.convert("L").point(lambda v:255); 
    bg.paste(m,(x-m.width//2,y-m.height//2))
    exp[n]={0:0,90:1,180:2,270:3}[rot]
bg=bg.filter(ImageFilter.GaussianBlur(0.8))
bg.save("cards/frame.png"); print(exp)
subprocess.run(["ffmpeg","-y","-loglevel","error","-loop","1","-i","cards/frame.png","-t","3","-r","10","-pix_fmt","yuv420p","cards/feed.y4m"],check=True)
