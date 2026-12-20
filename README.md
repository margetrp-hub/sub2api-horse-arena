# OH! 薅乐马（3A 地下算力地堡）

面向 **Sub2API** 与 **NewAPI** 的开源轻量级挂机经营看板游戏，采用 [MIT 许可证](./LICENSE)，全仓库统一为 **3A 暖调地下算力地堡（UE5 Lumen / Pixar 风格剖面微缩）** 单一美术与交互体系。

- **唯一主入口（`index.html` / `bunker.html`）**：`地表 → B1 ~ B10` 11 层超高清水准原生 UE5 Lumen 地下算力地堡。包含 **Lv.1 → Lv.35 阶梯建设与每 5 级产速质变倍增**、**10 位 3A 小马船员派驻/升星/地心远征**、**12 枚 R/SR/SSR 楼层增益芯片**、**6 大地堡科技树**、**官方 8 位 AI 天团串门互动**、**B3 保底扭蛋机**、**连续签到与月度 30 级免费赛季通行证**、**24 项永久产速终身成就**、**算力飞升跨纪元与 6 大星核圣物殿**，以及纯正向加成的 **个人 Token 超频与全站周耗协作空投**。
- **单线开源开箱即用**：不需要另装游戏管理后台、注册体系或充值系统；统一支持 `ohlao-sub2api` 同域内嵌（`/api/v1/game/*`）、独立 Sub2API、独立 NewAPI（零 PostgreSQL，通过 `GAME_DATA_DIR` 本地 JSON 持久化）与零配置 Demo 试玩。完整适配矩阵见 [COMPATIBILITY.md](./deploy/COMPATIBILITY.md)，素材与依赖说明见 [NOTICE.md](./NOTICE.md)。

正式 Release 自动附带同版本的 `oh-haolema-lite-<版本>.tar.gz`，包含现成前端和必要服务。下载后填 `.env` 即可启动，见[轻量包说明](deploy/lite/README.md)和[自动发布/补发](deploy/LITE-RELEASE.md)。

| 使用方式 | 需要配置 | 当前支持范围 |
| --- | --- | --- |
| 本地试玩 | 无 | 3A 多层地堡完整建设 / 升级 / 放置收益 / 事件 / B3 扭蛋试玩（本地存储） |
| Sub2API 内嵌 | 同域部署 | 直连 `/api/v1/game/*`，复用主站账号与实时近 7 日榜单 |
| Sub2API 独立 | `USAGE_SOURCE=sub2api` + 只读管理员凭据 | 用户身份、近 7 日榜单、跨会话地堡与积分持久化（`GAME_DATA_DIR`） |
| New API 独立 | `USAGE_SOURCE=newapi` + 管理员 Token 与用户 ID | 用户身份、近 7 日榜单、跨会话地堡与积分持久化（`GAME_DATA_DIR`） |
| 账户积分扩展 | 可选积分桥地址与站点凭据 | 现有积分桥协议；游戏积分与真实网关余额严格隔离 |

## 本地运行

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:5173/> 即可体验完整 3A 地下算力地堡（未连上游时自动进入零配置演示模式）。

接入自己的网关时，复制 `deploy/game-api.env.example` 为 `deploy/game-api.env`，选择 `USAGE_SOURCE` 并填写对应地址和服务端凭据，然后在另一个终端启动（Node.js 22 或更新版本）：

```bash
node --env-file=deploy/game-api.env server/index.mjs
```

本地指定适配器地址：

```text
http://127.0.0.1:5173/?api=http://127.0.0.1:8788
```

## 真实数据架构

```text
NewAPI / Sub2API
        |
        v
server/index.mjs  (服务端凭据、缓存、脱敏、地堡状态持久化 GAME_DATA_DIR)
        |
        v
GET /api/v1/game/{capabilities,ranking,bunker}
POST /api/v1/game/bunker/{unlock,upgrade,collect,event}
        |
        v
3A 地下算力地堡（Canvas 2D + 预渲染 3A 场景与小马居民）
```

上游 Token 只允许出现在服务端环境变量中。浏览器只收到脱敏用户名和聚合后的公开榜单数据。

## 测试与构建

```bash
npm run test:api
npm run test:practice
npm run test:auth
npm run build
```

部署拆分、环境变量、Nginx 和回滚说明见 [`deploy/README.md`](./deploy/README.md) 与 [`deploy/COMPATIBILITY.md`](./deploy/COMPATIBILITY.md)。
