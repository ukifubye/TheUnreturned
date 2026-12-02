# 此去无归 · THE UNRETURNED

一款网页端 2D 太空射击游戏（HTML5 Canvas），支持**单人 / 双人合作**，含多波次敌机、两关 BOSS、Roguelike 卡牌强化系统。

**▶ 在线试玩：<https://ukifubye.github.io/TheUnreturned/>**

> 国内访问慢的话用这个镜像（jsDelivr 加速，实测快 5～6 倍）：
> **<https://gcore.jsdelivr.net/gh/ukifubye/TheUnreturned@main/beta/index.html>**

> 建议桌面端 Chrome / Edge / Safari，全屏体验，需要键盘操作。

---

## 目录结构

```
/
├── index.html              # 版本入口（选版本、看操作说明）
├── beta/                   # Beta 版，自包含
│   ├── index.html          # 游戏本体（单文件：内嵌 CSS + JS + Web Audio）
│   └── images/             # 精灵素材（已压缩，共 ~365 KB）
├── docs/产品开发文档.md      # 设计文档与完整版本历史（v0.1 → v0.23）
├── README.md
├── .nojekyll
└── .gitignore
```

发布新版本：把新构建放进自己的目录（覆盖 `beta/`，或新建 `release/`），再在根 `index.html` 加一张卡片即可。每个版本目录自包含，互不影响。

## 操作说明

| 技能 | 效果 | P1 | P2 |
|------|------|----|----|
| 移动 | 战机方向控制 | `W A S D` | `I J K L` |
| 射击 | 自动开火 | — | — |
| 🛡 护盾 | 消耗 10 能量，2 秒无敌 | `G` | `'` |
| 🌀 翻滚 | 1 秒闪避免伤，冷却 3 秒 | `V` | `/` |
| ⚡ 终极技 | 能量满 20 释放，清场（BOSS 除外） | `C` | `.` |

## 本地运行

```bash
python3 -m http.server 8000   # 打开 http://localhost:8000
```

## 性能说明

`beta/images/` 的精灵已按实际屏幕绘制尺寸（最大 300px，覆盖 2x/3x 屏）重采样并优化压缩：素材总量 **10.2 MB → 365 KB**。
原图是 1328²～2048² 的大图，而游戏里只画到 48～120 px，纯属浪费；GitHub Pages 从国内拉大文件又极慢
（实测 ~80 KB/s，单张 BossB 就要 58 秒，7 张图累计两分钟以上——这就是"加载非常慢"的原因）。

## 版本

当前仓库内容为 **Beta v0.23（2026-08-05）**，变更细节见 `docs/产品开发文档.md`。
