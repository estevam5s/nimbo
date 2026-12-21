from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
D='/private/tmp/claude-501/s/616480191447/scratchpad/nimbo-logo/'
f=TTFont('/private/tmp/claude-501/s/616480191447/scratchpad/nimbo/node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2')
f=instancer.instantiateVariableFont(f,{'wght':700})
gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm
def word(text,size,track=-0.03):
    pen=SVGPathPen(gs); x=0; s=size/upm
    for ch in text:
        g=cmap[ord(ch)]; gs[g].draw(TransformPen(pen,(s,0,0,-s,x,0))); x+=gs[g].width*s+track*size
    return pen.getCommands(), x-track*size
CY=161
ARC=f"M28 {CY}A100 100 0 0 1 228 {CY}H190A62 62 0 0 0 66 {CY}Z"
DOT=f"M128 {CY-34}a34 34 0 1 1 0 68a34 34 0 1 1 0-68Z"
def sym(a='#FF5E1F',d='#FFB02E',bg=None,inner=''):
    b=f'<rect width="256" height="256" rx="60" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">{b}<path fill="{a}" d="{ARC}"/><path fill="{d}" d="{DOT}"/></svg>'
open(D+'nimbo-simbolo.svg','w').write(sym())
open(D+'nimbo-icone.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="60" fill="#151414"/><g transform="translate(32 30) scale(.75)"><path fill="#FF5E1F" d="{ARC}"/><path fill="#FFB02E" d="{DOT}"/></g></svg>')
wp,ww=word('nimbo',176)
W=256+40+ww
for name,wc in [('nimbo-logo','#1D1A19'),('nimbo-logo-escuro','#F0E3DE')]:
    open(D+name+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256"><path fill="#FF5E1F" d="{ARC}"/><path fill="#FFB02E" d="{DOT}"/><g transform="translate(296 {CY+30})"><path fill="{wc}" d="{wp}"/></g></svg>')
open(D+'nimbo-mono.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256"><path fill="currentColor" d="{ARC}{DOT}"/><g transform="translate(296 {CY+30})"><path fill="currentColor" d="{wp}"/></g></svg>')
open(D+'nimbo-wordmark.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -150 {ww+8:.0f} 200"><path fill="#1D1A19" d="{wp}"/></svg>')
import json; json.dump({'arc':ARC,'dot':DOT,'word':wp,'ww':ww,'W':W,'cy':CY},open(D+'paths.json','w'))
print('ok',round(ww),round(W))
