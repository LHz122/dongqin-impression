"""Render 3D product promotional spots for Dongqin Impression using ModernGL + FFmpeg.
Usage:
  python tools/studio/render_spots.py --preview [--spot notebook|glass|tote|all]
  python tools/studio/render_spots.py [--spot notebook|glass|tote|all]
"""
from pathlib import Path
import sys
import subprocess
from math import sin, cos, pi
import numpy as np
from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here / 'packages'))
import imageio_ffmpeg
import moderngl as gl

W, H = 1280, 720
FPS = 30
SHOT_DUR = 3.0
TOTAL_SHOTS = 4
DURATION = SHOT_DUR * TOTAL_SHOTS
TOTAL_FRAMES = int(FPS * DURATION)

fontdir = 'C:/Windows/Fonts/'


def get_font(size, name='msyhbd.ttc'):
    return ImageFont.truetype(fontdir + name, size)


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3.0 - 2.0 * x)


def ease_out(x):
    x = min(1.0, max(0.0, x))
    return 1.0 - (1.0 - x) ** 3


def draw_clock_tower(d, cx, base_y, scale, color, stroke=4):
    """Draw clean architectural line-art of NEUQ red-brick clock tower + waves + gulls."""
    s = scale
    # Main horizontal building wings
    d.rectangle([cx - 340 * s, base_y - 160 * s, cx + 340 * s, base_y], outline=color, width=stroke)
    d.line([(cx - 360 * s, base_y - 160 * s), (cx + 360 * s, base_y - 160 * s)], fill=color, width=stroke + 1)
    # Wing windows
    for wx in (-280, -225, -170, 170, 225, 280):
        for wy in (base_y - 125 * s, base_y - 68 * s):
            d.rectangle([cx + (wx - 16) * s, wy, cx + (wx + 16) * s, wy + 34 * s], outline=color, width=max(2, stroke - 1))
    # Central tower shaft
    d.rectangle([cx - 95 * s, base_y - 410 * s, cx + 95 * s, base_y], fill=None, outline=color, width=stroke + 1)
    # Pitched pediment & spire
    d.polygon([(cx - 112 * s, base_y - 410 * s), (cx, base_y - 525 * s), (cx + 112 * s, base_y - 410 * s)], outline=color, width=stroke + 1)
    d.line([(cx, base_y - 525 * s), (cx, base_y - 585 * s)], fill=color, width=stroke)
    # Clock dial
    r = 44 * s
    cy = base_y - 315 * s
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=stroke)
    d.line([(cx, cy), (cx, cy - 28 * s)], fill=color, width=stroke)
    d.line([(cx, cy), (cx + 22 * s, cy + 12 * s)], fill=color, width=stroke)
    # Arched entrance
    d.arc([cx - 46 * s, base_y - 120 * s, cx + 46 * s, base_y - 28 * s], 180, 0, fill=color, width=stroke)
    d.line([(cx - 46 * s, base_y - 74 * s), (cx - 46 * s, base_y)], fill=color, width=stroke)
    d.line([(cx + 46 * s, base_y - 74 * s), (cx + 46 * s, base_y)], fill=color, width=stroke)
    # Mid tower windows
    for wx in (-42, 0, 42):
        d.rectangle([cx + (wx - 13) * s, base_y - 235 * s, cx + (wx + 13) * s, base_y - 180 * s], outline=color, width=max(2, stroke - 1))
    # Stylized ocean waves below building
    xs = np.linspace(cx - 390 * s, cx + 390 * s, 200)
    for row_i in range(4):
        amp = (18 - row_i * 2.5) * s
        phase = row_i * 0.9
        ys = base_y + (34 + row_i * 34) * s + amp * np.sin((xs - cx) / (58 * s) + phase)
        pts = list(zip(xs.astype(int).tolist(), ys.astype(int).tolist()))
        d.line(pts, fill=color, width=max(2, stroke - (row_i > 1)))
    # Flying gulls
    for gx, gy, gs in [(cx - 235 * s, base_y - 430 * s, 0.9 * s), (cx + 225 * s, base_y - 470 * s, 0.72 * s), (cx + 150 * s, base_y - 385 * s, 0.52 * s)]:
        pts = []
        for j in range(41):
            t = j / 20.0 - 1.0
            pts.append((int(gx + t * 72 * gs), int(gy + (t * 18 - 32 * (sin(pi * abs(t)) ** 0.8)) * gs)))
        d.line(pts, fill=color, width=max(2, int(stroke * 0.9)))


