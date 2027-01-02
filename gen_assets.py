from PIL import Image, ImageDraw, ImageFont
import glob
SAGE=(100,131,108); BG=(248,248,246); INK=(32,37,34)
font_path = (glob.glob('/usr/share/fonts/**/Inter*Bold*.[ot]tf', recursive=True) + glob.glob('/usr/share/fonts/**/*Sans*Bold*.ttf', recursive=True))[0]
def icon(size, scale=1.0):
    S=1024; im=Image.new('RGB',(S,S),SAGE); d=ImageDraw.Draw(im)
    def r(x0,y0,x1,y1,rad):
        f=lambda v: 512+(v-512)*scale
        d.rounded_rectangle([f(x0),f(y0),f(x1),f(y1)], rad*scale, fill=BG)
    r(232,482,792,542,10); r(250,342,330,682,36); r(694,342,774,682,36); r(168,412,234,612,30); r(790,412,856,612,30)
    return im.resize((size,size), Image.LANCZOS)
for name,size,scale in [('icon-192',192,1),('icon-512',512,1),('icon-maskable-512',512,.78),('apple-touch-icon',180,1),('favicon',64,1.1)]:
    icon(size,scale).save(f'public/icons/{name}.png')
tags=[]
# (css width, css height, pixel ratio) of current iPhones
for w,h,r in [(320,568,2),(375,667,2),(414,896,2),(375,812,3),(390,844,3),(393,852,3),(402,874,3),(420,912,3),(428,926,3),(430,932,3),(440,956,3),(414,896,3)]:
    W,H=w*r,h*r; im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
    d.text((W/2,H/2),'HABIT.',font=ImageFont.truetype(font_path,int(34*r)),fill=INK,anchor='mm')
    im.save(f'public/splash/splash-{W}x{H}.png',optimize=True)
    tags.append(f'    <link rel="apple-touch-startup-image" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)" href="./splash/splash-{W}x{H}.png" />')
open('index.html','w').write(f'''<!doctype html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#F8F8F6" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="HABIT." />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <title>HABIT.</title>
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" href="./icons/favicon.png" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />
{chr(10).join(tags)}
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
''')
