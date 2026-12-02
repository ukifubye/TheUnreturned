#!/usr/bin/env python3
"""从原始大图重新生成 sprite sheet：工具/图片/开发文档里的 beta build 都能跑。

做了两件事：
1. 重采样：每个精灵按"实际屏幕绘制尺寸 × 2.5～3"缩小（覆盖 2x/3x 屏）。
   原始素材是 1328²～2048² 的 AI 出图，而游戏里只画到 48～120 px，不缩小纯属浪费带宽。
2. 拼图集：7 张图合成 1 张 → 浏览器只发 1 次请求，避免国内访问 GitHub Pages 时逐张排队的耗时累加。

用法（source 指向解压后的 build 目录里的 images/，含 7 张原始大图）：
    python3 tools/build_spritesheet.py ~/Desktop/beta_extract/beta/images
输出 beta/images/sprites.png，并打印可直接粘回 beta/index.html 的 SPRITE_RECTS。
改布局后必须同步 SPRITE_RECTS，否则画面错位。
"""
import json
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / 'beta' / 'images' / 'sprites.png'

# 目标边长 = 屏幕最大绘制尺寸(CSS px) × 2.5～3，兼顾 Retina 屏清晰度与文件体积
TARGET = {
    'P1.png': 144, 'P2.png': 144,          # 战机 48px
    'boss.png': 300, 'BossB.png': 300,     # BOSS 120×100
    'cannon.png': 150,                     # 炮弹 50×40
    'missle.png': 132,                     # 导弹 44×44
    'laser.png': 120,                      # 激光 40×40
}

# 排布顺序：(IMG 里的 key, 源文件名)
ROWS = [
    [('bossB', 'BossB.png'), ('boss', 'boss.png')],
    [('cannon', 'cannon.png'), ('p1', 'P1.png'), ('p2', 'P2.png'),
     ('missileImg', 'missle.png'), ('laserImg', 'laser.png')],
]
SHEET_W = 768   # 每行净宽必须 ≤ SHEET_W
PAD = 4         # 精灵四周留 4px 透明边，防止线性缩放时采样到邻居像素


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1]).expanduser()
    missing = [f for _, f in sum(ROWS, []) if not (src / f).exists()]
    if missing:
        sys.exit(f'缺少源文件：{missing}（在 {src} 下）')

    scaled = {}
    for _, fname in sum(ROWS, []):
        im = Image.open(src / fname).convert('RGBA')
        size = TARGET[fname]
        scaled[fname] = im.resize((size, size), Image.LANCZOS)

    heights = [max(scaled[f].height for _, f in row) for row in ROWS]
    sheet_h = sum(h + 2 * PAD for h in heights)
    sheet = Image.new('RGBA', (SHEET_W, sheet_h), (0, 0, 0, 0))

    rects, y = {}, 0
    for row, row_h in zip(ROWS, heights):
        x = PAD
        for key, fname in row:
            im = scaled[fname]
            sheet.paste(im, (x, y + PAD))
            rects[key] = [x, y + PAD, im.width, im.height]
            x += im.width + PAD * 2
            if x > SHEET_W:
                sys.exit(f'第 {y} 行超出 SHEET_W={SHEET_W}，请调大 SHEET_W 或重排行')
        y += row_h + PAD * 2

    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT, 'PNG', optimize=True, compress_level=9)
    # WebP 有损：实测 q88 在游戏实际尺寸下与 PNG 不可区分，体积只有 1/4
    webp = OUT.with_suffix('.webp')
    sheet.save(webp, 'WEBP', quality=88, method=6)

    print(f'{OUT}  {sheet.width}x{sheet.height}  {OUT.stat().st_size / 1024:.0f} KB'
          f'  |  {webp.name} {webp.stat().st_size / 1024:.0f} KB'
          f'（原始素材 {sum((src / f).stat().st_size for _, f in sum(ROWS, [])) / 1e6:.1f} MB）')
    print('\nconst SPRITE_RECTS = {')
    for key, r in rects.items():
        print(f'    {key + ":":12} [{r[0]:4}, {r[1]:4}, {r[2]:4}, {r[3]:4}],')
    print('};')


if __name__ == '__main__':
    main()
