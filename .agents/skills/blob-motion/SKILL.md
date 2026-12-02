---
name: blob-motion
description: "Create short, playful animated GIFs, videos (MP4/WebM), and animated WebPs using blobified images, blobified text, and simple 2D motion. Includes a TypeScript timeline library backed by the project's blobifier engine and CLI frame/contact-sheet inspection."
---

# blob-motion

Create short, punchy animations out of **blobified images** and **blobified text** moving smoothly over a 6 fps liquid blob boil.

- **Single source of truth:** Uses `web/src/routes/(random)/blobifier/engine.ts` directly.
- **Motion model:** Smooth motion (default `24` fps) over a `6` fps blob boil (configurable).
- **Zero-friction workflow:** Gather assets -> write `promo/scenes/<name>.ts` -> render + contact sheet -> inspect PNGs with `read_file` -> fix any visual issues -> hand off. Only ask questions upfront if the user's request is genuinely ambiguous.

## Workflow

1. **Discover & collect assets**
   Run the assets command to see available repo sprites and any previously cached assets in `promo/assets/`:
   ```sh
   node .agents/skills/blob-motion/bin/blob-motion.ts assets [--filter <term>]
   ```
   Shorthand filenames like `'turtle-advanced'` or `'computer-normal.png'` resolve automatically across `promo/assets/` (recursively), `web/static/blobifier/examples/`, `web/static/icons/`, `web/static/images/`, `images/`, and `promo/`.

   **If a sprite/texture you need is missing:**
   - **From Minecraft / mod `.jar` files:** Check if `assets` already lists a saved mod path in `promo/assets/sources.json`. If not (or if the texture is in another modpack/client jar), **ask the user for the path to their Minecraft/mod install directory (or `.jar` file)**, optionally preview matches with `--list`, and extract them:
     ```sh
     node .agents/skills/blob-motion/bin/blob-motion.ts collect jar <jar-or-mod-dir> --match diamond_pickaxe,cobblestone --list
     node .agents/skills/blob-motion/bin/blob-motion.ts collect jar <jar-or-mod-dir> --match diamond_pickaxe,cobblestone
     ```
     Once saved, future runs can omit `<jar-or-mod-dir>` to search the remembered paths.
   - **From online:** Download user-provided or openly licensed image URLs (validates image decoding before saving):
     ```sh
     node .agents/skills/blob-motion/bin/blob-motion.ts collect url <url> --name my_sprite.png
     ```
   - **Persistence rule:** Collected assets live in `promo/assets/` (gitignored via `promo/.gitignore`). **Never delete** files in `promo/assets/` — they persist across animations for automatic reuse.

2. **Write a scene script (`promo/scenes/<name>.ts`)**
   Export a default function (or `Scene` instance) returning a configured `Scene`:
   ```ts
   import { Scene } from '../../.agents/skills/blob-motion/lib/index.ts';

   export default function createScene() {
   	const scene = new Scene({
   		width: 800,
   		height: 600,
   		fps: 24,
   		boilFps: 6,
   		duration: 4,
   		background: '#000000' // or 'transparent'
   	});

   	const title = scene.blobText('what if your computer', {
   		x: 400,
   		y: 130,
   		bg: '#1b2238',
   		color: '#ffffff'
   	});
   	title.popIn(0, 0.28);

   	const pc = scene.blobImage('computer-normal.png', { x: 400, y: 340, width: 220 });
   	pc.popIn(0.25, 0.3, 'spring');

   	return scene;
   }
   ```

3. **Render + generate contact sheet**
   ```sh
   node .agents/skills/blob-motion/bin/blob-motion.ts render promo/scenes/<name>.ts -o promo/<name>.gif --sheet
   ```
   Supported output formats (inferred from `-o` extension or `--format`):
   - `.gif` (supports transparent background)
   - `.mp4` (H.264, solid background)
   - `.webp` (animated WebP, supports transparent background)
   - `.webm` (VP9, supports transparent background with `yuva420p`)

4. **Self-review (required before delivering)**
   Open `promo/.inspect/<name>/sheet.png` with `read_file` to inspect the full timeline at a glance.
   - Check frame 0: avoid blank/empty opening frames unless intentionally fading in from darkness.
   - Check margins & clipping: keep text boxes and sprites at least ~40px inside canvas edges.
   - Check overlap & readability: ensure Mojangles text is legible and sprites don't collide unintentionally.
   - Inspect specific moments at full resolution when checking fine details:
     ```sh
     node .agents/skills/blob-motion/bin/blob-motion.ts frames promo/scenes/<name>.ts --at 0.3,1.5,3.2
     ```
   - Fix any visual defects in `promo/scenes/<name>.ts` and re-render before showing the user.

