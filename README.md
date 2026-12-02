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
│   └── images/            # sprites.webp（88 KB，主用）+ sprites.png（362 KB，兜底）
├── tools/build_spritesheet.py  # 从原始大图重采样并生成图集（可复现）
├── docs/产品开发文档.md      # 设计文档与完整版本历史（v0.1 → v0.24）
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

加载慢的两个根因都处理掉了：

1. **素材尺寸**：原图是 1328²～2048² 的 AI 出图，游戏里只画到 48～120 px。现在按「实际绘制尺寸 × 2.5～3」重采样（覆盖 2x/3x 屏），10.2 MB → 88 KB（WebP）/ 362 KB（PNG 兜底）。
2. **请求数**：原来是 7 张图逐个下载，国内访问 GitHub Pages 时每张都有 ~300 ms TTFB 且排队累加（实测 460→2900 ms 递增）。现在 7 个精灵拼成一张图集，**只发 1 次请求**；代码里用 `SPRITE_RECTS` 源矩形从图集裁切。
3. **格式**：主用 WebP（q88，实测在实际绘制尺寸下与 PNG 无法区分），不支持 WebP 的老浏览器 `onerror` 自动回退 PNG。

改素材后重新生成图集（source 指向解压的 build 目录里的 `images/`，含 7 张原图）：

```bash
python3 tools/build_spritesheet.py /path/to/build/images
# 把打印出的 SPRITE_RECTS 粘回 beta/index.html
```

## 版本

当前仓库内容为 **Beta v0.24（2026-12-02）**，变更细节见 `docs/产品开发文档.md`。

## 回归测试

改完代码后跑一遍冒烟测试（32 项断言：崩溃点 / 输入层 / 双人碰撞 / 平衡 / BOSS 计分 / 关卡流转 / 重开绑定）：

```bash
python3 -m http.server 8000          # 打开 http://localhost:8000/beta/
# F12 控制台 → 粘贴 tools/smoke_test.js 全文 → 回车
```

为什么用"直接调用 update()"而不是等真实帧：后台标签页的 rAF 会被浏览器节流，等待真实帧的测试不可靠；
这套用例是确定性的，可直接定位到具体状态。
