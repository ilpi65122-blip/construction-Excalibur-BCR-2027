"""Generate the PLACEHOLDER illustrations for the home page (spec R-PH1, R-PH2).
Every file is labelled PLACEHOLDER and Illustration on the image itself. Run: python3 scripts/make-placeholders.py"""
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'placeholder')
W, H = 1600, 1000
INK = '#15171B'

def svg(body, w=W, h=H, label='PLACEHOLDER · Illustration'):
    tag = (f'<g font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="26">'
           f'<rect x="24" y="{h-70}" width="{len(label)*15+36}" height="46" rx="4" fill="#ffe066"/>'
           f'<text x="42" y="{h-38}" fill="{INK}">{label}</text></g>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" data-placeholder="true">{body}{tag}</svg>'

# one-point perspective room: back wall (bx0,by0)-(bx1,by1)
bx0, by0, bx1, by1 = 520, 300, 1080, 700

def room(wall='#9aa0a8', side='#8a9098', floor='#6f747c', ceil='#7d838b'):
    return (f'<rect width="{W}" height="{H}" fill="{ceil}"/>'
            f'<polygon points="0,{H} {bx0},{by1} {bx1},{by1} {W},{H}" fill="{floor}"/>'
            f'<polygon points="0,0 {bx0},{by0} {bx0},{by1} 0,{H}" fill="{side}"/>'
            f'<polygon points="{W},0 {bx1},{by0} {bx1},{by1} {W},{H}" fill="{side}"/>'
            f'<rect x="{bx0}" y="{by0}" width="{bx1-bx0}" height="{by1-by0}" fill="{wall}"/>')

def lerp(a, b, t): return a + (b - a) * t

def studs(n=7, color='#c7ccd3', width=7):
    out = ''
    for i in range(n):  # studs on the left side wall and the back wall
        t = (i + 0.5) / n
        x_top, y_top = lerp(0, bx0, t), lerp(0, by0, t)
        x_bot, y_bot = lerp(0, bx0, t), lerp(H, by1, t)
        out += f'<line x1="{x_top:.0f}" y1="{y_top:.0f}" x2="{x_bot:.0f}" y2="{y_bot:.0f}" stroke="{color}" stroke-width="{width*(1-t*0.6):.1f}"/>'
        xb = lerp(bx0, bx1, t)
        out += f'<line x1="{xb:.0f}" y1="{by0}" x2="{xb:.0f}" y2="{by1}" stroke="{color}" stroke-width="{width*0.4:.1f}"/>'
    out += f'<line x1="0" y1="{H-4}" x2="{bx0}" y2="{by1-2}" stroke="{color}" stroke-width="8"/><line x1="0" y1="4" x2="{bx0}" y2="{by0+2}" stroke="{color}" stroke-width="8"/>'
    return out

def insulation():
    return (f'<polygon points="0,30 {bx0},{by0+8} {bx0},{by1-8} 0,{H-30}" fill="#e8c34a" opacity=".85"/>'
            + ''.join(f'<path d="M{lerp(0,bx0,t):.0f},{lerp(30,by0+8,t):.0f} q12,{lerp(400,160,t):.0f} 0,{lerp(H-60,by1-16,t)-lerp(30,by0+8,t):.0f}" stroke="#c9a232" stroke-width="3" fill="none"/>' for t in [i/9 for i in range(1,9)]))

def boards(color='#e4e1d8', seams=True):
    out = f'<polygon points="0,0 {bx0},{by0} {bx0},{by1} 0,{H}" fill="{color}"/><rect x="{bx0}" y="{by0}" width="{bx1-bx0}" height="{by1-by0}" fill="{color}"/>'
    if seams:
        for t in (0.33, 0.66):
            out += f'<line x1="{lerp(0,bx0,t):.0f}" y1="{lerp(0,by0,t):.0f}" x2="{lerp(0,bx0,t):.0f}" y2="{lerp(H,by1,t):.0f}" stroke="#c9c4b6" stroke-width="3"/>'
            out += f'<line x1="{lerp(bx0,bx1,t):.0f}" y1="{by0}" x2="{lerp(bx0,bx1,t):.0f}" y2="{by1}" stroke="#c9c4b6" stroke-width="3"/>'
    return out

def ceiling_grid(color='#f4f4f2', line='#d5d5d0'):
    out = f'<polygon points="0,0 {bx0},{by0} {bx1},{by0} {W},0" fill="{color}"/>'
    for i in range(1, 6):
        t = i / 6
        out += f'<line x1="{lerp(0,W,t):.0f}" y1="0" x2="{lerp(bx0,bx1,t):.0f}" y2="{by0}" stroke="{line}" stroke-width="3"/>'
    for t in (0.25, 0.5, 0.75):
        y = lerp(0, by0, t)
        out += f'<line x1="{lerp(0,bx0,t):.0f}" y1="{y:.0f}" x2="{lerp(W,bx1,t):.0f}" y2="{y:.0f}" stroke="{line}" stroke-width="3"/>'
    return out

def lights():
    return ''.join(f'<rect x="{lerp(lerp(0,W,u),lerp(bx0,bx1,u),t)-40*(1-t*0.6):.0f}" y="{lerp(0,by0,t)-6:.0f}" width="{80*(1-t*0.6):.0f}" height="{14*(1-t*0.5):.0f}" fill="#fffbe6"/>' for t in (0.35, 0.7) for u in (0.3, 0.7))

def finished_walls():
    return (f'<polygon points="0,0 {bx0},{by0} {bx0},{by1} 0,{H}" fill="#eceae4"/>'
            f'<polygon points="{W},0 {bx1},{by0} {bx1},{by1} {W},{H}" fill="#e6e3dc"/>'
            f'<rect x="{bx0}" y="{by0}" width="{bx1-bx0}" height="{by1-by0}" fill="#f6f5f1"/>'
            f'<polygon points="0,{H} {bx0},{by1} {bx1},{by1} {W},{H}" fill="#b9ab93"/>'
            f'<rect x="{bx0+200}" y="{by0+70}" width="160" height="330" fill="#d8d4ca"/>')

def worker(x=1180, y=860, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})">'
            f'<rect x="-34" y="-250" width="68" height="120" rx="14" fill="#f2c200"/>'
            f'<rect x="-34" y="-205" width="68" height="12" fill="#d9dde2"/><rect x="-34" y="-175" width="68" height="12" fill="#d9dde2"/>'
            f'<circle cx="0" cy="-285" r="26" fill="#c99a7a"/><path d="M-30,-292 a30,26 0 0 1 60,0 z" fill="#f4f4f4"/>'
            f'<rect x="-30" y="-130" width="26" height="130" fill="#2f3a4a"/><rect x="4" y="-130" width="26" height="130" fill="#2f3a4a"/>'
            f'<rect x="-56" y="-240" width="22" height="100" rx="10" fill="#f2c200" transform="rotate(12 -45 -240)"/>'
            f'<rect x="34" y="-240" width="22" height="100" rx="10" fill="#f2c200" transform="rotate(-30 45 -240)"/></g>')

