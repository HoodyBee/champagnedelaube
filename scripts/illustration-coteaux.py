# Dessine l'illustration du haut de l'accueil : public/illustrations/coteaux-vignes.svg
# Usage : python3 scripts/illustration-coteaux.py public/illustrations/coteaux-vignes.svg
# Création originale (décembre 2026) : coteaux, rangs de vignes et lignes de relief au trait doré.
# Illustration originale : coteaux et rangs de vignes au trait fin doré, dans l'esprit des lignes de relief.
import math, sys
W, H = 1600, 900
OR = "#BF9140"
def crete(x, a, f1, f2, ph, base):
    return base - a * (0.55 + 0.30 * math.sin(x / f1 + ph) + 0.15 * math.sin(x / f2 + ph * 1.7))
collines = [  # (amplitude, f1, f2, phase, base) : du fond vers l'avant
    (150, 260, 97, 0.6, 520),
    (170, 330, 120, 2.1, 640),
    (190, 300, 110, 4.0, 770),
    (150, 380, 140, 5.3, 900),
]
out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">',
       '<rect width="100%" height="100%" fill="#FEFCF7"/>',
       f'<g fill="none" stroke="{OR}" stroke-linecap="round" opacity="0.55">']
# Quelques lignes de relief dans le ciel, très légères.
for k in range(5):
    y0 = 120 + k * 46
    pts = " ".join(f"{x},{y0 + 10*math.sin(x/210 + k) + 6*math.sin(x/77 + 2*k):.1f}" for x in range(0, W + 1, 20))
    out.append(f'<polyline points="{pts}" stroke-width="0.8" opacity="0.18"/>')
for i, (a, f1, f2, ph, base) in enumerate(collines):
    ridge = [(x, crete(x, a, f1, f2, ph, base)) for x in range(0, W + 1, 10)]
    bas = H + 5
    poly = " ".join(f"{x},{y:.1f}" for x, y in ridge) + f" {W},{bas} 0,{bas}"
    cid = f"c{i}"
    out.append(f'<clipPath id="{cid}"><polygon points="{poly}"/></clipPath>')
    out.append(f'<polygon points="{poly}" fill="#FEFCF7" stroke="none"/>')
    op = 0.30 + 0.12 * i
    g = [f'<g clip-path="url(#{cid})" opacity="{op:.2f}">']
    # Rangs de vigne : lignes qui descendent la pente en éventail (perspective).
    centre = 300 + 350 * i
    for xb in range(-400, W + 400, 12 + 8 * i):
        xr = centre + (xb - centre) * 0.45
        yr = crete(xr, a, f1, f2, ph, base) - 4
        mx, my = (xb + xr) / 2 + 8, (bas + yr) / 2
        g.append(f'<path d="M{xb},{bas} Q{mx:.1f},{my:.1f} {xr:.1f},{yr:.1f}" stroke-width="0.7"/>')
    g.append("</g>")
    out += g
    # Ligne de crête, un peu plus marquée, et une ligne de relief parallèle.
    out.append(f'<polyline points="{" ".join(f"{x},{y:.1f}" for x, y in ridge)}" stroke-width="1.2" opacity="0.55"/>')
    out.append(f'<polyline points="{" ".join(f"{x},{y+18:.1f}" for x, y in ridge)}" stroke-width="0.6" opacity="0.25"/>')
out += ["</g>", "</svg>"]
open(sys.argv[1], "w").write("\n".join(out))
