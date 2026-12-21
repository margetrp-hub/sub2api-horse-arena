# OH! 薅乐马 — 3A 地下算力地堡

> 面向 **Sub2API** 与 **NewAPI** 站点的开源 3A 地下放置经营看板游戏（MIT 许可证）
> 把全站真实 API Token 消耗转化为一座 11 层不断向下深挖演化的地下算力地堡，纯正向超频加成，零氪、零外挂依赖、2 分钟 Docker 开箱即用。

![3A 地下算力地堡实景](docs/screenshots/bunker-overview.webp)

---

## 核心特性

- **11 层全独立 3A 实景横切面（`地表 -> B1 ~ B10`）**：
  - `B1 ~ B4` 配备 **T1 初创 / T2 进阶 / T3 殿堂** 三阶段建筑实景进化（升至 Lv.5 / Lv.10 实时换景）；
  - `B5 ~ B10`（液氮超频实验室、全栈模型炼丹房、暗物质算力金库、量子张量圣殿、戴森球微缩炉心、星际中继母舰港）均配备 **一楼一景专属 3A 实景房间**。
- **真实 API 生态深度联动（纯正向加成，与真实钱包严格隔离）**：
  - **个人 Token 7 日超频**：`1.0x -> 2.6x` 无惩罚纯正向产速倍增 + 实时算力瀑布拆解图。
  - **主力模型映射 AI 天团**：自动识别玩家近 7 日主用模型家族（Claude / Gemini / OpenAI / DeepSeek / Kimi / 豆包 / MiniMax / Grok），对应官方 AI 天团成员获得金色共鸣环，接待时享 **+50% 积分与双倍羁绊**。
  - **地表昼夜光影 + 全站周度星际奇观塔**：地表随真实时间切换晨曦/暖昼/黄昏/星空霓虹，全站玩家共同投料在地表实景建成 4 阶段星际算力灯塔。
- **数月可持续的长线正反馈闭环**：
  - **值守归来战报**：离线归来一键全收蓄能积分与返航远征队，升级前显示精确 Before -> After 产速增量与质变预告。
  - **10 位 3A 小马船员 + 搭档羁绊剧场 + 15 分钟~24 小时地心远征**。
  - **B6 琥珀调参炼丹炉**（温度 / 上下文 / 并发旋钮组合探索 8 种丹方）、**B3 双保底扭蛋机**、**12 枚 R/SR/SSR 芯片与 3 大套装共鸣**。
  - **30 天全勤印章矩阵 + 30 级免费月度赛季通行证 + 24 项永久产速终身成就 + 跨纪元星核飞升**。
- **OHLao Craft UI 黑曜石黄铜交互体验**：零悬停位移形变、落点金属水波纹、升级高光扫光与浮标、贝塞尔弧线能量球入账、纵轴滚轮里程碑数字、桌面端快捷键与移动端双指缩放全适配。

| 升级进化实机效果 | 深入 B5~B10 专属 3A 实景 |
| :---: | :---: |
| ![升级与进化光效](docs/screenshots/bunker-upgrade-fx.webp) | ![B5-B10 专属实景](docs/screenshots/bunker-deep-floors.webp) |

---

## 2 分钟 Docker 开箱即用

只需填写 3 行环境变量即可在自有 **Sub2API** 或 **NewAPI** 站点旁一键启动（无需 PostgreSQL，地堡进度通过 `/data` 本地 JSON 原子持久化）：

```bash
git clone https://github.com/margetrp-hub/sub2api-horse-arena.git
cd sub2api-horse-arena
cp .env.example .env
# 编辑 .env，选择 USAGE_SOURCE=sub2api 或 newapi 并填入上游地址与只读管理员凭据
docker compose up -d --build
```

启动后访问 `http://127.0.0.1:8098/`，或通过 Nginx 反向代理挂载到主站 `/game/` 路径（见 [`deploy/nginx-game.example.conf`](./deploy/nginx-game.example.conf)）。

### 站点白标自定义（免重新构建）

支持直接通过 `.env` 环境变量或 `runtime-config.js` 替换品牌徽章、地堡标题与积分单位：

```js
// public/runtime-config.js（示例见 public/runtime-config.example.js）
window.OH_HAOLEMA_RUNTIME = {
  apiBase: "",
  source: "sub2api",
  brand: {
    emblem: "MY!",
    title: "我的算力地堡",
    pointsLabel: "算力豆",
  },
};
```

---

## 对接矩阵

| 模式 | 需要配置 | 说明 |
| --- | --- | --- |
| 零配置本地试玩 | 无 | 自动进入 Demo 模式，浏览器本地存档，体验全部玩法 |
| Sub2API 同域内嵌 | 同域反代 `/api/v1/game/*` | 自动复用主站登录态、实时 7 日榜单与主力模型映射 |
| Sub2API 独立部署 | `USAGE_SOURCE=sub2api` + 只读 Admin API Key | 独立容器运行，零侵入主站数据库 |
| NewAPI 独立部署 | `USAGE_SOURCE=newapi` + 管理员 Token 与用户 ID | 完整支持 NewAPI 榜单、用户识别与地堡持久化 |

完整适配契约与轻量发行包说明见 [`deploy/COMPATIBILITY.md`](./deploy/COMPATIBILITY.md) 与 [`deploy/lite/README.md`](./deploy/lite/README.md)。

---

## 架构概览

```mermaid
flowchart LR
  U["玩家浏览器 / 手机端"] --> WEB["3A 算力地堡前端<br/>Canvas 2D + OHLao Craft UI"]
  WEB -->|"/api/v1/game/*"| API["Node 22 轻量适配器<br/>server/index.mjs"]
  API -->|"只读拉取脱敏排行与主力模型"| GW["Sub2API / NewAPI 上游"]
  API -->|"原子 JSON 持久化"| DATA["GAME_DATA_DIR /data<br/>与真实钱包严格隔离"]
```

---

## 桌面端快捷键

| 按键 | 功能 |
| --- | --- |
| `1` ~ `5` | 快捷打开/切换 `建设 / 马团 / 扭蛋 / 榜单 / 任务` |
| `6` 或 `C` | 打开/切换 `图鉴、超频与战报海报` |
| `Space` | 一键收取离线产出 |
| `Esc` | 关闭当前弹窗、归来战报或楼层检视器 |
| 滚轮 / 拖拽 | 纵向浏览楼层，按住 `Ctrl + 滚轮` 缩放视角 |

---

## 本地开发与验证

```bash
npm ci
npm run dev                  # 启动前端 http://127.0.0.1:5173/（自动零配置试玩）
npm run test:api             # 统一契约与防雪崩经济单测
npm run test:practice        # 实践与数据脱敏单测
npm run test:auth            # 鉴权与身份隔离单测
npm run build                # 构建生产包 dist/
```

生产环境拆分部署、Nginx 反代和回滚脚本见 [`deploy/README.md`](./deploy/README.md)。