5. **Hand off**
   Report the rendered file path (as a clickable `file://` link), dimensions/fps/duration/size, and key moments. Iterate directly on the scene script when the user requests tweaks.

---

## API Reference

Import from `../../.agents/skills/blob-motion/lib/index.ts` (relative to `promo/scenes/`).
Because Node 26 runs `.ts` natively via type-stripping, always include `.ts` on relative imports and use `import type` for types.

### `new Scene(options)`
| Option | Default | Notes |
|---|---|---|
| `width` | `800` | Canvas width in px |
| `height` | `600` | Canvas height in px |
| `fps` | `24` | Output motion FPS |
| `boilFps` | `6` | Blob frame cycle rate |
| `duration` | *(required)* | Duration in seconds |
| `background` | `'#000000'` | Hex/CSS color or `'transparent'` |

### Creating Nodes
- `scene.blobImage(imagePath, opts?)` — Blobified image (`melt: 0.62`, `colorMerge: 0.42`, `maxColors: 6`, `jumpiness: 0.5`, `highDetail: false`, `seed: 'blob'`, `frameCount: 6`).
- `scene.blobText(text, opts?)` — Blobified multiline text (`font: 'mojangles'`, `color: '#ffffff'`, `bg: null | '#hex'`, `align: 'center' | 'left' | 'right'`, `fontSize`, `tracking`, `lineHeight`, `padX`, `padY`, `melt: 0.08`, `maxColors: 2`, `jumpiness: 0.25`, `highDetail: true`).
- `scene.rawImage(imagePath, opts?)` — Crisp un-blobbed image (great for screenshots or static backgrounds).
- `scene.group(opts?)` — Empty transform group for parent-child rigs. Attach children with `parent.add(child)` or `parent.blobImage(...)` / `parent.blobText(...)` / `parent.rawImage(...)` / `parent.group(...)`.

### Node Options (`opts`)
- Transform: `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotation` (deg), `opacity`, `visible`, `flipX`, `flipY`, `zIndex`
- Layout & rig:
  - `pivot`: `[px, py]` normalized `0..1` (default `[0.5, 0.5]`, e.g. `[0.9, 0.85]` for a swinging tool handle)
  - `width`, `height`: target display size (aspect ratio preserved if only one is given)
  - `boilOffset`: integer phase shift so duplicate sprites don't boil in sync

### Timeline & Motion Methods (chainable on any node)
- `.at(t, props)` — Instant property change at time `t`
- `.tween(start, end, toProps, ease?)` — Smoothly interpolate from current value at `start` to `toProps` at `end`
- `.fromTo(start, end, fromProps, toProps, ease?)` — Explicit start and end values
- `.popIn(t, duration = 0.25, ease = 'easeOutBack', toScale?)` — Hidden until `t`, then scales `0 -> targetScale` and fades in
- `.popOut(t, duration = 0.2, ease = 'easeInBack')` — Scales down to `0` and hides at `t + duration`
- `.show(t)` / `.hide(t)` / `.visibleBetween(start, end)` — Visibility control
- `.animate((t, state) => { ... })` — Custom per-frame hook (e.g., idle float `state.y += Math.sin(t * 3) * 6` or mining swing)

### Camera (`scene.camera`)
`scene.camera` starts centered at `(width/2, height/2)` with `zoom: 1`, `rotation: 0`, and supports `.at(...)`, `.tween(...)`, `.fromTo(...)`, and `.animate(...)`.

### Easings
`'linear'`, `'easeIn'`, `'easeOut'`, `'easeInOut'`, `'easeInQuad'`, `'easeOutQuad'`, `'easeInOutQuad'`, `'easeOutBack'`, `'easeInBack'`, `'easeInOutBack'`, `'easeOutBounce'`, `'spring'`, `'step'`, or a custom `(t: number) => number`.

---

## Visual Craft Tips
- **Give duplicates different seeds/offsets:** Pass distinct `seed` or `boilOffset` when placing multiple copies of the same sprite or text.
- **Use parent-child pivots for attached motion:** Put a turtle body and its held pickaxe inside a `group()`, and set `pivot: [0.85, 0.85]` on the pickaxe so it swings cleanly from the hand while riding along.
- **Keep text punchy & size via `width`/`scale`:** Short 2–4 word lines with `bg: '#1b2238'` (or accent red `#b91c1c`) pop clearly against dark backgrounds. Keep `fontSize` at its default high resolution for crisp glyphs and control display size with `width`, `height`, or `scale`.
- **Keep `popIn` snappy:** `0.22–0.32s` with `'easeOutBack'` or `'spring'` feels lively without dragging.