stages = [
    room() + f'<rect x="{bx0+120}" y="{by0}" width="40" height="{by1-by0}" fill="#80868e"/>',
    room() + studs(),
    room() + insulation() + studs() + boards('#e4e1d8')[:0] + f'<rect x="{bx0}" y="{by0}" width="{bx1-bx0}" height="{by1-by0}" fill="#e4e1d8"/>',
    room(floor='#7a7f86') + boards() + ceiling_grid(),
    finished_walls() + ceiling_grid() + lights(),
]
os.makedirs(OUT, exist_ok=True)
for i, body in enumerate(stages, 1):
    open(os.path.join(OUT, f'PH-TIMELAPSE-{i}.svg'), 'w').write(svg(body))
open(os.path.join(OUT, 'PH-BEFORE-1.svg'), 'w').write(svg(room() + insulation() + studs()))
open(os.path.join(OUT, 'PH-AFTER-1.svg'), 'w').write(svg(finished_walls() + ceiling_grid() + lights() + worker()))

# tower at dusk, 12 floors
TW, TH = 1000, 1400
floors = 12
b = f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a2e"/><stop offset=".7" stop-color="#2b3d63"/><stop offset="1" stop-color="#c77b4a"/></linearGradient></defs>'
b += f'<rect width="{TW}" height="{TH}" fill="url(#sky)"/><rect y="{TH-120}" width="{TW}" height="120" fill="#0b0f18"/>'
x0, x1, top, bot = 260, 740, 160, TH - 120
fh = (bot - top) / floors
b += f'<rect x="{x0}" y="{top}" width="{x1-x0}" height="{bot-top}" fill="#1c2638"/>'
for f in range(floors):
    y = top + f * fh
    b += f'<rect x="{x0}" y="{y+fh-6:.0f}" width="{x1-x0}" height="6" fill="#2c3a52"/>'
    for k in range(8):
        lit = (f * 7 + k * 3) % 5 == 0
        b += f'<rect x="{x0+18+k*57}" y="{y+16:.0f}" width="40" height="{fh-36:.0f}" fill="{"#f3d38a" if lit else "#33435f"}"/>'
open(os.path.join(OUT, 'PH-TOWER-DUSK.svg'), 'w').write(svg(b, TW, TH))
print('placeholders written to', os.path.normpath(OUT))
