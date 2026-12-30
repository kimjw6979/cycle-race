#!/usr/bin/env python3
"""
FUN-RIDE 3D (펀라) — All-Course Automatic Studio Asset Generator
================================================================
Generates seamless 360° parallax background layers (sky / far / mid) and
8 transparent roadside prop PNGs for all 22 outdoor themes in FUN-RIDE 3D
using OpenRouter (Gemini Image models), then automatically writes
./assets/studio/index.json so FUN-RIDE 3D auto-loads every theme with ZERO manual uploads!

Requirements:
    pip install pillow
    (optional speedup: pip install numpy)

Quick Start:
    1. Set your OpenRouter API key:
       - Windows PowerShell: $env:OPENROUTER_API_KEY="sk-or-v1-..."
       - Or create a .env file in this folder with: OPENROUTER_API_KEY=sk-or-v1-...
    2. Test 2 themes first:
       python generate_studio_assets.py --themes venice_canal swiss_alps
    3. Generate ALL 22 outdoor themes (resumes automatically if interrupted!):
       python generate_studio_assets.py --all
    4. Cost-saving fast mode (sky + far + 8 props = 3 calls/theme):
       python generate_studio_assets.py --all --no-mid
    5. Rebuild index.json after manually placing PNGs/ZIPs into assets/studio/<theme>/:
       python generate_studio_assets.py --scan-only
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

try:
    from PIL import Image, ImageFilter
except ImportError:
    print("[ERROR] Pillow 라이브러리가 필요합니다. 먼저 아래 명령어를 실행해 주세요:")
    print("        pip install pillow")
    sys.exit(1)

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_MODEL = "google/gemini-3.1-flash-image-preview"
DEFAULT_OUT_DIR = Path("assets") / "studio"

STYLE_BASE = (
    "Vibrant anime cartoon sports game art, crisp cel-shaded painterly illustration, "
    "clean bold forms, luminous daylight atmosphere, Studio Ghibli meets Makoto Shinkai "
    "arcade racing game art direction, NO text, NO letters, NO logos, NO UI, NO watermarks, "
    "NO cyclists or people."
)

# All 22 outdoor themes in FUN-RIDE 3D (Multi-Theme Tours automatically pull from these!)
THEMES: dict[str, dict[str, str]] = {
    "venice_canal": {
        "name": "베네치아 운하",
        "sky": "Warm Mediterranean golden-afternoon azure sky fading to soft apricot horizon, painterly cream cumulus clouds",
        "far": "Distant Italian Venice skyline with St. Mark's Campanile bell tower, white marble Renaissance domes, warm terracotta palazzos",
        "mid": "Midground row of ochre, rose, and coral Venetian canal buildings with arched windows, stone bridges, and cypress tips",
        "props": "striped wooden Venetian mooring pole, terracotta flower pot with geraniums, ornate iron Venetian street lamp, stone lion pedestal, wooden gondola prow, cafe bistro umbrella, weathered stone balustrade pillar, potted Mediterranean olive tree"
    },
    "swiss_alps": {
        "name": "스위스 알프스",
        "sky": "Crisp high-altitude Swiss cobalt-blue alpine sky with bright fluffy white mountain clouds",
        "far": "Majestic jagged snow-capped Swiss Alps glacier peaks and iconic Matterhorn summit silhouette under clear sun",
        "mid": "Lush emerald alpine pine mountain ridges, wooden mountain chalets, and cascading glacial waterfalls",
        "props": "snow-dusted alpine spruce tree, cozy wooden Swiss chalet cabin, red-and-white Swiss hiking signpost, wooden cowbell fence post, alpine granite boulder with edelweiss, classic red mountain railway signal, pine woodpile shelter, blooming alpine flower bush"
    },
    "dessert_bakery": {
        "name": "디저트 베이커리 타운",
        "sky": "Sweet pastel cotton-candy sky with soft cream-pink clouds and warm golden sunlight glow",
        "far": "Whimsical rolling frosted strawberry cake hills, whipped-cream mountain peaks topped with giant cherries, pastel wafer towers",
        "mid": "Storybook European patisserie bakery roofs, giant frosted donuts, pastel macaron arches, and candy-striped awnings",
        "props": "giant glazed strawberry donut stand, stack of pastel macarons, golden croissant sculpture, whipped-cream cupcake bush, waffle-cone pine tree, caramel financier cottage sign, vintage patisserie striped lamp post, cream-puff flower cluster"
    },
    "space_station": {
        "name": "우주 정거장 은하수",
        "sky": "Deep cosmic indigo-black starfield with luminous violet-cyan Milky Way nebula river and crisp twinkling stars",
        "far": "Curving luminous blue atmospheric horizon of Planet Earth and ringed golden Saturn floating in deep space",
        "mid": "Futuristic white-and-cyan orbital space station ring structures, sleek solar array wings, and distant orbital habitats",
        "props": "sleek sci-fi solar panel tower, glowing cyan holographic beacon pillar, white orbital communication dish, futuristic metallic cargo pod, floating neon energy ring pylon, sci-fi space dome module, robotic asteroid probe beacon, luminous starlight bollard"
    },
    "desert_oasis": {
        "name": "사막 피라미드 오아시스",
        "sky": "Rich golden-hour desert sky transitioning from deep turquoise zenith to radiant warm apricot horizon",
        "far": "Monumental Great Pyramids of Giza silhouettes and sweeping wind-carved golden sandstone mesas",
        "mid": "Sunlit rolling desert sand dunes, ancient sandstone temple colonnades, and distant emerald oasis palms",
        "props": "tall desert date palm tree, weathered Egyptian sandstone obelisk, carved limestone temple pillar, desert rock boulder with cactus, ornate bronze brazier torch stand, woven desert caravan tent awning, terracotta amphora jar cluster, turquoise oasis reed tuft"
    },
    "sky_island": {
        "name": "구름 위 하늘섬 열기구",
        "sky": "Joyful sunlit sky-blue zenith melting into luminous pastel cloud-sea horizon with soft sunbeams",
        "far": "Floating emerald sky-islands with rocky undersides, glistening cascading waterfalls, and colorful festival hot-air balloons",
        "mid": "Closer floating grassy rock islets with charming white windmills, wooden airship docks, and drifting clouds",
        "props": "colorful striped hot-air balloon floating low, charming wooden sky-island windmill, white stone lantern pillar, floating crystal cluster on mossy rock, festive bunting flag pole, blossoming cloud-cherry tree, miniature brass weathervane tower, hanging flower basket post"
    },
    "secret_garden": {
        "name": "비밀정원",
        "sky": "Warm sunlit morning storybook garden sky with soft cream clouds and gentle diagonal golden sunbeams",
        "far": "Lush watercolor giant garden tree canopy, sunlit timber veranda eaves, and cozy botanical greenhouse silhouette",
        "mid": "Oversized emerald garden ferns, climbing ivy trellises, blooming hydrangea bushes, and warm cedar picket fences",
        "props": "giant red-and-cream spotted mushroom, oversized clover leaf cluster, vintage wooden thread spool, blooming pink hydrangea bush, miniature rustic wooden lantern, giant dewdrop fern frond, weathered terracotta garden pot, storybook mossy stepping stone"
    },
    "calm_trail": {
        "name": "고요한 수변 힐링",
        "sky": "Soft peaceful overcast morning mist sky in gentle pale slate-blue and warm pearl white",
        "far": "Soft low-contrast misty rolling hills and calm distant treeline fading into morning fog",
        "mid": "Serene lakeside birch and willow groves with muted sage foliage and calm waterside reeds",
        "props": "slender white silver birch tree, minimalist wooden lakeside bench, soft tall lakeside reed grass, smooth river pebble cairn, understated timber trail milepost, weeping willow branch bush, muted sage shrub, minimalist gray stone bollard"
    },
    "undersea": {
        "name": "심해 해저 유리터널",
        "sky": "Deep luminous ocean water overhead with shimmering turquoise caustic surface glow and slanted underwater sunbeams",
        "far": "Mysterious deep-sea coral canyon silhouettes, giant kelp forest shadows, and distant swimming whale silhouette",
        "mid": "Colorful bioluminescent coral reef ridges, giant sea fan corals, and rocky ocean trench arches",
        "props": "glowing pink brain coral cluster, tall swaying emerald kelp plant, luminous cyan sea anemone, orange branching staghorn coral, giant fluted clam shell, mossy deep-sea basalt rock spire, sunken bronze ship anchor, glowing jellyfish lantern cluster"
    },
    "night_highway": {
        "name": "야간 고속도로",
        "sky": "Crisp starlit midnight navy expressway sky with luminous full moon and subtle warm amber city horizon glow",
        "far": "Sparkling distant metropolitan night skyline with lit warm-gold skyscraper windows and dark mountain ridge",
        "mid": "Highway overpass silhouettes, glowing expressway toll plaza lights, and illuminated distant urban apartments",
        "props": "modern tall LED highway streetlamp, green Korean expressway directional sign post, reflective chevron curve sign, glowing blue Hi-Pass pylon, illuminated highway emergency phone box, sleek steel sound-barrier panel, dark roadside pine silhouette, glowing amber road delineator"
    },
    "giant_room": {
        "name": "거인의 방 미니어처",
        "sky": "Cozy sunlit giant bedroom ceiling glow with soft warm diagonal window sunbeams",
        "far": "Colossal sunlit bedroom windows with pastel curtains, giant wooden bookshelves packed with colorful books",
        "mid": "Oversized toy building blocks, giant ceramic coffee mug, stacked hardcover books, and wooden desk organizer",
        "props": "giant yellow sharpened pencil upright, stack of colorful plastic LEGO bricks, giant red-and-white soda can, oversized ceramic coffee mug, giant colorful Rubik's cube, pink-and-blue rubber eraser block, giant wooden chess rook piece, oversized coiled paperclip sculpture"
    },
    "f1_circuit": {
        "name": "F1 그랑프리 서킷",
        "sky": "Crisp bright European race-day blue sky with dynamic fast-moving white cumulus clouds",
        "far": "FIA Grade-1 Grand Prix circuit stadium grandstands, white curved canopy roofs, and tall stadium floodlight towers",
        "mid": "Modern F1 pit buildings, team paddock club glass lounges, vertical F1 timing tower, and sponsor gantries",
        "props": "red-and-white stacked tire barrier wall, FIA marshal flag post with checkered flag, sleek white circuit floodlight mast, red-and-black F1 distance marker board 100m, broadcast TV camera crane tower, colorful team hospitality tent, carbon sponsor hoarding board, circuit safety bollard cluster"
    },
    "savanna": {
        "name": "아프리카 사바나 초원",
        "sky": "Warm sunlit African golden-blue sky fading to bright amber horizon with wide flat-bottomed clouds",
        "far": "Iconic snow-capped Mount Kilimanjaro silhouette and broad golden red-earth savanna mesas",
        "mid": "Wide sunlit Serengeti plains dotted with flat-topped umbrella acacia trees and granite kopje rock outcrops",
        "props": "iconic wide umbrella acacia tree, massive ancient baobab tree, warm red-earth termite mound, golden savanna grass tuft cluster, weathered sun-bleached acacia log, sandstone kopje boulder, thorny savanna shrub, wooden safari trail signpost"
    },
    "mountain": {
        "name": "산악 성곽 숲길",
        "sky": "Crisp sunlit Korean mountain blue sky with warm golden sunlit cumulus clouds",
        "far": "Layered majestic Korean granite mountain ranges with sunlit emerald slopes and mist-filled valleys",
        "mid": "Ancient Korean stone mountain fortress walls (Namhansanseong) winding over lush pine-forested hills",
        "props": "gnarled Korean red pine tree, weathered stone fortress battlement block, traditional Korean wooden pavilion signpost, granite mountain boulder with moss, blooming wild azalea bush, lush broad-leaf oak tree, stacked stone trail cairn, rustic wooden guardrail post"
    },
    "hanriver": {
        "name": "한강 강변길",
        "sky": "Clear luminous Seoul riverside blue sky with crisp white anime summer clouds",
        "far": "Seoul Namsan mountain with N Seoul Tower and sleek modern Gangnam riverside skyscrapers",
        "mid": "Suspension river bridges, lush riverside park tree lines, and bright Han River waterfront promenades",
        "props": "blooming pink cherry blossom tree, green riverside willow tree, modern Seoul riverside park lamp, iconic red Korean cycling certification booth, blue Han River bike lane sign, sleek wooden park bench, riverside wildflower planter, white cable-stayed bridge pylon"
    },
    "coast": {
        "name": "제주 에메랄드 해안",
        "sky": "Vibrant tropical Jeju turquoise-blue ocean sky with bright cream-gold sunlit cumulus clouds",
        "far": "Gentle volcanic Hallasan mountain silhouette and emerald offshore island across sparkling blue sea",
        "mid": "Coastal cliffs with white offshore wind turbines, red-and-white coastal lighthouses, and palm-lined bays",
        "props": "tall swaying Jeju palm tree, Jeju volcanic basalt stone wall section, traditional basalt Dol Hareubang statue, bright yellow canola flower bush, red-and-white coastal lighthouse, white coastal wind turbine mast, weathered wooden beach surfboard sign, coastal volcanic rock with sea grass"
    },
    "taebaek": {
        "name": "태백 바위 협곡",
        "sky": "Clear vibrant cerulean sky with crisp stylized floating white clouds",
        "far": "Dramatic stylized jagged azure mountain spires and towering stepped terracotta red-rock canyon mesas",
        "mid": "Sculpted layered sienna canyon cliffs topped with bright emerald highland shrubs and pine clusters",
        "props": "layered terracotta canyon rock spire, highland emerald pine tree, red sandstone boulder cluster, yellow highland wildflower bush, rustic canyon timber guardrail, mountain pass elevation marker stone, wind-sculpted juniper tree, red-and-white canyon reflector post"
    },
    "snow": {
        "name": "겨울 설원 눈길",
        "sky": "Crisp icy winter cobalt-to-ice-blue sky with soft sunlit snow clouds",
        "far": "Gleaming snow-covered alpine ridges and frost-dusted winter mountain peaks",
        "mid": "Dense snow-laden evergreen spruce forests and cozy winter ski-lodge rooftops with warm glowing windows",
        "props": "heavy snow-laden evergreen pine tree, cozy wooden winter cabin lantern post, cheerful scarfed snowman, frosted birch tree, snow-covered granite boulder, bright orange winter snow-depth pole, wooden ski-trail direction sign, icicle-draped timber fence"
    },
    "city": {
        "name": "애니 네온 도심 시티",
        "sky": "Luminous Makoto Shinkai anime blue sky with crisp cyan-lit towering cumulus clouds",
        "far": "Dense vibrant Tokyo-Seoul anime metropolis skyscraper skyline with tall broadcast tower",
        "mid": "Midground glass office buildings with glowing colorful vertical neon billboards, awnings, and street trees",
        "props": "sleek urban streetlight with glowing neon banner, Japanese-Korean glowing vending machine, blooming urban cherry blossom tree, colorful anime cafe awning storefront, modern pedestrian traffic light pole, sleek subway entrance canopy, glowing cyan digital kiosk, urban planter box with shrubs"
    },
    "japan_autumn": {
        "name": "가을 단풍 계곡",
        "sky": "Clear crisp autumn sky transitioning from pale cerulean to warm sunlit golden-apricot horizon",
        "far": "Hazy blue-lavender distant alpine peaks above misty orange-and-gold autumn mountain valley slopes",
        "mid": "Fiery crimson and golden-amber maple forest hillsides overlooking a bright turquoise mountain river",
        "props": "vibrant crimson Japanese maple tree, golden-yellow ginkgo tree, weathered stone garden lantern (toro), mossy riverside slate boulder, vermilion wooden shrine torii pillar, red-leaf autumn bush, rustic bamboo fence section, warm timber bridge railing post"
    },
    "countryside": {
        "name": "무지개 시골 언덕길",
        "sky": "Dreamy pastel aqua-mint anime countryside sky with soft glowing rainbow arch and giant creamy cumulus clouds",
        "far": "Layered pastel teal-mint and emerald wooded rolling rural hills",
        "mid": "Charming sunlit rural village rooftops, terraced green fields, and wooden utility poles stretching along hills",
        "props": "classic anime wooden utility pole with wires, sunlit emerald broad-leaf country tree, charming red-roofed countryside mailbox, blooming roadside cosmos flower cluster, rustic wooden farm fence, yellow countryside curve mirror, green rice-paddy scarecrow, mossy stone village signpost"
    },
    "rainbow_pop": {
        "name": "레인보우 팝 하이웨이",
        "sky": "Vivid joyful azure pop-art sky with bold twin pastel rainbows and giant pure-white marshmallow clouds",
        "far": "Playful pastel toy-block city skyline in coral, sky-blue, lemon-yellow, mint, and lavender",
        "mid": "Cheerful pop-art geometric arches, candy-colored spheres, and bright arcade festival flags",
        "props": "bright pink-and-cyan pop-art lollipop tree, pastel yellow geometric star totem, colorful striped arcade flag pole, playful giant turquoise cube stack, glowing neon rainbow arch pillar, glossy coral-orange pop-art sphere bush, vibrant cyan palm silhouette, pastel checkered speed-boost sign"
    }
}


def load_api_key(cli_key: str | None) -> str:
    if cli_key:
        return cli_key.strip()
    env_key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if env_key:
        return env_key
    for env_path in (Path(".env"), Path(".env.local")):
        if env_path.is_file():
            for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
                line = line.strip()
                if line.startswith("OPENROUTER_API_KEY="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        return val
    try:
        entered = input("OpenRouter API Key (sk-or-v1-...)를 입력하세요: ").strip()
        if entered:
            return entered
    except EOFError:
        pass
    print("[ERROR] OPENROUTER_API_KEY가 설정되지 않았습니다.")
    sys.exit(1)


def call_openrouter_image(
    api_key: str,
    model: str,
    prompt: str,
    aspect_ratio: str = "21:9",
    temperature: float = 0.65,
    retries: int = 3,
) -> Image.Image:
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": [{"type": "text", "text": prompt}]}],
        "modalities": ["image", "text"],
        "image_config": {"aspect_ratio": aspect_ratio},
        "max_tokens": 1200,
        "temperature": temperature,
    }
    data = json.dumps(payload).encode("utf-8")
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://fun-ride-3d.local",
        "X-Title": "FUN-RIDE 3D Studio Asset Generator",
    }

    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(OPENROUTER_URL, data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            img_url = extract_image_url(body)
            if not img_url:
                raise RuntimeError("OpenRouter 응답에서 이미지를 찾지 못했습니다.")
            return decode_image_url(img_url)
        except urllib.error.HTTPError as e:
            err_txt = e.read().decode("utf-8", errors="ignore")[:300]
            last_err = RuntimeError(f"HTTP {e.code}: {err_txt}")
            if e.code in (401, 402, 403):
                raise last_err
        except Exception as e:
            last_err = e

        wait_s = 4 * attempt
        print(f"    [재시도 {attempt}/{retries}] {last_err} -> {wait_s}초 후 재시도...")
        time.sleep(wait_s)

    raise RuntimeError(f"이미지 생성 실패: {last_err}")


def extract_image_url(body: dict[str, Any]) -> str | None:
    msg = (body.get("choices") or [{}])[0].get("message") or {}
    images = msg.get("images")
    if isinstance(images, list) and images:
        first = images[0]
        if isinstance(first, dict):
            url = (first.get("image_url") or {}).get("url") or first.get("url")
            if url:
                return str(url)

    content = msg.get("content")
    if isinstance(content, list):
        for part in content:
            if not isinstance(part, dict):
                continue
            if part.get("type") == "image_url" and (part.get("image_url") or {}).get("url"):
                return str(part["image_url"]["url"])
            if part.get("type") == "image" and part.get("url"):
                return str(part["url"])
            if (part.get("image_url") or {}).get("data"):
                return "data:image/png;base64," + str(part["image_url"]["data"])
            if part.get("data"):
                return "data:image/png;base64," + str(part["data"])
            if (part.get("inline_data") or {}).get("data"):
                mime = part["inline_data"].get("mime_type") or "image/png"
                return f"data:{mime};base64,{part['inline_data']['data']}"
    elif isinstance(content, str):
        if content.startswith("data:image") or content.startswith("http"):
            return content
        if len(content) > 200 and re.match(r"^[A-Za-z0-9+/=\s]+$", content[:120]):
            return "data:image/png;base64," + content.strip()
    return None


def decode_image_url(img_url: str) -> Image.Image:
    if img_url.startswith("data:image"):
        b64 = img_url.split(",", 1)[1]
        raw = base64.b64decode(b64)
        return Image.open(io.BytesIO(raw)).convert("RGBA")
    req = urllib.request.Request(img_url, headers={"User-Agent": "FUN-RIDE-3D-Generator/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return Image.open(io.BytesIO(r.read())).convert("RGBA")


def chroma_key_magenta(img: Image.Image, tolerance: float = 78.0, softness: float = 34.0) -> Image.Image:
    """Remove solid #FF00FF chroma-key background with smooth anti-aliased edge + magenta despill."""
    rgba = img.convert("RGBA")
    if HAS_NUMPY:
        arr = np.array(rgba, dtype=np.float32)
        r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
        # Magenta key strength: high R & B, low G, balanced R~B
        key_dist = np.sqrt((255.0 - r) ** 2 + (g * 1.35) ** 2 + (255.0 - b) ** 2)
        alpha_f = np.clip((key_dist - tolerance) / max(1.0, softness), 0.0, 1.0)
        # Also catch darker/lighter pure magenta shades where min(R, B) >> G
        mag_excess = np.minimum(r, b) - g * 1.45
        rb_diff = np.abs(r - b)
        soft_mag = np.logical_and(mag_excess > 62.0, rb_diff < 52.0)
        alpha_f = np.where(soft_mag, np.minimum(alpha_f, np.clip(1.0 - (mag_excess - 62.0) / 55.0, 0.0, 1.0)), alpha_f)

        # Despill edge pixels so no pink halo remains around silhouettes
        edge_mask = np.logical_and(alpha_f > 0.0, alpha_f < 0.99)
        despill_cap = np.minimum(255.0, g * 1.18 + 24.0)
        r = np.where(edge_mask, np.minimum(r, despill_cap), r)
        b = np.where(edge_mask, np.minimum(b, despill_cap), b)

        out = np.stack([r, g, b, a * alpha_f], axis=-1).clip(0, 255).astype(np.uint8)
        return Image.fromarray(out, mode="RGBA")

    # Pure Pillow fallback
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            dist = ((255 - r) ** 2 + (g * 1.35) ** 2 + (255 - b) ** 2) ** 0.5
            af = max(0.0, min(1.0, (dist - tolerance) / max(1.0, softness)))
            mag = min(r, b) - g * 1.45
            if mag > 62 and abs(r - b) < 52:
                af = min(af, max(0.0, 1.0 - (mag - 62) / 55.0))
            if 0.0 < af < 0.99:
                cap = int(min(255, g * 1.18 + 24))
                r = min(r, cap)
                b = min(b, cap)
            px[x, y] = (r, g, b, int(a * af))
    return rgba


