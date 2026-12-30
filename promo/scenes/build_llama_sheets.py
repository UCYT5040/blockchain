"""Render two 5x4 cursor-tracking Minecraft llama sprite sheets (creamy & brown)
using exact Minecraft Java LlamaModel UVs (with trader_llama & purple rugs + built-in chests),
matching wandering_trader_sheet.png's 1280x1024 (5x4 grid, 256x256 cells) layout.

Usage:
    python3 promo/scenes/build_llama_sheets.py
"""

from __future__ import annotations

import io
import math
import zipfile
from pathlib import Path
import numpy as np
from PIL import Image

JAR_PATH = Path(
    "/home/jsaunders/.var/app/org.prismlauncher.PrismLauncher/data/PrismLauncher/libraries/com/mojang/minecraft/1.20.1/minecraft-1.20.1-client.jar"
)
OUT_DIR = Path("/home/jsaunders/Projects/blockchain/web/static/icons")
TMP_DIR = Path("/home/jsaunders/Projects/blockchain/promo/.inspect/llama_sheets")

CELL_W = 256
CELL_H = 256
COLS = 5
ROWS = 4


def load_tex(zf: zipfile.ZipFile, entry: str) -> np.ndarray:
    img = Image.open(io.BytesIO(zf.read(entry))).convert("RGBA")
    return np.array(img, dtype=np.uint8)


def rot_x(v: np.ndarray, a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    m = np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)
    return v @ m.T


def rot_y(v: np.ndarray, a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    m = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)
    return v @ m.T


def rot_z(v: np.ndarray, a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    m = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=np.float32)
    return v @ m.T


def mc_box_faces(
    size: tuple[float, float, float],
    origin: tuple[float, float, float],
    uv_origin: tuple[int, int],
    tex: np.ndarray,
    inflate: float = 0.0,
    xform=None,
):
    """Build 6 textured quad faces using exact Minecraft Java box UV unfolding.
    Model coords: +X = llama's left, +Y = up, +Z = forward (facing viewer at yaw=0).
    """
    w, h, d = size
    ox, oy, oz = origin
    u, v = uv_origin
    iw, ih, id_ = int(round(w)), int(round(h)), int(round(d))

    x0, x1 = ox - inflate, ox + w + inflate
    y0, y1 = oy - inflate, oy + h + inflate
    z0, z1 = oz - inflate, oz + d + inflate

    face_defs = [
        # front (+Z): UV (u + d, v + d) .. (u + d + w, v + d + h)
        (
            np.array([[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]], np.float32),
            (u + id_, v + id_, u + id_ + iw, v + id_ + ih),
            np.array([0, 0, 1], np.float32),
        ),
        # back (-Z)
        (
            np.array([[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]], np.float32),
            (u + id_ + iw + id_, v + id_, u + id_ + iw + id_ + iw, v + id_ + ih),
            np.array([0, 0, -1], np.float32),
        ),
        # right (-X)
        (
            np.array([[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]], np.float32),
            (u, v + id_, u + id_, v + id_ + ih),
            np.array([-1, 0, 0], np.float32),
        ),
        # left (+X)
        (
            np.array([[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]], np.float32),
            (u + id_ + iw, v + id_, u + id_ + iw + id_, v + id_ + ih),
            np.array([1, 0, 0], np.float32),
        ),
        # top (+Y)
        (
            np.array([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], np.float32),
            (u + id_, v, u + id_ + iw, v + id_),
            np.array([0, 1, 0], np.float32),
        ),
        # bottom (-Y)
        (
            np.array([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], np.float32),
            (u + id_ + iw, v, u + id_ + iw + iw, v + id_),
            np.array([0, -1, 0], np.float32),
        ),
    ]

    out = []
    for verts, (u0, v0, u1, v1), normal in face_defs:
        u0, u1 = max(0, u0), min(tex.shape[1], u1)
        v0, v1 = max(0, v0), min(tex.shape[0], v1)
        if u1 <= u0 or v1 <= v0:
            continue
        crop = tex[v0:v1, u0:u1]
        if int(crop[:, :, 3].max()) == 0:
            continue
        if xform is not None:
            verts, normal = xform(verts, normal)
        out.append((verts, crop, normal))
    return out