def make_notebook_cover_texture(ctx):
    """High-res notebook cover: RGB color + Alpha gold-foil mask."""
    W_t, H_t = 1600, 2100
    # Base subtle navy fabric texture
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 3.0, (H_t, W_t, 1)).astype(np.float32)
    base = np.zeros((H_t, W_t, 4), dtype=np.uint8)
    base[:, :, 0] = np.clip(18 + noise[:, :, 0], 10, 35)
    base[:, :, 1] = np.clip(40 + noise[:, :, 0], 26, 56)
    base[:, :, 2] = np.clip(74 + noise[:, :, 0], 56, 94)
    base[:, :, 3] = 0  # alpha=0 means matte navy cloth; alpha=255 means metallic gold foil

    foil = Image.new('L', (W_t, H_t), 0)
    d = ImageDraw.Draw(foil)
    # Minimalist outer gold frame
    d.rectangle([110, 110, W_t - 110, H_t - 110], outline=255, width=4)
    d.rectangle([128, 128, W_t - 128, H_t - 128], outline=180, width=2)
    # Typography top
    d.text((W_t // 2, 340), 'N E U Q', font=get_font(126, 'georgiab.ttf'), fill=255, anchor='mm')
    d.text((W_t // 2, 460), 'D O N G Q I N   I M P R E S S I O N', font=get_font(30, 'arialbd.ttf'), fill=235, anchor='mm')
    d.line([(W_t // 2 - 220, 520), (W_t // 2 + 220, 520)], fill=220, width=3)
    # Architectural clock tower & waves in gold foil
    draw_clock_tower(d, W_t // 2, 1340, 1.38, 255, stroke=6)
    # Bottom label
    d.text((W_t // 2, 1785), 'EST. 1987  ·  CAMPUS EDITION', font=get_font(28, 'arialbd.ttf'), fill=220, anchor='mm')

    foil_arr = np.array(foil, dtype=np.uint8)
    base[:, :, 3] = foil_arr
    # Gold pigment RGB where foil is present
    m = foil_arr > 20
    base[m, 0] = 224
    base[m, 1] = 186
    base[m, 2] = 112

    img = Image.fromarray(base, 'RGBA')
    tex = ctx.texture(img.size, 4, img.tobytes())
    tex.build_mipmaps()
    tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
    return tex


def make_glass_wrap_texture(ctx):
    """360-degree frosted glass cup ocean waves & flying gulls wrap."""
    img = Image.new('RGBA', (2400, 2048), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    d.text((1200, 560), 'N E U Q', font=get_font(96, 'georgiab.ttf'), fill='#143764', anchor='mm')
    d.text((1200, 675), 'COASTAL FROSTED GLASS · 400 mL', font=get_font(24, 'arialbd.ttf'), fill='#29598a', anchor='mm')
    # Flying gulls
    for cx, cy, s in [(1310, 960, 1.1), (1120, 1080, 0.72), (910, 1170, 0.45), (1490, 1040, 0.55)]:
        bird = []
        for j in range(121):
            t = j / 60.0 - 1.0
            bird.append((cx + int(t * 115 * s), cy + int((t * 28 - 46 * (sin(pi * abs(t)) ** 0.78)) * s)))
        d.line(bird, fill='#164377', width=max(4, int(10 * s)))
    # Multi-layered stylized waves around entire cylinder
    x = np.arange(0, 2401)
    palette = ['#8bbde0', '#5897c7', '#2f6ea8', '#17487a', '#133158']
    for j, color in enumerate(palette):
        y = 1340 + j * 88 + 68 * np.sin(x * pi / 300.0 - j * 0.7) + 24 * np.cos(x * pi / 100.0 + j * 0.6)
        pts = list(zip(x.tolist(), y.astype(int).tolist()))
        d.polygon(pts + [(2400, 1980), (0, 1980)], fill=color)
        for dy, lw in [(0, 11), (24, 5)]:
            d.line([(a, b + dy) for a, b in pts], fill='#faf8f4', width=lw)
    tex = ctx.texture(img.size, 4, img.tobytes())
    tex.build_mipmaps()
    tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
    return tex


def make_tote_canvas_texture(ctx):
    """Warm natural cotton canvas + crisp navy clock-tower & sea line art."""
    W_t, H_t = 1800, 2000
    rng = np.random.default_rng(19)
    # Subtle woven cotton canvas texture
    y_grid = np.sin(np.arange(H_t)[:, None] * 0.9) * 2.5
    x_grid = np.cos(np.arange(W_t)[None, :] * 0.9) * 2.5
    grain = rng.normal(0, 2.8, (H_t, W_t))
    weave = y_grid + x_grid + grain
    arr = np.zeros((H_t, W_t, 4), dtype=np.uint8)
    arr[:, :, 0] = np.clip(241 + weave, 224, 250)
    arr[:, :, 1] = np.clip(234 + weave, 216, 245)
    arr[:, :, 2] = np.clip(221 + weave, 202, 236)
    arr[:, :, 3] = 255

    img = Image.fromarray(arr, 'RGBA')
    d = ImageDraw.Draw(img)
    navy = '#16345c'
    # Top brand header
    d.text((W_t // 2, 340), 'N E U Q', font=get_font(124, 'georgiab.ttf'), fill=navy, anchor='mm')
    d.text((W_t // 2, 455), 'DONGQIN IMPRESSION  ·  SHANHAI TOTE', font=get_font(28, 'arialbd.ttf'), fill='#2b4c77', anchor='mm')
    # Clock tower + ocean waves illustration
    draw_clock_tower(d, W_t // 2, 1340, 1.55, navy, stroke=7)
    # Bottom minimal rule & caption
    d.line([(320, 1665), (W_t - 320, 1665)], fill=navy, width=3)
    d.text((W_t // 2, 1735), '山海相伴  ·  东北大学秦皇岛分校校园文创', font=get_font(34, 'msyhbd.ttc'), fill=navy, anchor='mm')

    tex = ctx.texture(img.size, 4, img.tobytes())
    tex.build_mipmaps()
    tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
    return tex


def make_title_cards(ctx, copy_list):
    cards = []
    for eyebrow, title, subtitle in copy_list:
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        x = 84
        # Eyebrow bar + uppercase label
        d.rectangle([x, 196, x + 32, 199], fill='white')
        d.text((x + 46, 197), eyebrow, font=get_font(20, 'arialbd.ttf'), anchor='lm', fill='white')
        # Main title
        d.text((x - 2, 286), title, font=get_font(62, 'msyhbd.ttc'), anchor='lm', fill='white')
        # Subtitle
        d.text((x, 370), subtitle, font=get_font(28, 'msyh.ttc'), anchor='lm', fill='white')
        tex = ctx.texture(img.size, 4, img.tobytes())
        tex.filter = (gl.LINEAR, gl.LINEAR)
        cards.append(tex)
    return cards


def build_box_mesh(ctx, prog, sx, sy, sz, cx=0.0, cy=0.0, cz=0.0):
    """Subdivided 3D box mesh with clean UVs (front face z=+sz/2 maps cleanly 0..1)."""
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    faces = [
        # (normal, u_axis, v_axis, origin)
        ((0, 0, 1), (1, 0, 0), (0, -1, 0), (cx - hx, cy + hy, cz + hz), sx, sy),   # Front (+Z)
        ((0, 0, -1), (-1, 0, 0), (0, -1, 0), (cx + hx, cy + hy, cz - hz), sx, sy), # Back (-Z)
        ((1, 0, 0), (0, 0, -1), (0, -1, 0), (cx + hx, cy + hy, cz + hz), sz, sy),  # Right (+X)
        ((-1, 0, 0), (0, 0, 1), (0, -1, 0), (cx - hx, cy + hy, cz - hz), sz, sy),  # Left (-X)
        ((0, 1, 0), (1, 0, 0), (0, 0, 1), (cx - hx, cy + hy, cz - hz), sx, sz),    # Top (+Y)
        ((0, -1, 0), (1, 0, 0), (0, 0, -1), (cx - hx, cy - hy, cz + hz), sx, sz),  # Bottom (-Y)
    ]
    verts = []
    indices = []
    base_idx = 0
    for n, ua, va, orig, uw, vh in faces:
        for j, v in enumerate((0.0, 1.0)):
            for i, u in enumerate((0.0, 1.0)):
                px = orig[0] + ua[0] * u * uw + va[0] * v * vh
                py = orig[1] + ua[1] * u * uw + va[1] * v * vh
                pz = orig[2] + ua[2] * u * uw + va[2] * v * vh
                verts.extend([px, py, pz, n[0], n[1], n[2], u, v])
        indices.extend([base_idx, base_idx + 2, base_idx + 1, base_idx + 1, base_idx + 2, base_idx + 3])
        base_idx += 4
    vbo = ctx.buffer(np.array(verts, dtype='f4').tobytes())
    ibo = ctx.buffer(np.array(indices, dtype='u4').tobytes())
    return ctx.vertex_array(prog, [(vbo, '3f 3f 2f', 'point', 'normal', 'tex')], ibo)


def build_lathe_mesh(ctx, prog, profile, count=240, y_top=2.4, y_span=4.8):
    p = np.array(profile, dtype='f4')
    tr = np.gradient(p, axis=0)
    tr /= np.maximum(1e-6, np.linalg.norm(tr, axis=1, keepdims=True))
    angles = np.linspace(-pi, pi, count + 1)
    data = []
    for (radius, y), (dr, dy) in zip(p, tr):
        z = np.ones(count + 1)
        data.append(
            np.stack(
                [
                    radius * np.sin(angles),
                    z * y,
                    radius * np.cos(angles),
                    dy * np.sin(angles),
                    -dr * z,
                    dy * np.cos(angles),
                    angles / (2 * pi) + 0.5,
                    (y_top - y) * z / y_span,
                ],
                axis=1,
            )
        )
    ids = np.arange((len(profile) - 1) * (count + 1)).reshape(-1, count + 1)[:, :-1].ravel()
    idx = np.stack([ids, ids + 1, ids + count + 1, ids + 1, ids + count + 2, ids + count + 1], axis=1)
    return ctx.vertex_array(
        prog,
        [(ctx.buffer(np.array(data, dtype='f4').tobytes()), '3f 3f 2f', 'point', 'normal', 'tex')],
        ctx.buffer(idx.astype('u4').tobytes()),
    )


def build_cylinder_mesh(ctx, prog, r, h, cx=0.0, cy=0.0, cz=0.0, tilt_z=0.0, segs=64):
    """Vertical cylinder with optional Z-tilt (for pen & glass straw)."""
    angles = np.linspace(0, 2 * pi, segs + 1)
    ys = np.linspace(-h / 2.0, h / 2.0, 12)
    ct, st = cos(tilt_z), sin(tilt_z)
    rows = []
    for y in ys:
        px0 = r * np.sin(angles)
        pz0 = r * np.cos(angles)
        nx0 = np.sin(angles)
        nz0 = np.cos(angles)
        # Rotate around Z
        px = cx + px0 * ct - y * st
        py = cy + px0 * st + y * ct
        pz = cz + pz0
        nx = nx0 * ct
        ny = nx0 * st
        nz = nz0
        u = angles / (2 * pi)
        v = np.full_like(angles, (h / 2.0 - y) / h)
        rows.append(np.stack([px, py, pz, nx, ny, nz, u, v], axis=1))
    ids = np.arange((len(ys) - 1) * (segs + 1)).reshape(-1, segs + 1)[:, :-1].ravel()
    idx = np.stack([ids, ids + 1, ids + segs + 1, ids + 1, ids + segs + 2, ids + segs + 1], axis=1)
    return ctx.vertex_array(
        prog,
        [(ctx.buffer(np.array(rows, dtype='f4').tobytes()), '3f 3f 2f', 'point', 'normal', 'tex')],
        ctx.buffer(idx.astype('u4').tobytes()),
    )


def build_soft_tote_mesh(ctx, prog):
    """Curved organic 3D canvas tote bag body with gentle cloth puffiness."""
    nu, nv = 40, 36
    # Front and back curved shells + side gussets + bottom
    verts = []
    indices = []

    def add_panel(side_sign):
        base_i = len(verts) // 8
        for j in range(nv + 1):
            v = j / nv  # 0 top -> 1 bottom
            y = 1.55 - v * 3.35
            # Slight taper narrower near bottom
            half_w = 1.48 - 0.14 * (v ** 1.4)
            # Soft pillow puff in center
            puff_v = sin(pi * min(1.0, max(0.0, v * 0.94 + 0.03)))
            for i in range(nu + 1):
                u = i / nu
                x = (u * 2.0 - 1.0) * half_w * side_sign
                puff_u = sin(pi * u) ** 0.7
                z = side_sign * (0.28 + 0.24 * puff_u * puff_v)
                # Subtle fabric ripple
                z += side_sign * 0.025 * sin(u * 3.0 * pi) * sin(v * pi)
                nx = side_sign * (u * 2.0 - 1.0) * 0.22
                ny = (0.5 - v) * 0.12
                nz = side_sign * 0.96
                nl = (nx * nx + ny * ny + nz * nz) ** 0.5
                verts.extend([x, y, z, nx / nl, ny / nl, nz / nl, u, v])
        for j in range(nv):
            for i in range(nu):
                a = base_i + j * (nu + 1) + i
                b = a + 1
                c = a + (nu + 1)
                d = c + 1
                if side_sign > 0:
                    indices.extend([a, c, b, b, c, d])
                else:
                    indices.extend([a, b, c, b, d, c])

    add_panel(1.0)
    add_panel(-1.0)

    # Left & Right side gussets
    for x_sign in (-1.0, 1.0):
        base_i = len(verts) // 8
        for j in range(nv + 1):
            v = j / nv
            y = 1.55 - v * 3.35
            half_w = 1.48 - 0.14 * (v ** 1.4)
            for k, z_sign in enumerate((-1.0, 1.0)):
                z = z_sign * 0.28
                verts.extend([x_sign * half_w, y, z, x_sign, 0.0, 0.0, 0.05, v])
        for j in range(nv):
            a = base_i + j * 2
            b = a + 1
            c = a + 2
            d = a + 3
            if x_sign > 0:
                indices.extend([a, b, c, b, d, c])
            else:
                indices.extend([a, c, b, b, c, d])

    # Bottom panel
    base_i = len(verts) // 8
    bw = 1.34
    for z_val in (-0.28, 0.28):
        for x_val in (-bw, bw):
            verts.extend([x_val, -1.80, z_val, 0.0, -1.0, 0.0, 0.1, 0.95])
    indices.extend([base_i, base_i + 1, base_i + 2, base_i + 1, base_i + 3, base_i + 2])

    vbo = ctx.buffer(np.array(verts, dtype='f4').tobytes())
    ibo = ctx.buffer(np.array(indices, dtype='u4').tobytes())
    return ctx.vertex_array(prog, [(vbo, '3f 3f 2f', 'point', 'normal', 'tex')], ibo)


def build_tote_strap_mesh(ctx, prog, z_offset):
    """Arching flat navy cotton webbing handle strap."""
    steps = 48
    half_thick_z = 0.045
    half_width_r = 0.095
    verts = []
    indices = []

    def strap_pt(t):
        ang = pi * (1.0 - t)  # pi -> 0
        x = 0.68 * cos(ang)
        y = 1.48 + 1.28 * (sin(ang) ** 0.85)
        return x, y

    # Build ribbon with thickness along radial & Z
    ring_offsets = [
        (-half_width_r, -half_thick_z, -1, 0),
        (half_width_r, -half_thick_z, 1, 0),
        (half_width_r, half_thick_z, 0, 1),
        (-half_width_r, half_thick_z, 0, -1),
    ]
    for s_i in range(steps + 1):
        t = s_i / steps
        x, y = strap_pt(t)
        x2, y2 = strap_pt(min(1.0, t + 0.005))
        tx, ty = x2 - x, y2 - y
        tl = max(1e-5, (tx * tx + ty * ty) ** 0.5)
        # In-plane normal pointing outward from arch
        rx, ry = -ty / tl, tx / tl
        for dr, dz, _, _ in ring_offsets:
            px = x + rx * dr
            py = y + ry * dr
            pz = z_offset + dz
            nx = rx * (1.0 if dr >= 0 else -1.0) * 0.65
            ny = ry * (1.0 if dr >= 0 else -1.0) * 0.65
            nz = (1.0 if dz >= 0 else -1.0) * 0.76
            nl = max(1e-5, (nx * nx + ny * ny + nz * nz) ** 0.5)
            verts.extend([px, py, pz, nx / nl, ny / nl, nz / nl, t, 0.5])

    for s_i in range(steps):
        base = s_i * 4
        nxt = base + 4
        for k in range(4):
            k2 = (k + 1) % 4
            indices.extend([base + k, nxt + k, base + k2, base + k2, nxt + k, nxt + k2])

    vbo = ctx.buffer(np.array(verts, dtype='f4').tobytes())
    ibo = ctx.buffer(np.array(indices, dtype='u4').tobytes())
    return ctx.vertex_array(prog, [(vbo, '3f 3f 2f', 'point', 'normal', 'tex')], ibo)


def arc_pts(x, y, r, a, b, n=12):
    return [(x + r * cos(t), y + r * sin(t)) for t in np.linspace(a, b, n)]


def setup_context():
    ctx = gl.create_standalone_context()
    fbo = ctx.simple_framebuffer((W, H), components=3, samples=4)
    out = ctx.simple_framebuffer((W, H), components=3)
    fbo.use()
    ctx.enable(gl.BLEND)
    ctx.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA

    vs = '''#version 330
    out vec2 uv;
    void main(){
      uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
    }'''

    bg = ctx.program(
        vertex_shader=vs,
        fragment_shader='''#version 330
        in vec2 uv; out vec4 col;
        uniform float time, aspect, center, stage, theme;
        float gauss(float x){ return exp(-x*x); }
        void main(){
          vec2 p = vec2((uv.x - center) * aspect, uv.y - 0.5);
          float a = time * 0.72;
          float r = length(p * vec2(0.65, 1.0));
          // Theme 0: Navy & Warm Gold/Cream (Notebook)
          // Theme 1: Coastal Mist Blue & Ice White (Glass)
          // Theme 2: Warm Linen Cream & Deep Navy (Tote)
          vec3 lightC = theme < 0.5 ? vec3(0.98, 0.968, 0.945)
                      : (theme < 1.5 ? vec3(0.945, 0.975, 0.996) : vec3(0.982, 0.973, 0.952));
          vec3 midC   = theme < 0.5 ? vec3(0.87, 0.84, 0.78)
                      : (theme < 1.5 ? vec3(0.32, 0.62, 0.82) : vec3(0.85, 0.82, 0.75));

          vec3 c = mix(midC, lightC, clamp(0.88 - 0.24 * r + 0.09 * cos(uv.x * 4.5 - a) + 0.16 * p.y, 0.0, 1.0));
          c += vec3(0.08, 0.06, 0.03) * gauss(p.x + 0.26) * gauss((p.y - 0.04) * 2.0);
          float fr = sin(uv.y * 5.0 + uv.x * aspect * 2.2 + a) + 0.22 * cos(uv.x * 13.0 - a);
          c += 0.08 * gauss(fr * 9.0) * smoothstep(0.2, 0.95, uv.x);

          if (stage < 0.5) {
            // Hero Dark Navy opening shot
            vec3 deep = vec3(0.045, 0.098, 0.185);
            vec3 glow = theme < 0.5 ? vec3(0.25, 0.36, 0.56)
                      : (theme < 1.5 ? vec3(0.16, 0.45, 0.72) : vec3(0.20, 0.34, 0.54));
            c = mix(deep, glow, gauss((p.x + 0.15) * 1.15) * gauss((p.y + 0.08) * 1.45));
            vec3 accent = theme < 0.5 ? vec3(0.38, 0.31, 0.18)
                        : (theme < 1.5 ? vec3(0.30, 0.58, 0.78) : vec3(0.32, 0.29, 0.23));
            c += accent * gauss((p.x * 0.45 + p.y + 0.36 - 0.20 * sin(a)) * 3.0) * gauss(p.x * 1.2);
          }

          if (stage >= 2.5) {
            float level = uv.y - 0.875;
            vec2 q = vec2(p.x, level * 4.5);
            float h = length(q);
            if (theme > 0.5 && theme < 1.5) {
              // Water ripple stage for Frosted Glass
              float ripple = sin(h * 38.0 - time * 5.6 + sin(h * 14.0 - a)) * exp(-h * 0.8);
              vec3 ocean = mix(vec3(0.32, 0.65, 0.86), vec3(0.88, 0.96, 1.0), 0.76 + 0.15 * ripple);
              ocean += 0.20 * pow(max(0.0, ripple), 3.0);
              ocean -= vec3(0.38, 0.34, 0.28) * gauss(h * 3.0);
              c = mix(c, ocean, smoothstep(0.72, 0.90, uv.y));
            } else {
              // Soft studio pedestal shadow on warm cream floor
              vec3 floorC = vec3(0.935, 0.916, 0.882);
              c = mix(c, floorC, smoothstep(0.76, 0.90, uv.y));
              c -= 0.14 * gauss(level * 48.0) * gauss(p.x * 2.8);
            }
          }
          col = vec4(c, 1.0);
        }''',
    )

    ty = ctx.program(
        vertex_shader=vs,
        fragment_shader='''#version 330
        in vec2 uv; out vec4 col;
        uniform sampler2D atlas;
        uniform float enter, stage;
        void main(){
          float a = texture(atlas, uv - vec2(0.0, 0.028 * (1.0 - enter))).a;
          vec3 ink = stage < 0.5 ? vec3(0.985, 0.978, 0.96) : vec3(0.082, 0.192, 0.337);
          col = vec4(ink, a * enter);
        }''',
    )

    model = ctx.program(
        vertex_shader='''#version 330
        in vec3 point, normal; in vec2 tex;
        out vec3 n, position; out vec2 st;
        uniform float scale, center, aspect, turn, tilt, pitch, focus, offset;
        mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }
        vec3 spin(vec3 p){
          p.xz = rot(turn) * p.xz;
          p.yz = rot(pitch) * p.yz;
          p.xy = rot(tilt) * p.xy;
          return p;
        }
        void main(){
          n = spin(normal);
          st = tex;
          position = spin(point + vec3(0.0, offset - focus, 0.0));
          float w = 1.0 - position.z / 15.0;
          gl_Position = vec4((center * 2.0 - 1.0) * w + position.x * scale / aspect, -position.y * scale, -position.z * 0.045, w);
        }''',
        fragment_shader='''#version 330
        in vec3 n, position; in vec2 st; out vec4 col;
        uniform int material;
        uniform float time, stage;
        uniform sampler2D printMap;
        float bell(float x){ return exp(-x*x); }
        void main(){
          vec3 N = normalize(n);
          vec3 V = normalize(vec3(0.0, 0.0, 15.0) - position);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          vec3 R = reflect(-V, N);
          float spec = atan(R.x, R.z);
          float a = 0.45 * sin(2.0 * time) + 0.22;
          float soft = bell((spec + 1.2 + a) * 1.9) + 0.58 * bell((spec - 1.75 + a) * 3.8);
          float line = bell((spec + 1.8 + a) * 15.0) + 0.58 * bell((spec - 1.9 + a) * 18.0);
          float key = max(0.0, dot(N, normalize(vec3(-0.68 + 0.36 * sin(time * 1.8), 0.80, 0.68))));
          vec3 light = vec3(0.55, 0.59, 0.66) + key * vec3(0.52, 0.48, 0.42);
          float edge = pow(1.0 - ndv, 3.0);

          vec3 c = vec3(0.95);
          if (material == 0) {
            // Notebook cover: matte navy cloth + metallic gold foil where alpha > 0
            vec4 texel = texture(printMap, st);
            vec3 cloth = vec3(0.075, 0.165, 0.315) * (light * 0.96) + vec3(0.75, 0.84, 0.95) * (0.06 * soft + 0.18 * edge);
            vec3 gold = vec3(0.94, 0.78, 0.44) * (0.42 + 0.55 * key + 0.72 * soft + 0.55 * line + 0.32 * edge);
            c = mix(cloth, gold, texel.a);
          } else if (material == 1) {
            // Deep navy band / strap / trim
            c = vec3(0.065, 0.145, 0.285) * light + vec3(0.78, 0.86, 0.96) * (0.10 * soft + 0.24 * edge);
          } else if (material == 2) {
            // Brushed metallic gold (pen, clip)
            c = vec3(0.93, 0.77, 0.43) * (0.35 + 0.45 * key + 0.65 * soft + 0.52 * line + 0.30 * edge);
          } else if (material == 3) {
            // Warm ivory notebook pages with delicate horizontal sheet grooves
            float pages = 0.97 + 0.03 * sin(st.x * 160.0 + position.z * 95.0);
            c = vec3(0.965, 0.945, 0.90) * pages * light + 0.08 * edge;
          } else if (material == 4) {
            // Frosted semi-translucent glass cup with ocean print
            vec4 label = texture(printMap, st);
            vec3 frost = vec3(0.91, 0.955, 0.985) * (0.58 + 0.44 * key) + vec3(0.84, 0.94, 1.0) * (0.18 * soft + 0.44 * edge);
            vec3 inkCol = label.rgb * (0.64 + 0.42 * key) + vec3(0.86, 0.94, 1.0) * (0.10 * soft + 0.20 * edge);
            c = mix(frost, inkCol, label.a * 0.95);
            c += 0.16 * pow(max(0.0, dot(R, normalize(vec3(-0.55, 0.58, 0.46)))), 20.0);
          } else if (material == 5) {
            // Natural bamboo lid with subtle procedural grain
            float grain = 0.93 + 0.07 * sin(position.x * 26.0 + sin(position.z * 11.0) * 1.5);
            c = vec3(0.82, 0.68, 0.48) * grain * light + vec3(0.96, 0.88, 0.74) * (0.10 * soft + 0.18 * edge);
          } else if (material == 6) {
            // Clear crystal glass straw
            c = vec3(0.88, 0.96, 1.0) * (0.45 + 0.35 * key + 0.55 * soft + 0.55 * line + 0.48 * edge);
          } else if (material == 7) {
            // Natural cotton canvas tote with navy illustration
            vec4 texel = texture(printMap, st);
            c = texel.rgb * (0.58 + 0.46 * key) + vec3(0.96, 0.94, 0.90) * (0.05 * soft + 0.16 * edge);
          }

          if (stage < 0.5) c *= 0.64 + 0.40 * smoothstep(0.05, 1.2, time);
          c += 0.010 * (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5);
          col = vec4(c, 1.0);
        }''',
    )

    quad = ctx.vertex_array(bg, [])
    overlay = ctx.vertex_array(ty, [])
    return ctx, fbo, out, bg, ty, model, quad, overlay


def setu(obj, **values):
    for k, v in values.items():
        obj[k].value = v


def render_spot(spot_name, preview_only=False):
    ctx, fbo, out, bg, ty, model, quad, overlay = setup_context()

    if spot_name == 'notebook':
        theme = 0.0
        tex = make_notebook_cover_texture(ctx)
        cards = make_title_cards(
            ctx,
            [
                ('NEUQ   /   STATIONERY SERIES', '钟楼烫金笔记本', '把课堂与灵感，装订成册。'),
                ('01   /   GOLD FOIL', '烫金钟楼剪影', '海军蓝硬壳 · 随光流动的金属线条'),
                ('02   /   96 SHEETS', 'A5 细腻横线页', '厚实米白内页 · 藏蓝弹力束带'),
                ('NEUQ   /   A5 HARDCOVER', '钟楼烫金笔记本', '东秦印象 · 清晨去上课系列'),
            ],
        )
        # Notebook geometry: front/back covers, spine, page block, elastic band, golden pen
        cover_front = build_box_mesh(ctx, model, 2.30, 3.16, 0.06, 0.0, 0.0, 0.21)
        cover_back = build_box_mesh(ctx, model, 2.30, 3.16, 0.06, 0.0, 0.0, -0.21)
        spine = build_box_mesh(ctx, model, 0.08, 3.16, 0.48, -1.13, 0.0, 0.0)
        pages = build_box_mesh(ctx, model, 2.18, 3.04, 0.36, 0.02, 0.0, 0.0)
        band = build_box_mesh(ctx, model, 0.14, 3.21, 0.50, 0.80, 0.0, 0.0)
        pen_body = build_cylinder_mesh(ctx, model, 0.065, 2.65, cx=1.52, cy=-0.12, cz=0.05)
        pen_ring = build_cylinder_mesh(ctx, model, 0.074, 0.16, cx=1.52, cy=0.45, cz=0.05)
        pen_tip = build_cylinder_mesh(ctx, model, 0.032, 0.32, cx=1.52, cy=-1.52, cz=0.05)

        def draw_parts(t, shot, u, k):
            pen_lift = 0.45 * sin(u * pi) if shot == 2 else 0.0
            if shot == 0:
                scale, turn, tilt, pitch, focus = 0.44 - 0.10 * k, -0.85 + 0.65 * ease_out(u), -0.14 + 0.08 * k, -0.18 + 0.10 * k, 0.15
            elif shot == 1:
                scale, turn, tilt, pitch, focus = 0.58 - 0.08 * k, 0.48 - 0.92 * k, 0.12 - 0.16 * k, -0.22 + 0.16 * k, 0.28 - 0.42 * k
            elif shot == 2:
                scale, turn, tilt, pitch, focus = 0.48 + 0.04 * k, 1.15 - 0.58 * k, 0.08 - 0.10 * k, 0.16 - 0.12 * k, -0.06
            else:
                scale, turn, tilt, pitch, focus = 0.36 - 0.015 * k, -0.62 + 0.38 * ease_out(u), -0.06 * (1 - k), -0.12, -0.05
            parts = [
                (cover_front, 0, 0.0),
                (cover_back, 1, 0.0),
                (spine, 1, 0.0),
                (pages, 3, 0.0),
                (band, 1, 0.0),
                (pen_body, 1, pen_lift),
                (pen_ring, 2, pen_lift),
                (pen_tip, 2, pen_lift),
            ]
            return scale, turn, tilt, pitch, focus, parts

        audio_start = 0.0

    elif spot_name == 'glass':
        theme = 1.0
        tex = make_glass_wrap_texture(ctx)
        cards = make_title_cards(
            ctx,
            [
                ('NEUQ   /   COASTAL GLASS', '逐浪磨砂玻璃杯', '把夏日的海浪，装进清透杯身。'),
                ('01   /   FROSTED FINISH', '细雾磨砂手感', '400 mL · 蓝白浪花与白鸥环绕'),
                ('02   /   BAMBOO & STRAW', '天然竹盖配玻璃吸管', '防漏硅胶圈 · 课间随手补水'),
                ('NEUQ   /   400 mL', '逐浪磨砂玻璃杯', '东秦印象 · 课间听海风系列'),
            ],
        )
        # Can-style frosted glass body + bamboo lid + silicone ring + crystal straw
        cup = build_lathe_mesh(
            ctx,
            model,
            [(0.0, -2.15), (0.82, -2.15)]
            + arc_pts(0.84, -1.97, 0.18, -pi / 2, 0)
            + [(1.02, -1.85), (1.02, 1.38)]
            + arc_pts(0.84, 1.50, 0.18, 0, pi / 2)
            + [(0.80, 1.72), (0.76, 1.72), (0.76, 1.35)],
            y_top=1.72,
            y_span=3.95,
        )
        bamboo_lid = build_lathe_mesh(
            ctx,
            model,
            [(0.0, 1.70), (0.84, 1.70)]
            + arc_pts(0.84, 1.78, 0.08, -pi / 2, 0)
            + [(0.92, 1.82), (0.92, 2.02)]
            + arc_pts(0.84, 2.02, 0.08, 0, pi / 2)
            + [(0.0, 2.10)],
        )
        silicone = build_lathe_mesh(ctx, model, [(0.74, 1.54), (0.78, 1.54), (0.78, 1.71), (0.74, 1.71)])
        straw = build_cylinder_mesh(ctx, model, 0.085, 2.15, cx=0.14, cy=2.35, cz=0.0, tilt_z=-0.16)

        def draw_parts(t, shot, u, k):
            lift = 0.92 * (ease(u * 2.8) - ease((u - 0.68) * 3.0)) if shot == 2 else 0.0
            if shot == 0:
                scale, turn, tilt, pitch, focus = 0.50 - 0.12 * k, 1.5 - 1.55 * ease_out(u), -0.26 + 0.18 * k, -0.24 + 0.14 * k, 0.25
            elif shot == 1:
                scale, turn, tilt, pitch, focus = 0.54 - 0.06 * k, -1.5 + 2.4 * k, 0.16 - 0.12 * k, -0.04, -0.45 + 0.35 * k
            elif shot == 2:
                scale, turn, tilt, pitch, focus = 0.45 + 0.04 * k, 0.4 - 0.8 * k, -0.10 + 0.10 * k, -0.10 + 0.32 * k, 1.25 + 0.25 * lift
            else:
                scale, turn, tilt, pitch, focus = 0.32 - 0.01 * k, 2.4 * (1 - ease_out(u)), 0.10 * (1 - k), -0.08, 0.15
            parts = [
                (cup, 4, 0.0),
                (silicone, 3, lift),
                (bamboo_lid, 5, lift),
                (straw, 6, lift * 1.12),
            ]
            return scale, turn, tilt, pitch, focus, parts

        audio_start = 1.5

    else:  # tote
        theme = 2.0
        tex = make_tote_canvas_texture(ctx)
        cards = make_title_cards(
            ctx,
            [
                ('NEUQ   /   CAMPUS CARRY', '山海相伴帆布袋', '背起一片山海，去赴八点早课。'),
                ('01   /   LINE ART', '线描钟楼与海浪', '原色纯棉帆布 · 藏蓝精细丝印'),
                ('02   /   36 × 40 CM', '轻松装下 A4 课本', '加宽藏蓝双提带 · 久背不勒肩'),
                ('NEUQ   /   COTTON TOTE', '山海相伴帆布袋', '东秦印象 · 服饰箱包系列'),
            ],
        )
        bag_body = build_soft_tote_mesh(ctx, model)
        strap_front = build_tote_strap_mesh(ctx, model, 0.24)
        strap_back = build_tote_strap_mesh(ctx, model, -0.24)
        top_hem = build_box_mesh(ctx, model, 2.94, 0.12, 0.56, 0.0, 1.52, 0.0)

        def draw_parts(t, shot, u, k):
            if shot == 0:
                scale, turn, tilt, pitch, focus = 0.37 - 0.06 * k, -0.82 + 0.68 * ease_out(u), -0.10 + 0.06 * k, -0.14 + 0.08 * k, 0.18
            elif shot == 1:
                scale, turn, tilt, pitch, focus = 0.48 - 0.06 * k, 0.42 - 0.80 * k, 0.06 - 0.08 * k, -0.06, -0.15 + 0.20 * k
            elif shot == 2:
                scale, turn, tilt, pitch, focus = 0.38 + 0.04 * k, -0.65 + 1.10 * k, -0.08 + 0.10 * k, 0.26 - 0.14 * k, 0.92
            else:
                scale, turn, tilt, pitch, focus = 0.31 - 0.01 * k, -0.45 + 0.36 * ease_out(u), 0.0, -0.08, 0.28
            parts = [
                (bag_body, 7, 0.0),
                (top_hem, 1, 0.0),
                (strap_front, 1, 0.0),
                (strap_back, 1, 0.0),
            ]
            return scale, turn, tilt, pitch, focus, parts

        audio_start = 3.0

    def render_frame(t):
        shot = min(TOTAL_SHOTS - 1, int(t / SHOT_DUR))
        u = (t - shot * SHOT_DUR) / SHOT_DUR
        k = ease(u)
        center = 0.72
        scale, turn, tilt, pitch, focus, parts = draw_parts(t, shot, u, k)

        fbo.clear()
        ctx.disable(gl.DEPTH_TEST)
        setu(bg, time=t, aspect=W / H, center=center, stage=float(shot), theme=theme)
        quad.render(vertices=3)

        ctx.enable(gl.DEPTH_TEST)
        tex.use(0)
        setu(
            model,
            scale=scale,
            center=center,
            aspect=W / H,
            turn=turn,
            tilt=tilt,
            pitch=pitch,
            focus=focus,
            time=t,
            stage=float(shot),
            offset=0.0,
        )
        for geom, mat, lift in parts:
            setu(model, material=mat, offset=lift)
            geom.render()

        ctx.disable(gl.DEPTH_TEST)
        cards[shot].use(0)
        enter = ease(u * 5.5) * (1.0 - ease((u - 0.90) * 12.0))
        setu(ty, enter=enter, stage=float(shot))
        overlay.render(vertices=3)

        ctx.copy_framebuffer(out, fbo)
        return out.read(components=3, alignment=1)

    if preview_only:
        preview_dir = here / 'previews'
        preview_dir.mkdir(exist_ok=True)
        for idx, t_sample in enumerate([1.2, 4.4, 7.5, 10.8]):
            img = Image.frombytes('RGB', (W, H), render_frame(t_sample))
            p_path = preview_dir / f'{spot_name}_{idx}.jpg'
            img.save(p_path, quality=92)
        print(f'[preview] {spot_name} saved to {preview_dir}')
        ctx.release()
        return

    dest_dir = here.parents[1] / 'frontend' / 'public' / 'spots'
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / f'{spot_name}.mp4'
    poster_dest = dest_dir / f'{spot_name}-poster.jpg'

    # Save crisp hero poster from Shot 3 (studio hero frame)
    poster_img = Image.frombytes('RGB', (W, H), render_frame(10.8))
    poster_img.save(poster_dest, quality=90)

    wav = next(here.glob('music-15s-*.wav'))
    ff_cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(),
        '-loglevel', 'error',
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgb24',
        '-video_size', f'{W}x{H}',
        '-framerate', str(FPS),
        '-i', '-',
        '-ss', str(audio_start),
        '-t', str(DURATION),
        '-i', str(wav),
        '-af', f'afade=t=in:st=0:d=0.5,afade=t=out:st={DURATION - 1.2:.2f}:d=1.2',
        '-c:v', 'libx264',
        '-crf', '18',
        '-preset', 'fast',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '160k',
        '-movflags', '+faststart',
        str(dest),
    ]
    ff = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)
    for i in range(TOTAL_FRAMES):
        ff.stdin.write(render_frame(i / FPS))
    ff.stdin.close()
    if ff.wait():
        raise RuntimeError(f'FFmpeg encoding failed for {spot_name}')
    print(f'[rendered] {dest} ({dest.stat().st_size // 1024} KB)')
    ctx.release()


if __name__ == '__main__':
    preview = '--preview' in sys.argv
    spot_arg = 'all'
    if '--spot' in sys.argv:
        spot_arg = sys.argv[sys.argv.index('--spot') + 1]
    targets = ['notebook', 'glass', 'tote'] if spot_arg == 'all' else [spot_arg]
    for target in targets:
        render_spot(target, preview_only=preview)
