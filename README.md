# 此去无归 · THE UNRETURNED

一款网页端 2D 太空射击游戏（HTML5 Canvas），支持**单人 / 双人合作**，含多波次敌机、两关 BOSS、Roguelike 卡牌强化系统。

**▶ 在线试玩（Beta v0.23）：<https://ukifubye.github.io/TheUnreturned/>**

> 建议桌面端 Chrome / Edge / Safari 全屏体验，需要键盘操作。

---

## 操作说明

| 技能 | 效果 | P1 | P2 |
|------|------|----|----|
| 移动 | 战机方向控制 | `W A S D` | `I J K L` |
| 射击 | 自动开火 | — | — |
| 🛡 护盾 | 消耗 10 能量，2 秒无敌 | `G` | `'` |
| 🌀 翻滚 | 1 秒闪避免伤，冷却 3 秒 | `V` | `/` |
| ⚡ 终极技 | 能量满 20 释放，清场（BOSS 除外） | `C` | `.` |

---

## 内容

- `index.html` — 单文件游戏（内嵌 CSS + JS + Web Audio 音效）
- `images/` — 战机、敌机、BOSS、弹药等素材
- `docs/产品开发文档.md` — 设计文档与完整版本历史（v0.1 → v0.23）

## 本地运行

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

（直接双击 `index.html` 也能玩，但部分浏览器对本地图片加载有限制，起个静态服务器更稳。）

## 版本

当前仓库内容为 **Beta v0.23（2026-08-05）**，变更细节见 `docs/产品开发文档.md`。
