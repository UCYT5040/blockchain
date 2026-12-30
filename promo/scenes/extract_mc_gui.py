from pathlib import Path
import io
import zipfile
from PIL import Image

JAR_PATH = Path(
    "/home/jsaunders/.var/app/org.prismlauncher.PrismLauncher/data/PrismLauncher/libraries/com/mojang/minecraft/1.20.1/minecraft-1.20.1-client.jar"
)
OUT_DIR = Path("/home/jsaunders/Projects/blockchain/web/static/icons/mc_gui")


def load_png(zf: zipfile.ZipFile, entry: str) -> Image.Image:
    return Image.open(io.BytesIO(zf.read(entry))).convert("RGBA")


def key_color_transparent(img: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if (r, g, b) == rgb:
                px[x, y] = (0, 0, 0, 0)
    return out


def make_blank_button(src: Image.Image) -> Image.Image:
    out = src.copy()
    px = out.load()
    # Sample flat interior button face pixel (top-left inside bevel, clear of book sprite)
    fill = px[3, 3]
    for y in range(2, 16):
        for x in range(2, 18):
            px[x, y] = fill
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(JAR_PATH) as zf:
        recipe_btn = load_png(zf, "assets/minecraft/textures/gui/recipe_button.png")
        recipe_idle = recipe_btn.crop((0, 0, 20, 18))
        recipe_hover = recipe_btn.crop((0, 19, 20, 37))
        recipe_idle.save(OUT_DIR / "recipe_button_idle.png")
        recipe_hover.save(OUT_DIR / "recipe_button_hover.png")
        make_blank_button(recipe_idle).save(OUT_DIR / "icon_button_idle.png")
        make_blank_button(recipe_hover).save(OUT_DIR / "icon_button_hover.png")

        crafting_table = load_png(zf, "assets/minecraft/textures/gui/container/crafting_table.png")
        arrow = crafting_table.crop((90, 35, 112, 50))
        arrow = key_color_transparent(arrow, (198, 198, 198))
        arrow.save(OUT_DIR / "crafting_arrow.png")

        recipe_book = load_png(zf, "assets/minecraft/textures/gui/recipe_book.png")
        # Crop both toggle buttons to exact 26x16 sprites
        filter_off = recipe_book.crop((152, 41, 178, 57))
        filter_on = recipe_book.crop((180, 41, 206, 57))
        # Inspect actual opaque bbox to keep both centered consistently if shifted
        print("filter_off bbox:", filter_off.getbbox())
        print("filter_on bbox:", filter_on.getbbox())
        filter_off.save(OUT_DIR / "filter_off.png")
        filter_on.save(OUT_DIR / "filter_on.png")

        checkmark = key_color_transparent(filter_on.crop((3, 5, 10, 11)), (33, 135, 86))
        checkmark.save(OUT_DIR / "checkmark.png")

        slot_craftable = recipe_book.crop((29, 206, 54, 231))
        slot_uncraftable = recipe_book.crop((54, 206, 79, 231))
        slot_craftable.save(OUT_DIR / "slot_craftable.png")
        slot_uncraftable.save(OUT_DIR / "slot_uncraftable.png")

    for p in sorted(OUT_DIR.glob("*.png")):
        im = Image.open(p)
        print(f"wrote {p.name}: {im.size[0]}x{im.size[1]}")


if __name__ == "__main__":
    main()