def build_llama_faces(
    coat_tex: np.ndarray,
    decor_tex: np.ndarray,
    head_yaw: float,
    head_pitch: float,
    head_roll: float,
):
    """Build exact Minecraft llama model (upper body, decor rug, side chests, legs, neck/head/snout/ears)."""
    faces = []

    # Torso: in MC Java body is (12, 18, 10) rotated +90 deg around X so length=18 along Z, height=10 along Y.
    def body_xform(v, n):
        # Rotate +90° around X: (x, y, z) -> (x, -z, y)
        v2 = rot_x(v, math.radians(-90))
        n2 = rot_x(n, math.radians(-90))
        # Shift torso into place (centered X, top at Y=3, front at Z=6, back at Z=-12)
        return v2 + np.array([0.0, 6.0, -3.0], np.float32), n2

    faces.extend(mc_box_faces((12, 18, 10), (-6, -9, -5), (29, 0), coat_tex, xform=body_xform))
    faces.extend(
        mc_box_faces((12, 18, 10), (-6, -9, -5), (29, 0), decor_tex, inflate=0.22, xform=body_xform)
    )

    # Built-in chests from coat_tex! Size (8, 8, 3) mounted on llama's left & right flanks
    # Rotate around Y so the chest front faces outward (±X) and slightly forward!
    def left_chest_xform(v, n):
        v2 = rot_y(v, math.radians(90))
        n2 = rot_y(n, math.radians(90))
        return v2 + np.array([8.0, 4.2, -3.5], np.float32), n2

    def right_chest_xform(v, n):
        v2 = rot_y(v, math.radians(-90))
        n2 = rot_y(n, math.radians(-90))
        return v2 + np.array([-8.0, 4.2, -3.5], np.float32), n2

    faces.extend(mc_box_faces((8, 8, 3), (-4, -4, -1.5), (45, 28), coat_tex, xform=left_chest_xform))
    faces.extend(mc_box_faces((8, 8, 3), (-4, -4, -1.5), (45, 41), coat_tex, xform=right_chest_xform))

    # Front legs (upper portion visible beneath torso, stubby cute silhouette)
    faces.extend(mc_box_faces((4, 8, 4), (-5.5, -6.5, 1.0), (29, 29), coat_tex))
    faces.extend(mc_box_faces((4, 8, 4), (1.5, -6.5, 1.0), (29, 29), coat_tex))

    # Neck + Head + Snout + Ears pivot cleanly at base of neck (0, 7.5, 4.0)
    pivot = np.array([0.0, 7.5, 4.0], dtype=np.float32)

    def head_xform(v, n):
        v2 = rot_z(v, head_roll)
        v2 = rot_x(v2, head_pitch)
        v2 = rot_y(v2, head_yaw)
        n2 = rot_y(rot_x(rot_z(n, head_roll), head_pitch), head_yaw)
        return v2 + pivot, n2

    # Tall neck+head block (8, 18, 6) matching Java UV (0, 14)
    # Eyes sit near top of front face (around y = 13.5..15.5)
    faces.extend(mc_box_faces((8, 18, 6), (-4, -2.0, -3.0), (0, 14), coat_tex, xform=head_xform))
    # Decor bridle/halter & collar
    faces.extend(
        mc_box_faces((8, 18, 6), (-4, -2.0, -3.0), (0, 14), decor_tex, inflate=0.22, xform=head_xform)
    )
    # Snout (4, 4, 6) protruding cleanly forward from face right below eyes (no z-fight)
    faces.extend(mc_box_faces((4, 4, 9), (-2, 10.0, 0.2), (0, 0), coat_tex, xform=head_xform))
    # Cute llama ears sticking up on top of head
    faces.extend(mc_box_faces((3, 3, 2), (1.0, 15.8, -1.5), (17, 0), coat_tex, xform=head_xform))
    faces.extend(mc_box_faces((3, 3, 2), (-4.0, 15.8, -1.5), (17, 0), coat_tex, xform=head_xform))

    return faces


def rasterize_quad(
    img: np.ndarray,
    zbuf: np.ndarray,
    sx: np.ndarray,
    sy: np.ndarray,
    sz: np.ndarray,
    crop: np.ndarray,
    shade: float,
):
    """Exact solid perspective-free-ish quad rasterizer using two triangles + edge functions."""
    h_img, w_img = img.shape[:2]
    ch, cw = crop.shape[:2]
    # Quad corners -> UV corners
    uvs = np.array([[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]], dtype=np.float32)

    for i0, i1, i2 in ((0, 1, 2), (0, 2, 3)):
        x0, y0, z0 = sx[i0], sy[i0], sz[i0]
        x1, y1, z1 = sx[i1], sy[i1], sz[i1]
        x2, y2, z2 = sx[i2], sy[i2], sz[i2]

        min_x = max(0, int(math.floor(min(x0, x1, x2))))
        max_x = min(w_img - 1, int(math.ceil(max(x0, x1, x2))))
        min_y = max(0, int(math.floor(min(y0, y1, y2))))
        max_y = min(h_img - 1, int(math.ceil(max(y0, y1, y2))))
        if min_x > max_x or min_y > max_y:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-6:
            continue
        inv_denom = 1.0 / denom

        xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
        ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
        px, py = np.meshgrid(xs, ys)

        w0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) * inv_denom
        w1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) * inv_denom
        w2 = 1.0 - w0 - w1

        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue

        # Perspective-correct-ish interpolation using z (or linear; orthographic-like FOV is gentle)
        pz = w0 * z0 + w1 * z1 + w2 * z2
        z_slice = zbuf[min_y : max_y + 1, min_x : max_x + 1]
        depth_ok = inside & (pz > z_slice)
        if not np.any(depth_ok):
            continue

        pu = w0 * uvs[i0, 0] + w1 * uvs[i1, 0] + w2 * uvs[i2, 0]
        pv = w0 * uvs[i0, 1] + w1 * uvs[i1, 1] + w2 * uvs[i2, 1]

        tu = np.clip((pu[depth_ok] * cw).astype(np.int32), 0, cw - 1)
        tv = np.clip((pv[depth_ok] * ch).astype(np.int32), 0, ch - 1)
        rgba = crop[tv, tu]

        opaque = rgba[:, 3] > 20
        if not np.any(opaque):
            continue

        ys_idx, xs_idx = np.where(depth_ok)
        ys_idx = ys_idx[opaque] + min_y
        xs_idx = xs_idx[opaque] + min_x
        pz_ok = pz[depth_ok][opaque]

        col = rgba[opaque].astype(np.float32)
        col[:, :3] = np.clip(col[:, :3] * shade, 0, 255)
        col_u8 = col.astype(np.uint8)

        zbuf[ys_idx, xs_idx] = pz_ok
        img[ys_idx, xs_idx] = col_u8


