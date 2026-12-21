// 复制为 public/runtime-config.js 或挂载到部署目录根目录下的 runtime-config.js
// 修改后无需重新构建前端，刷新页面即可生效（支持站点白标自定义）
window.OH_HAOLEMA_RUNTIME = {
  apiBase: "",
  rankingPath: "/api/v1/game/ranking",
  pollMs: 30000,
  source: "sub2api", // "sub2api" | "newapi"
  brand: {
    emblem: "OH!",
    title: "薅乐马算力地堡",
    pointsLabel: "积分",
  },
};