def make_horizontal_seamless(img: Image.Image, blend_ratio: float = 0.08) -> Image.Image:
    """Eliminate horizontal wrap seam for 360° cylindrical panorama textures via edge crossfade."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    bw = max(16, int(w * blend_ratio))
    if bw * 2 >= w:
        return rgba

    if HAS_NUMPY:
        arr = np.array(rgba, dtype=np.float32)
        # Shift horizontally by half so the original outer edges meet cleanly at center,
        # blend across the seam, then shift back!
        half = w // 2
        shifted = np.roll(arr, half, axis=1)
        left_strip = arr[:, :bw, :]
        right_strip = arr[:, w - bw :, :]
        t = np.linspace(0.0, 1.0, bw, dtype=np.float32)[None, :, None]
        # Smoothstep curve for invisible transition
        ts = t * t * (3.0 - 2.0 * t)
        blended = right_strip * (1.0 - ts) + left_strip * ts
        start = half - bw // 2
        shifted[:, start : start + bw, :] = blended
        out = np.roll(shifted, -half, axis=1).clip(0, 255).astype(np.uint8)
        return Image.fromarray(out, mode="RGBA")

    # Pure Pillow fallback: crossfade right edge onto left edge
    out = rgba.copy()
    p_src = rgba.load()
    p_out = out.load()
    for x in range(bw):
        t = x / max(1, bw - 1)
        ts = t * t * (3.0 - 2.0 * t)
        rx = w - bw + x
        for y in range(h):
            r1, g1, b1, a1 = p_src[rx, y]
            r2, g2, b2, a2 = p_src[x, y]
            p_out[x, y] = (
                int(r1 * (1 - ts) + r2 * ts),
                int(g1 * (1 - ts) + g2 * ts),
                int(b1 * (1 - ts) + b2 * ts),
                int(a1 * (1 - ts) + a2 * ts),
            )
    return out


def slice_prop_grid(sheet: Image.Image, cols: int = 4, rows: int = 2, max_size: int = 448) -> list[Image.Image]:
    """Chroma-key a 4x2 prop sheet and slice into tight-cropped transparent PNGs."""
    keyed = chroma_key_magenta(sheet)
    w, h = keyed.size
    cw, ch = w // cols, h // rows
    results: list[Image.Image] = []
    for r in range(rows):
        for c in range(cols):
            # Inset 2% to avoid neighbor cell bleed
            pad_x = max(2, int(cw * 0.02))
            pad_y = max(2, int(ch * 0.02))
            box = (c * cw + pad_x, r * ch + pad_y, (c + 1) * cw - pad_x, (r + 1) * ch - pad_y)
            cell = keyed.crop(box)
            # Trim transparent border cleanly
            alpha = cell.getchannel("A")
            # Ignore stray alpha < 16 when computing tight crop
            mask = alpha.point(lambda v: 255 if v >= 16 else 0)
            bbox = mask.getbbox()
            if not bbox:
                continue
            bx0, by0, bx1, by1 = bbox
            if (bx1 - bx0) < 20 or (by1 - by0) < 20:
                continue
            # Add small 4px margin around subject
            cropped = cell.crop((
                max(0, bx0 - 4),
                max(0, by0 - 4),
                min(cell.width, bx1 + 4),
                min(cell.height, by1 + 4),
            ))
            if max(cropped.width, cropped.height) > max_size:
                cropped.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
            results.append(cropped)
    return results


def resize_max_width(img: Image.Image, max_w: int = 2048) -> Image.Image:
    if img.width <= max_w:
        return img
    ratio = max_w / float(img.width)
    return img.resize((max_w, max(1, int(round(img.height * ratio)))), Image.Resampling.LANCZOS)


def build_sky_prompt(spec: dict[str, str]) -> str:
    return (
        f"Ultra-wide seamless panoramic sky backdrop for a 3D cycling game. "
        f"Scene: {spec['sky']}. "
        f"{STYLE_BASE} "
        f"Composition: pure open sky and clouds filling the entire frame from top to bottom, "
        f"NO ground, NO buildings, NO mountains at the bottom, matching left and right edges for 360-degree seamless horizontal looping."
    )


def build_layer_prompt(spec: dict[str, str], role: str) -> str:
    desc = spec[role]
    band = "distant horizon mountains/skyline sitting along the lower 55% of the frame" if role == "far" else "midground scenic silhouette sitting along the lower 50% of the frame"
    return (
        f"Ultra-wide seamless 2D game parallax {role.upper()} layer isolated on a FLAT SOLID PURE MAGENTA (#FF00FF) chroma-key background. "
        f"Subject: {desc}. "
        f"{STYLE_BASE} "
        f"CRITICAL RULES: The entire upper sky area above the {band} MUST be 100% flat uniform solid #FF00FF magenta with zero gradients, zero mist fading into magenta, zero purple glow, and crisp edges. "
        f"Left and right ends of the silhouette should sit at matching height for 360-degree seamless looping."
    )


def build_props_prompt(spec: dict[str, str]) -> str:
    return (
        f"A clean 4-columns by 2-rows (8 total) 2D game decoration prop sprite sheet on a 100% FLAT SOLID PURE MAGENTA (#FF00FF) background. "
        f"Theme: {spec['name']}. "
        f"Include these 8 distinct standalone upright roadside objects, one centered per invisible cell with generous #FF00FF magenta padding between them and NO grid lines or boxes: "
        f"{spec['props']}. "
        f"{STYLE_BASE} "
        f"CRITICAL RULES: Pure flat uniform #FF00FF magenta background everywhere around each object, NO ground shadows, NO floor strips, NO borders, NO labels or numbers, crisp silhouette edges."
    )


def scan_and_write_master_index(out_dir: Path) -> dict[str, Any]:
    """Scan assets/studio/<key>/ folders and build assets/studio/index.json for zero-upload auto-loading."""
    out_dir.mkdir(parents=True, exist_ok=True)
    packs: dict[str, Any] = {}
    role_speeds = {"sky": 0.05, "far": 0.20, "mid": 0.50, "near": 0.88}
    skip_names = {"props_atlas.png", "sheet.png", "sheet_padded.png", "strip.png", "atlas.png"}

    for sub in sorted(out_dir.iterdir()):
        if not sub.is_dir():
            continue
        key = sub.name
        layers: list[dict[str, Any]] = []
        props: list[dict[str, Any]] = []

        # 1. Read parallax.json if present, else detect sky/far/mid/near PNGs directly
        pjson = sub / "parallax.json"
        if pjson.is_file():
            try:
                meta = json.loads(pjson.read_text(encoding="utf-8"))
                for l in meta.get("layers", []):
                    fn = l.get("file")
                    role = l.get("role")
                    if fn and role in role_speeds and (sub / fn).is_file():
                        with Image.open(sub / fn) as im:
                            w, h = im.size
                        layers.append({
                            "role": role,
                            "file": fn,
                            "width": w,
                            "height": h,
                            "scrollSpeed": l.get("scrollSpeed", role_speeds[role]),
                        })
            except Exception:
                pass
        if not layers:
            for role in ("sky", "far", "mid", "near"):
                for ext in (".png", ".webp", ".jpg"):
                    cand = sub / f"{role}{ext}"
                    if cand.is_file():
                        with Image.open(cand) as im:
                            w, h = im.size
                        layers.append({
                            "role": role,
                            "file": cand.name,
                            "width": w,
                            "height": h,
                            "scrollSpeed": role_speeds[role],
                        })
                        break

        # 2. Read props/manifest.json or scan props/*.png
        pdir = sub / "props"
        if pdir.is_dir():
            mjson = pdir / "manifest.json"
            if mjson.is_file():
                try:
                    meta = json.loads(mjson.read_text(encoding="utf-8"))
                    items = meta.get("props") or meta.get("items") or []
                    for it in items:
                        fn = it.get("file") or it.get("fileName")
                        if fn and fn.lower() not in skip_names and (pdir / fn).is_file():
                            with Image.open(pdir / fn) as im:
                                w, h = im.size
                            props.append({"file": fn, "name": it.get("name", fn), "width": w, "height": h})
                except Exception:
                    pass
            if not props:
                for pf in sorted(pdir.iterdir()):
                    if pf.is_file() and pf.suffix.lower() in (".png", ".webp") and pf.name.lower() not in skip_names:
                        with Image.open(pf) as im:
                            w, h = im.size
                        props.append({"file": pf.name, "name": pf.stem, "width": w, "height": h})

        if layers or props:
            packs[key] = {
                "updatedAt": int(time.time() * 1000),
                "layers": layers,
                "props": props,
            }

    master = {
        "version": 1,
        "updatedAt": int(time.time() * 1000),
        "themeCount": len(packs),
        "packs": packs,
    }
    index_path = out_dir / "index.json"
    index_path.write_text(json.dumps(master, ensure_ascii=False, indent=2), encoding="utf-8")
    return master


def generate_theme(
    theme_key: str,
    api_key: str,
    model: str,
    out_dir: Path,
    include_mid: bool = True,
    include_props: bool = True,
    force: bool = False,
) -> None:
    spec = THEMES[theme_key]
    tdir = out_dir / theme_key
    pdir = tdir / "props"
    tdir.mkdir(parents=True, exist_ok=True)
    pdir.mkdir(parents=True, exist_ok=True)

    print(f"\n=== [{theme_key}] {spec['name']} 생성 시작 ===")
    roles = ["sky", "far"] + (["mid"] if include_mid else [])
    role_speeds = {"sky": 0.05, "far": 0.20, "mid": 0.50}
    layers_meta: list[dict[str, Any]] = []

    for role in roles:
        out_file = tdir / f"{role}.png"
        if out_file.is_file() and not force:
            with Image.open(out_file) as im:
                w, h = im.size
            print(f"  - {role}.png 이미 존재 (건너뜀, 덮어쓰려면 --force)")
            layers_meta.append({"role": role, "file": f"{role}.png", "width": w, "height": h, "scrollSpeed": role_speeds[role]})
            continue

        print(f"  - {role}.png 생성 중 ({model})...")
        prompt = build_sky_prompt(spec) if role == "sky" else build_layer_prompt(spec, role)
        img = call_openrouter_image(api_key, model, prompt, aspect_ratio="21:9", temperature=0.65)
        if role != "sky":
            img = chroma_key_magenta(img)
        img = make_horizontal_seamless(img, blend_ratio=0.08)
        img = resize_max_width(img, 2048)
        if role == "sky":
            img.convert("RGB").save(out_file, format="PNG", optimize=True)
        else:
            img.save(out_file, format="PNG", optimize=True)
        layers_meta.append({"role": role, "file": f"{role}.png", "width": img.width, "height": img.height, "scrollSpeed": role_speeds[role]})
        print(f"    -> 저장 완료: {out_file} ({img.width}x{img.height})")

    # Save parallax.json
    (tdir / "parallax.json").write_text(
        json.dumps({"version": 1, "theme": theme_key, "layers": layers_meta}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    if include_props:
        existing_props = sorted(pdir.glob("prop_*.png"))
        if existing_props and not force:
            print(f"  - props/ ({len(existing_props)}개) 이미 존재 (건너뜀)")
        else:
            print(f"  - 도로변 소품 8종 시트 생성 중...")
            sheet = call_openrouter_image(api_key, model, build_props_prompt(spec), aspect_ratio="16:9", temperature=0.55)
            sliced = slice_prop_grid(sheet, cols=4, rows=2, max_size=448)
            for old_f in pdir.glob("prop_*.png"):
                old_f.unlink(missing_ok=True)
            prop_items = []
            for idx, im in enumerate(sliced, 1):
                fn = f"prop_{idx:02d}.png"
                im.save(pdir / fn, format="PNG", optimize=True)
                prop_items.append({"file": fn, "name": f"{theme_key}_prop_{idx:02d}", "width": im.width, "height": im.height})
            (pdir / "manifest.json").write_text(
                json.dumps({"version": 1, "theme": theme_key, "props": prop_items}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            print(f"    -> 투명 소품 {len(prop_items)}개 슬라이스 저장 완료: {pdir}")

    # Update master assets/studio/index.json immediately after every theme!
    master = scan_and_write_master_index(out_dir)
    print(f"  ✓ assets/studio/index.json 갱신 완료 (현재 자동 적용 테마: {master['themeCount']}종)")


def main() -> None:
    ap = argparse.ArgumentParser(description="FUN-RIDE 3D 전 코스 스튜디오 배경·소품 자동 일괄 생성기")
    ap.add_argument("--all", action="store_true", help="야외 22개 전체 테마 일괄 생성")
    ap.add_argument("--themes", nargs="+", help="지정한 테마만 생성 (예: --themes venice_canal swiss_alps)")
    ap.add_argument("--list", action="store_true", help="지원하는 22개 테마 목록 및 생성 현황 출력")
    ap.add_argument("--scan-only", action="store_true", help="API 호출 없이 assets/studio 폴더를 스캔해 index.json만 갱신")
    ap.add_argument("--no-mid", action="store_true", help="비용 절약 모드: mid 레이어를 생략하고 sky + far + props만 생성")
    ap.add_argument("--no-props", action="store_true", help="배경 레이어만 생성하고 소품은 생략")
    ap.add_argument("--force", action="store_true", help="이미 생성된 파일도 강제로 다시 생성")
    ap.add_argument("--model", default=DEFAULT_MODEL, help=f"OpenRouter 이미지 모델 ID (기본: {DEFAULT_MODEL})")
    ap.add_argument("--out", default=str(DEFAULT_OUT_DIR), help="출력 경로 (기본: assets/studio)")
    ap.add_argument("--api-key", default=None, help="OpenRouter API 키 직접 전달 (미지정 시 환경변수/.env 사용)")
    args = ap.parse_args()

    out_dir = Path(args.out)

    if args.list:
        print(f"=== FUN-RIDE 3D 지원 야외 테마 ({len(THEMES)}종) ===")
        for k, v in THEMES.items():
            tdir = out_dir / k
            has_bg = (tdir / "far.png").is_file() or (tdir / "sky.png").is_file()
            p_cnt = len(list((tdir / "props").glob("*.png"))) if (tdir / "props").is_dir() else 0
            status = f"[완료: 배경 {'O' if has_bg else 'X'}, 소품 {p_cnt}개]" if (has_bg or p_cnt) else "[미생성]"
            print(f"  {k:16s} | {v['name']:16s} | {status}")
        return

    if args.scan_only:
        master = scan_and_write_master_index(out_dir)
        print(f"✅ 스캔 완료: {out_dir / 'index.json'} 갱신됨 (자동 적용 테마 {master['themeCount']}종)")
        for k, pk in master["packs"].items():
            print(f"   - {k}: 배경 {len(pk['layers'])}장, 소품 {len(pk['props'])}개")
        return

    targets: list[str] = []
    if args.all:
        targets = list(THEMES.keys())
    elif args.themes:
        for t in args.themes:
            if t not in THEMES:
                print(f"[ERROR] 알 수 없는 테마입니다: {t} (--list 로 확인 가능)")
                sys.exit(1)
            targets.append(t)
    else:
        ap.print_help()
        print("\n예시:")
        print("  python generate_studio_assets.py --themes venice_canal swiss_alps")
        print("  python generate_studio_assets.py --all")
        return

    api_key = load_api_key(args.api_key)
    calls_per_theme = (2 if args.no_mid else 3) + (0 if args.no_props else 1)
    print(f"총 {len(targets)}개 테마 생성 예정 (모델: {args.model}, 테마당 최대 {calls_per_theme}회 호출, NumPy 가속: {'ON' if HAS_NUMPY else 'OFF'})")

    for i, tk in enumerate(targets, 1):
        print(f"\n[{i}/{len(targets)}] 테마 처리 중: {tk}")
        try:
            generate_theme(
                tk,
                api_key=api_key,
                model=args.model,
                out_dir=out_dir,
                include_mid=not args.no_mid,
                include_props=not args.no_props,
                force=args.force,
            )
        except Exception as exc:
            print(f"  [!] {tk} 생성 중 오류 발생: {exc}")
            print("  -> 지금까지 완료된 테마는 index.json에 저장되었습니다. 같은 명령을 다시 실행하면 이어서 진행됩니다.")

    print("\n🎉 모든 작업이 완료되었습니다!")
    print("   이제 assets/ 폴더와 함께 GitHub 저장소에 푸시하면 전 코스에 자동 적용됩니다.")


if __name__ == "__main__":
    main()