def render_faces(faces, width: int = CELL_W, height: int = CELL_H) -> Image.Image:
    img = np.zeros((height, width, 4), dtype=np.uint8)
    zbuf = np.full((height, width), -1e9, dtype=np.float32)

    # Gentle elevated 3/4 view so body rug & both side chests read clearly even at yaw=0
    cam_yaw = 0.0
    cam_pitch = math.radians(16.0)
    light_dir = np.array([0.32, 0.72, 0.62], dtype=np.float32)
    light_dir /= np.linalg.norm(light_dir)

    scale = 6.9
    fov = 62.0
    cx = width * 0.5
    cy = height * 0.63
    center = np.array([0.0, 6.2, 0.0], dtype=np.float32)

    for verts, crop, normal in faces:
        n = rot_x(rot_y(normal, cam_yaw), cam_pitch)
        if n[2] <= -0.02:
            continue

        shade = min(1.06, 0.64 + 0.42 * max(0.0, float(np.dot(n, light_dir))))

        q = rot_x(rot_y(verts - center, cam_yaw), cam_pitch)
        persp = fov / (fov - q[:, 2])
        sx = cx + q[:, 0] * scale * persp
        sy = cy - q[:, 1] * scale * persp
        sz = q[:, 2]

        rasterize_quad(img, zbuf, sx, sy, sz, crop, shade)

    return Image.fromarray(img, mode="RGBA")


def build_sheet(name: str, coat_tex: np.ndarray, decor_tex: np.ndarray) -> Path:
    sheet = Image.new("RGBA", (CELL_W * COLS, CELL_H * ROWS), (0, 0, 0, 0))
    yaws = [math.radians(a) for a in (-34, -17, 0, 17, 34)]
    pitches = [math.radians(-14), 0.0, math.radians(14)]
    tilts = [math.radians(a) for a in (-9, -3, 9, 3)]

    for r, pitch in enumerate(pitches):
        for c, yaw in enumerate(yaws):
            cell = render_faces(build_llama_faces(coat_tex, decor_tex, yaw, pitch, 0.0))
            sheet.paste(cell, (c * CELL_W, r * CELL_H))

    for c, roll in enumerate(tilts):
        cell = render_faces(build_llama_faces(coat_tex, decor_tex, 0.0, 0.0, roll))
        sheet.paste(cell, (c * CELL_W, 3 * CELL_H))

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    out = TMP_DIR / f"{name}_raw.png"
    sheet.save(out)
    print(f"wrote {out} ({sheet.size[0]}x{sheet.size[1]})")
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(JAR_PATH) as zf:
        creamy_tex = load_tex(zf, "assets/minecraft/textures/entity/llama/creamy.png")
        brown_tex = load_tex(zf, "assets/minecraft/textures/entity/llama/brown.png")
        trader_decor = load_tex(zf, "assets/minecraft/textures/entity/llama/decor/trader_llama.png")
        purple_decor = load_tex(zf, "assets/minecraft/textures/entity/llama/decor/purple.png")
        spit_tex = load_tex(zf, "assets/minecraft/textures/entity/llama/spit.png")

    Image.fromarray(spit_tex, mode="RGBA").resize((48, 48), Image.Resampling.NEAREST).save(
        OUT_DIR / "llama_spit.png"
    )
    print(f"wrote {OUT_DIR / 'llama_spit.png'}")

    build_sheet("llama_creamy", creamy_tex, trader_decor)
    build_sheet("llama_brown", brown_tex, purple_decor)


if __name__ == "__main__":
    main()
