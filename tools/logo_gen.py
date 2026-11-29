# Draws game/logo.svg (the SLAM logo: Eli's dollar-sign circle, with STRESS LESS ABOUT MONEY around it).
# Run: python3 tools/logo_gen.py (writes logo.svg here), then rsvg-convert -w N -h N logo.svg -o icon-N.png for each size.
# Needs the font Archivo Black (Google Fonts, OFL). The PNG files are what the game serves; the SVG is the source.
import math
from PIL import ImageFont
F='/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf'
def ring(text,size,r,center_deg,bottom,track,fill,op=1):
    f=ImageFont.truetype(F,size)
    ws=[f.getlength(ch)+track for ch in text]; tot=sum(ws)-track
    out=[]; ang_tot=tot/r*180/math.pi
    pos=-tot/2
    for ch,w in zip(text,ws):
        mid=pos+(w-track)/2; pos+=w
        a=center_deg+(mid/r*180/math.pi)*(-1 if bottom else 1)
        rad=math.radians(a-90)
        x=256+r*math.cos(rad); y=256+r*math.sin(rad)
        rot=a+(180 if bottom else 0)
        if ch==' ': continue
        out.append(f'<text x="{x:.1f}" y="{y:.1f}" transform="rotate({rot:.1f} {x:.1f} {y:.1f})" font-family="Archivo Black" font-size="{size}" fill="{fill}" opacity="{op}" text-anchor="middle" dominant-baseline="central">{ch}</text>')
    return '\n'.join(out)
top=ring("STRESS LESS ABOUT MONEY",27,208,0,False,4,"#d7ecff")
bot=ring("★ LEVEL UP YOUR MONEY ★",21,208,180,True,4,"#bfe3ff",.95)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
<radialGradient id="bg" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#2f6bf0"/><stop offset="1" stop-color="#1640c4"/></radialGradient>
<linearGradient id="dol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1760"/><stop offset=".6" stop-color="#14238f"/><stop offset="1" stop-color="#2236e6"/></linearGradient>
</defs>
<circle cx="256" cy="256" r="254" fill="url(#bg)"/>
<circle cx="256" cy="256" r="240" fill="none" stroke="#bfe3ff" stroke-width="3" opacity=".9"/>
<circle cx="256" cy="256" r="176" fill="#1b4ad6" opacity=".35" stroke="#bfe3ff" stroke-width="2.5" stroke-opacity=".7"/>
{top}
{bot}
<text x="268" y="380" font-family="Archivo Black" font-size="330" fill="url(#dol)" text-anchor="middle" transform="rotate(-10 256 256)">$</text>
<text x="260" y="301" font-family="Archivo Black" font-size="96" fill="#071042" opacity=".6" text-anchor="middle" textLength="290" lengthAdjust="spacingAndGlyphs">SLAM</text>
<text x="256" y="296" font-family="Archivo Black" font-size="96" fill="#c4e6ff" text-anchor="middle" textLength="290" lengthAdjust="spacingAndGlyphs">SLAM</text>
</svg>'''
open('logo.svg','w').write(svg)
