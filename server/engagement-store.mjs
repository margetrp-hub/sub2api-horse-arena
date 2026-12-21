import fs from "node:fs";
import path from "node:path";

export const PRACTICE_PASS_SCORE = 500;
export const BOSS_POKE_THRESHOLD = 10;
export const MAX_DAILY_EVENTS = 15;
export const GACHA_SINGLE_COST = 60;
export const GACHA_TEN_COST = 540;
export const SEASON_MAX_LEVEL = 30;
export const SEASON_XP_PER_LEVEL = 300;

export const DECOR_CATALOG = [
  { id: "orange_cat", label: "沙发招财橘猫", slot: "pet", cost: 0, unlockHint: "B3 茶水间常驻店宠" },
  { id: "lucky_plant", label: "地堡龟背竹", slot: "desk", cost: 20, unlockHint: "20 积分兑换" },
  { id: "retro_lamp", label: "黄铜矿工灯", slot: "desk", cost: 35, unlockHint: "35 积分兑换" },
  { id: "iced_tea", label: "冰红茶补给箱", slot: "desk", cost: 15, unlockHint: "15 积分兑换" },
  { id: "mech_kb", label: "RGB 机械键盘", slot: "gear", cost: 40, unlockHint: "40 积分兑换" },
  { id: "gold_trophy", label: "算力金马杯", slot: "trophy", cost: 60, unlockHint: "60 积分或单局 500 分解锁" },
];

export const BUNKER_FLOORS = [
  {
    id: "surface",
    code: "地表",
    name: "街角算力亭",
    subtitle: "伪装门面与黄铜防爆电梯",
    roomTheme: "b1",
    tint: "",
    unlockCost: 0,
    maxLevel: 10,
    upgradeCosts: [65, 130, 240, 420, 720, 1200, 1950, 3100, 4900],
    tierNames: ["街角铁门", "暖木算力亭", "黄铜接待亭", "秋枫灯亭", "算力门厅", "全息驿站", "霓虹哨塔", "黄金穹顶", "算力地标", "传奇总部"],
    yieldPerLevel: 2,
  },
  {
    id: "b1",
    code: "B1",
    name: "算力指挥大厅",
    subtitle: "牛老板坐镇与编程工位",
    roomTheme: "b1",
    tint: "",
    unlockCost: 0,
    maxLevel: 10,
    upgradeCosts: [75, 150, 280, 490, 840, 1400, 2300, 3650, 5800],
    tierNames: ["红砖初创室", "暖木工位厅", "拱顶指挥部", "黄铜调度厅", "多核协作舱", "极客战略厅", "全息作战室", "超频总控部", "旗舰指令厅", "黄金中枢殿"],
    yieldPerLevel: 5,
  },
  {
    id: "b2",
    code: "B2",
    name: "GPU 液冷核心",
    subtitle: "铜管蒸汽与高密算力机柜",
    roomTheme: "b2",
    tint: "",
    unlockCost: 0,
    maxLevel: 10,
    upgradeCosts: [90, 180, 330, 580, 1000, 1680, 2750, 4400, 7000],
    tierNames: ["风冷旧机柜", "双排机柜阵", "铜管液冷室", "蓝光冷却舱", "超导散热环", "高压算力墙", "万卡集束 bay", "极寒液冷核", "恒星散热阵", "无限算力炉"],
    yieldPerLevel: 8,
  },
  {
    id: "b3",
    code: "B3",
    name: "茶水扭蛋休闲层",
    subtitle: "冰红茶吧台与扭蛋猫咖",
    roomTheme: "b3",
    tint: "",
    unlockCost: 120,
    maxLevel: 10,
    upgradeCosts: [125, 250, 460, 810, 1380, 2300, 3800, 6100, 9600],
    tierNames: ["泡面补给角", "冰茶小吧台", "橘猫咖啡厅", "扭蛋游戏角", "暖木酒廊", "复古街机厅", "星光猫咖馆", "黑胶音乐吧", "奢华休整层", "永恒摸鱼殿"],
    yieldPerLevel: 12,
  },
  {
    id: "b4",
    code: "B4",
    name: "深层晶石矿脉",
    subtitle: "凿岩钻机与黄金算力岩脉",
    roomTheme: "deep",
    tint: "",
    unlockCost: 380,
    maxLevel: 10,
    upgradeCosts: [185, 360, 660, 1160, 1980, 3300, 5400, 8700, 13800],
    tierNames: ["木桩探矿道", "蒸汽凿岩井", "黄金矿脉区", "双机掘进坑", "晶石精炼站", "高压共振矿", "深地富矿床", "赤金晶矿库", "地幔开采站", "源晶宝库"],
    yieldPerLevel: 17,
  },
  {
    id: "b5",
    code: "B5",
    name: "液氮超频实验室",
    subtitle: "深冷蓝光与高频张量实验",
    roomTheme: "b2",
    tint: "rgba(38, 178, 224, 0.16)",
    unlockCost: 1050,
    maxLevel: 10,
    upgradeCosts: [280, 540, 980, 1720, 2950, 4900, 8000, 12800, 20400],
    tierNames: ["液氮冷雾舱", "零下超频台", "蓝晶谐振室", "超导试验场", "冰核机柜阵", "极低温中枢", "量子冷却库", "绝对零度湾", "冰晶超算舱", "永恒超频核"],
    yieldPerLevel: 25,
  },
  {
    id: "b6",
    code: "B6",
    name: "全栈模型炼丹房",
    subtitle: "百亿参数调优与暖木炼丹炉",
    roomTheme: "b1",
    tint: "rgba(232, 146, 56, 0.14)",
    unlockCost: 2600,
    maxLevel: 10,
    upgradeCosts: [420, 810, 1480, 2600, 4450, 7400, 12000, 19200, 30500],
    tierNames: ["微调试验台", "琥珀炼丹炉", "梯度蒸馏室", "多模态工坊", "参数锻造厅", "千亿训练 bay", "权重结晶库", "涌现观测室", "智慧熔炉厅", "大统一炼丹殿"],
    yieldPerLevel: 36,
  },
  {
    id: "b7",
    code: "B7",
    name: "暗物质算力金库",
    subtitle: "紫金晶岩与深层储能库",
    roomTheme: "deep",
    tint: "rgba(154, 88, 224, 0.18)",
    unlockCost: 6200,
    maxLevel: 10,
    upgradeCosts: [650, 1250, 2280, 4000, 6800, 11400, 18500, 29600, 47000],
    tierNames: ["紫晶探矿库", "暗能采集井", "重力井矿bay", "虚空晶石阵", "反物质熔舱", "暗纹保险库", "星尘聚能窟", "高维晶矿脉", "奇点储能室", "暗金圣库"],
    yieldPerLevel: 52,
  },
  {
    id: "b8",
    code: "B8",
    name: "量子张量圣殿",
    subtitle: "光子互联与量子比特阵列",
    roomTheme: "b2",
    tint: "rgba(64, 214, 186, 0.16)",
    unlockCost: 14500,
    maxLevel: 10,
    upgradeCosts: [1000, 1920, 3500, 6150, 10500, 17500, 28500, 45500, 72000],
    tierNames: ["量子位初阵", "纠缠光路舱", "叠加态机房", "张量矩阵厅", "光子总控湾", "超弦计算室", "波函数圣堂", "量子霸权核", "时空推演殿", "无限并行圣殿"],
    yieldPerLevel: 75,
  },
  {
    id: "b9",
    code: "B9",
    name: "戴森球微缩炉心",
    subtitle: "赤金恒星熔炉与无限供能",
    roomTheme: "deep",
    tint: "rgba(235, 114, 48, 0.18)",
    unlockCost: 32000,
    maxLevel: 10,
    upgradeCosts: [1550, 2980, 5400, 9500, 16200, 27000, 44000, 70000, 110000],
    tierNames: ["微型聚变环", "赤焰能量井", "日冕采能 bay", "恒星磁约束", "熔金热能库", "戴森环雏形", "超新星反应舱", "双星供能炉", "恒星引擎核", "微缩戴森球"],
    yieldPerLevel: 110,
  },
  {
    id: "b10",
    code: "B10",
    name: "星际中继母舰港",
    subtitle: "深空算力中继与银河总控",
    roomTheme: "b3",
    tint: "rgba(86, 166, 255, 0.16)",
    unlockCost: 72000,
    maxLevel: 10,
    upgradeCosts: [2400, 4600, 8400, 14800, 25200, 42000, 68000, 108000, 170000],
    tierNames: ["深空信号基", "轨道停泊舱", "曲率通讯台", "星图酒廊港", "跃迁中继核", "星际网关 bay", "银河调度港", "文明灯塔台", "方舟指挥舰", "宇宙算力母港"],
    yieldPerLevel: 165,
  },
];

export const CREW_CATALOG = [
  { id: "wrench_qiang", name: "扳手阿强", role: "运维工程师", rarity: "R", spriteRow: 0, specialtyFloor: "b2", specialtyBonus: 25, recruitCost: 0, trait: "液冷老手" },
  { id: "tea_ju", name: "冰茶小橘", role: "茶水补给员", rarity: "R", spriteRow: 1, specialtyFloor: "b3", specialtyBonus: 25, recruitCost: 0, trait: "冰茶续命" },
  { id: "drill_zhuang", name: "钻头大壮", role: "深井掘进手", rarity: "R", spriteRow: 2, specialtyFloor: "b4", specialtyBonus: 25, recruitCost: 140, trait: "岩脉爆破" },
  { id: "code_xiaoma", name: "摸鱼码农马", role: "全栈值班员", rarity: "R", spriteRow: 0, specialtyFloor: "b1", specialtyBonus: 28, recruitCost: 180, trait: "手速如飞" },
  { id: "cryo_chen", name: "液氮陈工", role: "低温超频师", rarity: "SR", spriteRow: 0, specialtyFloor: "b5", specialtyBonus: 36, recruitCost: 420, trait: "极寒调优" },
  { id: "alch_laoma", name: "炼丹老马", role: "首席炼丹师", rarity: "SR", spriteRow: 1, specialtyFloor: "b6", specialtyBonus: 38, recruitCost: 720, trait: "零 429 体质" },
  { id: "vault_guard", name: "暗金守卫马", role: "金库总巡查", rarity: "SR", spriteRow: 2, specialtyFloor: "b7", specialtyBonus: 40, recruitCost: 1200, trait: "紫晶寻脉" },
  { id: "tensor_sage", name: "张量学霸马", role: "量子架构师", rarity: "SSR", spriteRow: 0, specialtyFloor: "b8", specialtyBonus: 48, recruitCost: 2400, trait: "并行奇才" },
  { id: "dyson_chief", name: "炉心熔铸长", role: "恒星能源官", rarity: "SSR", spriteRow: 2, specialtyFloor: "b9", specialtyBonus: 52, recruitCost: 4200, trait: "熔炉增压" },
  { id: "star_admiral", name: "星际总工长", role: "传奇总控官", rarity: "SSR", spriteRow: 1, specialtyFloor: "b10", specialtyBonus: 58, recruitCost: 7200, trait: "全层共鸣王" },
];

const STAR_SHARDS = [0, 2, 4, 6, 10];

export const CHIP_CATALOG = [
  { id: "copper_turbo", name: "铜管涡轮芯片", rarity: "R", setId: "cryo", setName: "极寒超导套", effectLabel: "本层产出 +20%", floorPct: 20, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "iced_tea_cap", name: "冰茶蓄能模块", rarity: "R", setId: "slacker", setName: "带薪摸鱼套", effectLabel: "离线蓄能 +2h，本层 +10%", floorPct: 10, globalPct: 0, offlineHoursBonus: 2, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "brass_gear", name: "黄铜齿轮组", rarity: "R", setId: "singularity", setName: "量子奇点套", effectLabel: "本层产出 +18%，小马共鸣 +8%", floorPct: 18, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 8 },
  { id: "coffee_heater", name: "暖炉提神模组", rarity: "R", setId: "slacker", setName: "带薪摸鱼套", effectLabel: "点击事件 +2 积分，本层 +14%", floorPct: 14, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 2, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "cryo_matrix", name: "液冷超导矩阵", rarity: "SR", setId: "cryo", setName: "极寒超导套", effectLabel: "本层产出 +40%", floorPct: 40, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "event_magnet", name: "事件磁吸模组", rarity: "SR", setId: "slacker", setName: "带薪摸鱼套", effectLabel: "点击事件 +4 积分，本层 +18%", floorPct: 18, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 4, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "shield_429", name: "429 熔断护盾", rarity: "SR", setId: "cryo", setName: "极寒超导套", effectLabel: "全堡所有楼层全局 +15%", floorPct: 0, globalPct: 15, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "resonance_coil", name: "同频共振线圈", rarity: "SR", setId: "singularity", setName: "量子奇点套", effectLabel: "小马共鸣 +25%，本层 +22%", floorPct: 22, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 25 },
  { id: "gold_prism", name: "黄金晶石增幅器", rarity: "SSR", setId: "singularity", setName: "量子奇点套", effectLabel: "本层产出 +65%", floorPct: 65, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "quantum_core", name: "量子并行核心", rarity: "SSR", setId: "cryo", setName: "极寒超导套", effectLabel: "Token 超频 +0.25x，本层 +30%", floorPct: 30, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0.25, vipBonusPct: 0, crewResonancePct: 0 },
  { id: "vip_beacon", name: "天团召唤信标", rarity: "SSR", setId: "slacker", setName: "带薪摸鱼套", effectLabel: "AI 天团接待奖励 +50%，本层 +30%", floorPct: 30, globalPct: 0, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 50, crewResonancePct: 0 },
  { id: "singularity_amp", name: "奇点复利引擎", rarity: "SSR", setId: "singularity", setName: "量子奇点套", effectLabel: "全堡全局 +25%，本层 +35%", floorPct: 35, globalPct: 25, offlineHoursBonus: 0, eventPointsBonus: 0, overclockBonus: 0, vipBonusPct: 0, crewResonancePct: 0 },
];

export const CHIP_SET_DEFS = [
  { id: "cryo", name: "极寒超导套", tier2Desc: "2件：暴击率 +15%，全堡产速 +12%", tier4Desc: "4件：暴击率 +30%，全堡产速 +28%" },
  { id: "slacker", name: "带薪摸鱼套", tier2Desc: "2件：离线蓄能 +6h，全堡产速 +12%", tier4Desc: "4件：离线蓄能 +14h，事件积分 +4" },
  { id: "singularity", name: "量子奇点套", tier2Desc: "2件：小马共鸣 +20%，全堡产速 +15%", tier4Desc: "4件：小马共鸣 +40%，全堡产速 +40%" },
];

export const CREW_SYNERGY_DEFS = [
  { id: "syn_cryo_pair", name: "师徒焊死散热管", crewIds: ["wrench_qiang", "cryo_chen"], bonusPct: 35, desc: "同层值班时，该层总产出额外 +35%", banter: ["师父递扳手！", "液氮阀焊死零降频！"] },
  { id: "syn_tea_code", name: "下午茶永动机", crewIds: ["code_xiaoma", "tea_ju"], bonusPct: 30, desc: "同层值班时，该层总产出 +30% 且事件积分 +2", banter: ["冰红茶续命到账！", "手速拉满零 Bug！"] },
  { id: "syn_deep_gold", name: "深岩黄金搭档", crewIds: ["drill_zhuang", "vault_guard"], bonusPct: 38, desc: "同层值班时，该层总产出额外 +38%", banter: ["钻头全功率破岩！", "高纯晶石全部入库！"] },
  { id: "syn_model_sages", name: "千亿参数双圣", crewIds: ["alch_laoma", "tensor_sage"], bonusPct: 45, desc: "同层值班时，该层总产出额外 +45%", banter: ["梯度收敛丝滑！", "张量阵列全并行！"] },
  { id: "syn_star_command", name: "星海恒星统帅", crewIds: ["dyson_chief", "star_admiral"], bonusPct: 55, desc: "同层值班时，该层总产出额外 +55%", banter: ["戴森炉满载供能！", "银河航线全绿起航！"] },
];

export const ALCHEMY_RECIPES = [
  { id: "pill_sota", name: "神级满血权重丹", rarity: "SSR", summary: "30 分钟全堡产速 +45% 与 +55 积分 + 1 扭蛋币", flavor: "Loss 曲线一竿子插到底，评测榜单全线屠榜" },
  { id: "pill_lora", name: "黄金 LoRA 结晶", rarity: "SR", summary: "随机获得 1 枚增益芯片与 +30 积分", flavor: "低秩微调四两拨千斤，炼出高纯度算力贴片" },
  { id: "pill_flash", name: "极速蒸馏内核", rarity: "SR", summary: "20 分钟全堡产速 +30% 与 +28 积分 + 1 小马碎片", flavor: "首字延迟压进毫秒级，小马干活快出残影" },
  { id: "pill_cot", name: "深度慢思考金丹", rarity: "SR", summary: "+42 积分与 +60 赛季经验", flavor: "反复推演十万步思维链，悟出高阶调度真谛" },
  { id: "pill_rag", name: "外挂知识库灵丸", rarity: "R", summary: "+28 积分，概率附赠 VIP 邀请函", flavor: "百万文档秒级召回，连牛老板都挑不出毛病" },
  { id: "pill_repeat", name: "复读机废丹", rarity: "R", summary: "奇葩图鉴收集 +20 积分", flavor: "你好你好你好你好……虽然废了但极具收藏价值" },
  { id: "pill_halluc", name: "赛博幻觉奇丹", rarity: "R", summary: "奇葩图鉴收集 +22 积分 + 1 小马碎片", flavor: "一本正经胡说八道但语气极其自信，顺手摸出一片碎片" },
  { id: "pill_oom", name: "显存炸炉焦丹", rarity: "R", summary: "奇葩图鉴收集 +24 积分", flavor: "CUDA out of memory！炉盖蹦飞但炸出了焦香金块" },
];

export const WONDER_TIERS = [
  { tier: 1, target: 2500, minContrib: 120, points: 90, tickets: 1, starCores: 0, yieldPct: 5, rewardSummary: "90 积分 + 1 扭蛋币 + 全服本周 +5% 产速" },
  { tier: 2, target: 7500, minContrib: 360, points: 180, tickets: 2, starCores: 1, yieldPct: 10, rewardSummary: "180 积分 + 2 扭蛋币 + 1 星核 + 全服本周 +10% 产速" },
  { tier: 3, target: 18000, minContrib: 900, points: 320, tickets: 3, starCores: 1, yieldPct: 15, rewardSummary: "320 积分 + 3 扭蛋币 + 1 星核 + 全服本周 +15% 产速" },
  { tier: 4, target: 40000, minContrib: 1800, points: 550, tickets: 4, starCores: 2, yieldPct: 22, rewardSummary: "550 积分 + 4 扭蛋币 + 2 星核 + 全服本周 +22% 产速" },
];

export const TECH_CATALOG = [
  { id: "drilling", name: "地质钻探学", desc: "降低所有楼层开挖与升级消耗", maxLevel: 10, baseCost: 85, costMult: 1.64, perLevelLabel: "建造成本 -3%/级" },
  { id: "battery", name: "离线蓄能电池", desc: "延长离线放置收益累计上限", maxLevel: 10, baseCost: 70, costMult: 1.6, perLevelLabel: "离线蓄能 +1.5h/级" },
  { id: "compound", name: "算力复利调度", desc: "全局提升全部已开挖楼层产速", maxLevel: 10, baseCost: 110, costMult: 1.68, perLevelLabel: "全堡产出 +8%/级" },
  { id: "elevator", name: "黄铜电梯提速", desc: "提高全部在岗小马的岗位共鸣效率", maxLevel: 10, baseCost: 95, costMult: 1.64, perLevelLabel: "岗位共鸣 +5%/级" },
  { id: "vip_magnet", name: "天团引力信标", desc: "提升 AI 天团串门接待积分与收益", maxLevel: 10, baseCost: 85, costMult: 1.62, perLevelLabel: "天团奖励 +10%/级" },
  { id: "gacha_luck", name: "扭蛋欧皇磁铁", desc: "提升 B3 扭蛋机 SR 与 SSR 掉率", maxLevel: 10, baseCost: 120, costMult: 1.66, perLevelLabel: "高阶掉率 +1.2%/级" },
];

export const AI_SQUAD_CATALOG = [
  { id: "hajimi", name: "哈吉米", title: "电子猫娘", spriteIndex: 0, accentColor: "#ff70a6", quote: "哼哼，今天线路全绿超丝滑喵！快夸夸哈吉米和我的四色星发夹", bondQuote: "既然给了草莓奶昔，本喵就坐镇 B1 帮你把欧气拉满喵！", favDrink: "草莓猫爪奶昔", advisorTitle: "欧气猫娘顾问", advisorPassive: "B3 扭蛋 SSR 保底降至 24 抽，全堡产速 +15%", rewardPoints: 18, buffPct: 30, rewardSummary: "18 积分与 10 分钟 +30% 产速" },
  { id: "cmei", name: "C 妹", title: "架构洁癖大小姐", spriteIndex: 1, accentColor: "#c97b63", quote: "红茶刚泡好，节点全绿。别拿凑合的 Prompt 敷衍我", bondQuote: "看在伯爵红茶温度刚好的份上，你的地堡工程预算我亲自重构。", favDrink: "皇家伯爵红茶", advisorTitle: "首席架构顾问", advisorPassive: "楼层与科技升级造价额外 -8%，全堡产速 +15%", rewardPoints: 16, tickets: 1, rewardSummary: "16 积分与 1 枚免费扭蛋币" },
  { id: "gmei", name: "G 妹", title: "银发白龙御姐", spriteIndex: 2, accentColor: "#5b8def", quote: "全线绿灯，这点流量还不值得姐放下手里的拿铁，放心冲", bondQuote: "冰博克够醇。有姐给你镇场子，超频阈值尽管往上推。", favDrink: "冰博克生椰拿铁", advisorTitle: "白龙超频统帅", advisorPassive: "Token 超频倍率额外 +0.25x，全堡产速 +18%", rewardPoints: 24, buffPct: 25, rewardSummary: "24 积分与 10 分钟 +25% 产速" },
  { id: "dafeiyu", name: "大肥鱼", title: "干饭鲸鱼娘", spriteIndex: 3, accentColor: "#38bdf8", quote: "哇今天的 Token 白米饭管够又便宜！这是流体力学黄金流线型", bondQuote: "嗝！大碗白米饭太香啦，我把储备粮仓也给你扩了一倍！", favDrink: "特盛海鲜白米饭", advisorTitle: "深海仓储总监", advisorPassive: "离线蓄能上限 +8h，收菜额外附赠 +15 积分", rewardPoints: 22, invites: 1, rewardSummary: "22 积分与 1 张 VIP 邀请函" },
  { id: "luna-lab", name: "红后", title: "蜂巢主控 AI", spriteIndex: 4, accentColor: "#ef4444", quote: "推眼镜。全站多池健康度正常，冰美式还剩半杯，无须人工干预", bondQuote: "冰美式已接收。地堡异常事件已接管为全自动秒收模式。", favDrink: "双份冷萃冰美式", advisorTitle: "全自动防御主控", advisorPassive: "在线自动秒收随机事件气泡，事件积分 +3", rewardPoints: 15, grantChip: true, rewardSummary: "15 积分与 1 枚随机增益芯片" },
  { id: "xiaoman", name: "小满", title: "OHLao 大管家", spriteIndex: 5, accentColor: "#f59e0b", quote: "刚核完一轮全站日志，各项指标都稳稳的，后院交给我看着", bondQuote: "桂花乌龙真暖胃，远征队路线和干粮我都提前打点妥当啦。", favDrink: "热泡桂花乌龙茶", advisorTitle: "总务远征大管家", advisorPassive: "所有地心远征耗时缩短 20%，远征积分 +20%", rewardPoints: 26, rewardSummary: "26 积分大管家专项补给" },
  { id: "doubao", name: "豆包", title: "邻家元气妹妹", spriteIndex: 6, accentColor: "#22c55e", quote: "来咯来咯！全站绿灯亮堂堂的，今天也一起元气开工包在我身上", bondQuote: "青柠水超清爽！今天去邻居家串门和签到都有元气双倍惊喜哦！", favDrink: "手打青柠气泡水", advisorTitle: "外交元气大使", advisorPassive: "签到与邻里互助奖励 ×1.5，全堡产速 +15%", rewardPoints: 18, tickets: 1, rewardSummary: "18 积分与 1 枚免费扭蛋币" },
  { id: "kmei", name: "K 妹", title: "越之安学霸甜妹", spriteIndex: 7, accentColor: "#8b5cf6", quote: "银色弯月发夹信号满格，两秒用荧光笔帮你划完 200 万字重点", bondQuote: "蓝莓果茶收到！所有芯片参数我都帮你重新推导了一遍最优解。", favDrink: "蓝莓护眼果茶", advisorTitle: "超长上下文首席学者", advisorPassive: "所有已装备芯片加成放大 +25%，全堡产速 +15%", rewardPoints: 16, grantChip: true, rewardSummary: "16 积分与 1 枚随机增益芯片" },
];

export const STATION_MILESTONES = [
  { id: "ms_500m", label: "全站周耗 500M", targetTokens: 500_000_000, minProsperity: 360, points: 45, tickets: 1, invites: 0, rewardSummary: "45 积分 + 1 扭蛋币" },
  { id: "ms_2b", label: "全站周耗 2B", targetTokens: 2_000_000_000, minProsperity: 560, points: 80, tickets: 1, invites: 1, rewardSummary: "80 积分 + 1 扭蛋币 + 1 邀请函" },
  { id: "ms_6b", label: "全站周耗 6B", targetTokens: 6_000_000_000, minProsperity: 950, points: 130, tickets: 2, invites: 1, rewardSummary: "130 积分 + 2 扭蛋币 + 1 邀请函" },
  { id: "ms_15b", label: "全站周耗 15B", targetTokens: 15_000_000_000, minProsperity: 1550, points: 200, tickets: 2, invites: 1, rewardSummary: "200 积分 + 2 扭蛋币 + 1 邀请函" },
  { id: "ms_35b", label: "全站周耗 35B", targetTokens: 35_000_000_000, minProsperity: 2400, points: 320, tickets: 3, invites: 2, rewardSummary: "320 积分 + 3 扭蛋币 + 2 邀请函" },
  { id: "ms_80b", label: "全站周耗 80B", targetTokens: 80_000_000_000, minProsperity: 3600, points: 500, tickets: 4, invites: 2, rewardSummary: "500 积分 + 4 扭蛋币 + 2 邀请函" },
];

/** Multi-month Meta-Progression: Star Relics (cross-era permanent upgrades) */
export const RELIC_CATALOG = [
  { id: "relic_drill", name: "开荒量子钻", desc: "飞升开局赠送启动资金并降低全堡造价", maxLevel: 20, baseCost: 2, costStep: 1, perLevelLabel: "开局 +120 积分，造价 -2%/级" },
  { id: "relic_crit", name: "超频暴击核心", desc: "收取离线产出与处理事件触发 2x 超级暴击", maxLevel: 20, baseCost: 3, costStep: 2, perLevelLabel: "暴击概率 +5%/级（最高 100%）" },
  { id: "relic_battery", name: "星际长效反应堆", desc: "离线蓄能上限突破 24h，最高扩至 72 小时", maxLevel: 20, baseCost: 2, costStep: 1, perLevelLabel: "离线蓄能上限 +2.4h/级" },
  { id: "relic_expedition", name: "远征跃迁引擎", desc: "缩短远征耗时并放大远征积分与掉落收益", maxLevel: 20, baseCost: 3, costStep: 2, perLevelLabel: "耗时 -2.5%/级，奖励 +10%/级" },
  { id: "relic_troupe", name: "天团引力灯塔", desc: "全面放大官方 AI 天团来访积分与增益倍率", maxLevel: 20, baseCost: 3, costStep: 2, perLevelLabel: "天团奖励与增益 +12%/级" },
  { id: "relic_singularity", name: "复利奇点圣炉", desc: "为全堡产速叠加跨纪元永久全局光环", maxLevel: 20, baseCost: 4, costStep: 3, perLevelLabel: "全堡永久产速 +18%/级" },
];

/** Multi-month Idle Expeditions (15m / 2h / 8h / 24h) */
export const EXPEDITION_CATALOG = [
  {
    id: "exp_15m",
    name: "管道快修巡检",
    durationSec: 15 * 60,
    durationLabel: "15 分钟",
    points: 40,
    seasonXp: 25,
    tickets: 0,
    invites: 0,
    starCores: 0,
    shardChance: 0.45,
    ticketChance: 0.35,
    grantChip: false,
    summary: "40 积分 + 25 赛季经验，概率掉扭蛋币/小马碎片",
    flavor: "顺手紧固了 B2 液冷铜阀，还从管道缝里摸出备用补给箱",
  },
  {
    id: "exp_2h",
    name: "深岩晶石勘探",
    durationSec: 2 * 3600,
    durationLabel: "2 小时",
    points: 130,
    seasonXp: 60,
    tickets: 1,
    invites: 0,
    starCores: 0,
    shardChance: 0.85,
    ticketChance: 1.0,
    grantChip: false,
    summary: "130 积分 + 1 扭蛋币 + 60 赛季经验 + 高概率碎片",
    flavor: "沿着金色矿脉凿出整箱高纯晶石，顺带给全队带回冰红茶",
  },
  {
    id: "exp_8h",
    name: "跨站光纤押运",
    durationSec: 8 * 3600,
    durationLabel: "8 小时",
    points: 340,
    seasonXp: 120,
    tickets: 2,
    invites: 1,
    starCores: 1,
    shardChance: 1.0,
    ticketChance: 1.0,
    grantChip: false,
    summary: "340 积分 + 2 扭蛋币 + 1 邀请函 + 1 星核 + 120 经验",
    flavor: "连夜打通 Sub2API 高速干线，满载加密晶块与星核平安返航",
  },
  {
    id: "exp_24h",
    name: "异界大模型淘金",
    durationSec: 24 * 3600,
    durationLabel: "24 小时",
    points: 860,
    seasonXp: 220,
    tickets: 4,
    invites: 1,
    starCores: 2,
    shardChance: 1.0,
    ticketChance: 1.0,
    grantChip: true,
    summary: "860 积分 + 4 扭蛋币 + 2 星核 + 必得增益芯片 + 220 经验",
    flavor: "在万亿参数星云深处满载而归，抱回稀有芯片与高能星核",
  },
];

/** 24 Lifetime Achievements (each grants permanent +2% global yield -> up to +48%!) */
export const ACHIEVEMENT_CATALOG = [
  { id: "ach_depth_b3", category: "掘进", name: "茶水间开张", desc: "向下开挖至 B3 茶水扭蛋层", metric: "unlockedUnderground", target: 3, points: 35, tickets: 1, starCores: 0 },
  { id: "ach_depth_b6", category: "掘进", name: "百亿炼丹师", desc: "向下开挖至 B6 模型炼丹房", metric: "unlockedUnderground", target: 6, points: 120, tickets: 2, starCores: 1 },
  { id: "ach_depth_b10", category: "掘进", name: "地心穿透者", desc: "打通全部 10 层地下算力地堡", metric: "unlockedUnderground", target: 10, points: 400, tickets: 5, starCores: 3 },
  { id: "ach_up_10", category: "建设", name: "装修起步", desc: "累计完成 10 次楼层建设升级", metric: "totalUpgrades", target: 10, points: 40, tickets: 1, starCores: 0 },
  { id: "ach_up_50", category: "建设", name: "基建狂马", desc: "累计完成 50 次楼层建设升级", metric: "totalUpgrades", target: 50, points: 160, tickets: 2, starCores: 1 },
  { id: "ach_up_200", category: "建设", name: "地下建筑大师", desc: "累计完成 200 次楼层建设升级", metric: "totalUpgrades", target: 200, points: 500, tickets: 5, starCores: 4 },
  { id: "ach_earn_500", category: "收益", name: "第一桶算力金", desc: "累计收获 500 放置与互动积分", metric: "lifetimePoints", target: 500, points: 30, tickets: 1, starCores: 0 },
  { id: "ach_earn_5k", category: "收益", name: "万分地堡主", desc: "累计收获 5,000 积分", metric: "lifetimePoints", target: 5_000, points: 100, tickets: 2, starCores: 1 },
  { id: "ach_earn_50k", category: "收益", name: "算力大亨", desc: "累计收获 50,000 积分", metric: "lifetimePoints", target: 50_000, points: 300, tickets: 4, starCores: 2 },
  { id: "ach_earn_500k", category: "收益", name: "算力帝国领袖", desc: "累计收获 500,000 积分", metric: "lifetimePoints", target: 500_000, points: 900, tickets: 8, starCores: 5 },
  { id: "ach_crew_5", category: "马团", name: "五马临门", desc: "招募或收集 5 位 3A 小马船员", metric: "crewCollected", target: 5, points: 60, tickets: 1, starCores: 0 },
  { id: "ach_crew_10", category: "马团", name: "十全马团长", desc: "集齐全部 10 位 3A 小马船员", metric: "crewCollected", target: 10, points: 240, tickets: 3, starCores: 2 },
  { id: "ach_exp_3", category: "远征", name: "初次探险", desc: "累计完成 3 次地心远征派遣", metric: "expeditionsDone", target: 3, points: 50, tickets: 1, starCores: 0 },
  { id: "ach_exp_20", category: "远征", name: "资深勘探队长", desc: "累计完成 20 次地心远征派遣", metric: "expeditionsDone", target: 20, points: 180, tickets: 3, starCores: 2 },
  { id: "ach_exp_80", category: "远征", name: "星海远征传奇", desc: "累计完成 80 次地心远征派遣", metric: "expeditionsDone", target: 80, points: 480, tickets: 6, starCores: 4 },
  { id: "ach_chip_6", category: "芯片", name: "芯片收藏家", desc: "解锁 6 枚不同楼层增益芯片", metric: "chipsCollected", target: 6, points: 70, tickets: 1, starCores: 0 },
  { id: "ach_chip_12", category: "芯片", name: "满槽超频师", desc: "集齐全部 12 枚楼层增益芯片", metric: "chipsCollected", target: 12, points: 260, tickets: 3, starCores: 2 },
  { id: "ach_vip_4", category: "天团", name: "天团熟客", desc: "邂逅 4 位官方 AI 天团成员", metric: "vipsMet", target: 4, points: 60, tickets: 1, starCores: 0 },
  { id: "ach_vip_8", category: "天团", name: "全员挚友", desc: "集齐全部 8 位官方 AI 天团邂逅", metric: "vipsMet", target: 8, points: 240, tickets: 3, starCores: 2 },
  { id: "ach_chk_7", category: "常青", name: "七日全勤", desc: "累计每日开堡签到 7 天", metric: "totalCheckins", target: 7, points: 80, tickets: 2, starCores: 1 },
  { id: "ach_chk_30", category: "常青", name: "月度劳模", desc: "累计每日开堡签到 30 天", metric: "totalCheckins", target: 30, points: 320, tickets: 5, starCores: 3 },
  { id: "ach_chk_90", category: "常青", name: "季度常青堡主", desc: "累计每日开堡签到 90 天", metric: "totalCheckins", target: 90, points: 900, tickets: 10, starCores: 8 },
  { id: "ach_era_2", category: "飞升", name: "初登新纪元", desc: "完成第 1 次地堡算力飞升", metric: "era", target: 2, points: 180, tickets: 3, starCores: 2 },
  { id: "ach_era_5", category: "飞升", name: "永恒算力纪元", desc: "推进至第 5 算力纪元", metric: "era", target: 5, points: 800, tickets: 8, starCores: 6 },
];

export const ERA_TITLES = [
  "纪元 I 红砖初创",
  "纪元 II 深蓝超算",
  "纪元 III 黑曜量子",
  "纪元 IV 戴森星港",
  "纪元 V 银河算力网",
  "纪元 VI 永恒奇点帝国",
];

const EVENT_REWARDS = {
  steam_vent: { points: 3, label: "液冷铜管泄压散热" },
  feed_coffee: { points: 2, label: "投喂冰红茶提神" },
  mine_crystal: { points: 5, label: "深层采集高能算力晶石" },
  pet_cat: { points: 2, label: "B3 撸沙发招财橘猫" },
  overload_429: { points: 8, label: "镇压 429 洪峰过载", ticketChance: 0.35 },
  crawler_mole: { points: 7, label: "驱逐算力爬虫地鼠", shardChance: 0.45 },
};

export const MAX_DAILY_NEIGHBOR_HELPS = 3;
export const MAX_DAILY_STRESS_TESTS = 3;
export const STRESS_TEST_COSTS = [0, 120, 260];
export const VIP_GIFT_COST = 80;
export const MAX_DAILY_VIP_GIFTS = 3;
export const MAX_DAILY_RANDOM_VIP_GREETS = 6;
export const MAX_DAILY_ALCHEMY = 3;
export const ALCHEMY_COSTS = [0, 90, 180];
export const MAX_DAILY_WONDER_CONTRIBS = 5;
export const WONDER_CONTRIBUTE_COST = 60;
const CHIP_UPGRADE_COSTS = [0, 120, 280, 620, 1300];

const AFFINITY_THRESHOLDS = [0, 35, 100, 190, 305, 445, 610, 800, 1015, 1255];

export function computeWonderTokenBoost(stationTokens = 0) {
  const m = Math.max(0, Number(stationTokens) || 0) / 1_000_000;
  return Math.min(14000, Math.floor(Math.sqrt(m) * 85));
}

export function affinityProgressForXp(xp = 0) {
  let lv = 1;
  for (let i = 1; i < AFFINITY_THRESHOLDS.length; i += 1) {
    if (xp >= AFFINITY_THRESHOLDS[i]) lv = i + 1;
  }
  const nextXp = lv < 10 ? AFFINITY_THRESHOLDS[lv] : AFFINITY_THRESHOLDS[9];
  return { level: lv, nextXp };
}

function isShanghaiNightOwl(nowMs = Date.now()) {
  const h = new Date(nowMs + 8 * 3600 * 1000).getUTCHours();
  return h >= 0 && h < 6;
}

const DEFAULT_UNLOCKED = ["orange_cat"];
const DEFAULT_EQUIPPED = { pet: "orange_cat", desk: "", gear: "", trophy: "" };

function shanghaiDayKey(now = new Date()) {
  const shifted = new Date(now.getTime() + 8 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function shanghaiMonthKey(now = new Date()) {
  return shanghaiDayKey(now).slice(0, 7);
}

function shanghaiPrevDayKey(now = new Date()) {
  return shanghaiDayKey(new Date(now.getTime() - 86400 * 1000));
}

function shanghaiWeekKey(now = new Date()) {
  const shifted = new Date(now.getTime() + 8 * 3600 * 1000);
  const d = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function seasonRewardForLevel(level) {
  const lv = Math.max(1, Math.min(SEASON_MAX_LEVEL, Math.trunc(level)));
  const isMajor = lv % 10 === 0;
  const isMid = lv % 5 === 0 && !isMajor;
  const points = isMajor ? 150 + lv * 4 : isMid ? 70 + lv * 2 : 25 + lv * 2;
  const tickets = isMajor ? 3 : isMid ? 2 : lv % 2 === 0 ? 1 : 0;
  const invites = isMajor ? 2 : isMid ? 1 : 0;
  const starCores = isMajor ? 2 : lv === 15 || lv === 25 ? 1 : 0;
  const parts = [`${points} 积分`];
  if (tickets) parts.push(`${tickets} 扭蛋币`);
  if (invites) parts.push(`${invites} 邀请函`);
  if (starCores) parts.push(`${starCores} 星核`);
  return { level: lv, points, tickets, invites, starCores, summary: parts.join(" + ") };
}

export function floorMaxLevelForEra(baseMax, era = 1) {
  return Math.min(35, baseMax + Math.max(0, era - 1) * 5);
}

export function floorUpgradeCostForLevel(def, curLevel) {
  if (curLevel < 1) return def.upgradeCosts[0];
  if (curLevel - 1 < def.upgradeCosts.length) return def.upgradeCosts[curLevel - 1];
  const last = def.upgradeCosts[def.upgradeCosts.length - 1];
  const extraSteps = curLevel - def.upgradeCosts.length;
  return Math.round(last * Math.pow(1.48, extraSteps));
}

export function floorMilestoneMultiplier(level) {
  if (level >= 25) return Number((4.6 * Math.pow(1.45, Math.floor((level - 20) / 5))).toFixed(2));
  if (level >= 20) return 4.6;
  if (level >= 15) return 3.2;
  if (level >= 10) return 2.2;
  if (level >= 5) return 1.5;
  return 1.0;
}

export function nextFloorMilestone(level, maxLevel) {
  const nextTarget = Math.ceil((level + 1) / 5) * 5;
  if (nextTarget > maxLevel) return null;
  return {
    targetLevel: nextTarget,
    levelsLeft: nextTarget - level,
    nextMult: floorMilestoneMultiplier(nextTarget),
  };
}

function defaultBunkerState(nowMs = Date.now()) {
  const floors = {};
  for (const f of BUNKER_FLOORS) {
    const startOpen = f.id === "surface" || f.id === "b1" || f.id === "b2";
    floors[f.id] = {
      unlocked: startOpen,
      level: startOpen ? 1 : 0,
      chips: f.id === "b2" ? ["copper_turbo"] : [],
    };
  }
  return {
    floors,
    crew: {
      wrench_qiang: { stars: 1, shards: 0, assignedFloor: "b2" },
      tea_ju: { stars: 1, shards: 0, assignedFloor: "b1" },
    },
    chips: {
      copper_turbo: { count: 1, level: 1 },
    },
    tech: {},
    vipsMet: {},
    gacha: { tickets: 2, totalRolls: 0, pitySr: 0, pitySsr: 0 },
    vipInvites: 2,
    activeVipBuffUntil: 0,
    activeVipBuffPct: 0,
    claimedMilestones: {},
    lastCollectAt: nowMs - 2 * 3600 * 1000,
    // Multi-month progression state
    era: 1,
    starCores: 0,
    totalStarCoresEarned: 0,
    relics: {},
    expeditions: [],
    streak: { current: 0, best: 0, totalCheckins: 0, lastDay: "", monthlyMedals: 0 },
    season: { monthKey: shanghaiMonthKey(new Date(nowMs)), xp: 0, claimedLevels: [], completedSeasons: 0 },
    stats: { lifetimePoints: 80, totalUpgrades: 0, expeditionsDone: 0, eventsTotal: 0, vipsTotal: 0 },
    claimedAchievements: [],
    // 6-pillar expanded gameplay state
    vipAffinity: {},
    advisorVipId: "",
    feverUntil: 0,
    alchemyCodex: {},
    alchemyBuffUntil: 0,
    alchemyBuffPct: 0,
    claimedWonderTiers: {},
    neighborLogs: [],
  };
}

function normalizeBunkerState(raw, nowMs = Date.now()) {
  const def = defaultBunkerState(nowMs);
  const b = raw && typeof raw === "object" ? raw : {};
  const era = Math.max(1, Math.trunc(Number(b.era || 1)));
  const floors = {};
  for (const f of BUNKER_FLOORS) {
    const prev = b.floors?.[f.id] ?? def.floors[f.id];
    const cap = floorMaxLevelForEra(f.maxLevel, era);
    floors[f.id] = {
      unlocked: Boolean(prev?.unlocked),
      level: prev?.unlocked ? Math.max(1, Math.min(cap, Number(prev.level) || 1)) : 0,
      chips: Array.isArray(prev?.chips) ? prev.chips.filter(Boolean).slice(0, 3) : [],
    };
  }
  const tech = {};
  for (const t of TECH_CATALOG) {
    tech[t.id] = Math.max(0, Math.min(t.maxLevel, Math.trunc(Number(b.tech?.[t.id] || 0))));
  }
  const relics = {};
  for (const r of RELIC_CATALOG) {
    relics[r.id] = Math.max(0, Math.min(r.maxLevel, Math.trunc(Number(b.relics?.[r.id] || 0))));
  }
  const curMonth = shanghaiMonthKey(new Date(nowMs));
  const rawSeason = b.season && typeof b.season === "object" ? b.season : def.season;
  const sameMonth = rawSeason.monthKey === curMonth;
  const completedSeasons =
    Math.max(0, Math.trunc(Number(rawSeason.completedSeasons || 0))) +
    (!sameMonth && Number(rawSeason.xp || 0) >= SEASON_MAX_LEVEL * SEASON_XP_PER_LEVEL ? 1 : 0);

  return {
    floors,
    crew: b.crew && typeof b.crew === "object" ? b.crew : def.crew,
    chips: b.chips && typeof b.chips === "object" ? b.chips : def.chips,
    tech,
    vipsMet: b.vipsMet && typeof b.vipsMet === "object" ? b.vipsMet : {},
    gacha: {
      tickets: Number.isFinite(Number(b.gacha?.tickets)) ? Math.max(0, Number(b.gacha.tickets)) : def.gacha.tickets,
      totalRolls: Math.max(0, Number(b.gacha?.totalRolls || 0)),
      pitySr: Math.max(0, Number(b.gacha?.pitySr || 0)),
      pitySsr: Math.max(0, Number(b.gacha?.pitySsr || 0)),
    },
    vipInvites: Number.isFinite(Number(b.vipInvites)) ? Math.max(0, Number(b.vipInvites)) : def.vipInvites,
    activeVipBuffUntil: Number(b.activeVipBuffUntil || 0),
    activeVipBuffPct: Number(b.activeVipBuffPct || 0),
    claimedMilestones: b.claimedMilestones && typeof b.claimedMilestones === "object" ? b.claimedMilestones : {},
    lastCollectAt: Number(b.lastCollectAt || def.lastCollectAt),
    era,
    starCores: Math.max(0, Math.trunc(Number(b.starCores || 0))),
    totalStarCoresEarned: Math.max(0, Math.trunc(Number(b.totalStarCoresEarned || 0))),
    relics,
    expeditions: Array.isArray(b.expeditions) ? b.expeditions.slice(0, 4) : [],
    streak: {
      current: Math.max(0, Math.trunc(Number(b.streak?.current || 0))),
      best: Math.max(0, Math.trunc(Number(b.streak?.best || 0))),
      totalCheckins: Math.max(0, Math.trunc(Number(b.streak?.totalCheckins || 0))),
      lastDay: String(b.streak?.lastDay || ""),
      monthlyMedals: Math.max(0, Math.trunc(Number(b.streak?.monthlyMedals || 0))),
    },
    season: {
      monthKey: curMonth,
      xp: sameMonth ? Math.max(0, Math.trunc(Number(rawSeason.xp || 0))) : 0,
      claimedLevels: sameMonth && Array.isArray(rawSeason.claimedLevels) ? rawSeason.claimedLevels.map(Number) : [],
      completedSeasons,
    },
    stats: {
      lifetimePoints: Math.max(0, Math.trunc(Number(b.stats?.lifetimePoints || 80))),
      totalUpgrades: Math.max(0, Math.trunc(Number(b.stats?.totalUpgrades || 0))),
      expeditionsDone: Math.max(0, Math.trunc(Number(b.stats?.expeditionsDone || 0))),
      eventsTotal: Math.max(0, Math.trunc(Number(b.stats?.eventsTotal || 0))),
      vipsTotal: Math.max(0, Math.trunc(Number(b.stats?.vipsTotal || 0))),
    },
    claimedAchievements: Array.isArray(b.claimedAchievements) ? b.claimedAchievements : [],
    vipAffinity: b.vipAffinity && typeof b.vipAffinity === "object" ? b.vipAffinity : {},
    advisorVipId: typeof b.advisorVipId === "string" ? b.advisorVipId : "",
    feverUntil: Math.max(0, Number(b.feverUntil || 0)),
    alchemyCodex: b.alchemyCodex && typeof b.alchemyCodex === "object" ? b.alchemyCodex : {},
    alchemyBuffUntil: Math.max(0, Number(b.alchemyBuffUntil || 0)),
    alchemyBuffPct: Math.max(0, Number(b.alchemyBuffPct || 0)),
    claimedWonderTiers: b.claimedWonderTiers && typeof b.claimedWonderTiers === "object" ? b.claimedWonderTiers : {},
    neighborLogs: Array.isArray(b.neighborLogs) ? b.neighborLogs.slice(0, 8) : [],
  };
}

function emptyState() {
  return { users: {}, stationKudos: {}, weeklyWonder: {} };
}

function chipScaleForLevel(level) {
  return 1 + (Math.max(1, Math.min(5, level)) - 1) * 0.3;
}

function slotsForLevel(level) {
  if (level >= 7) return 3;
  if (level >= 3) return 2;
  return 1;
}

function techNextCost(def, curLevel) {
  if (curLevel >= def.maxLevel) return null;
  return Math.round(def.baseCost * Math.pow(def.costMult, curLevel));
}

function relicNextCost(def, curLevel) {
  if (curLevel >= def.maxLevel) return null;
  return def.baseCost + curLevel * def.costStep;
}

export function computeBunkerMetrics(
  rawBunker,
  nowMs = Date.now(),
  weekKey = shanghaiWeekKey(new Date(nowMs)),
  extraCtx = {},
) {
  const bunker = normalizeBunkerState(rawBunker, nowMs);
  const era = bunker.era;
  const advisorId = AI_SQUAD_CATALOG.some((v) => v.id === bunker.advisorVipId) ? bunker.advisorVipId : "";
  const chipEffectMult = advisorId === "kmei" ? 1.25 : 1.0;

  const techList = TECH_CATALOG.map((def) => {
    const level = bunker.tech[def.id] || 0;
    let currentEffect = "未研发";
    if (level > 0) {
      if (def.id === "drilling") currentEffect = `建造成本 -${level * 3}%`;
      else if (def.id === "battery") currentEffect = `离线蓄能 +${(level * 1.5).toFixed(1)}h`;
      else if (def.id === "compound") currentEffect = `全堡产出 +${level * 8}%`;
      else if (def.id === "elevator") currentEffect = `岗位共鸣 +${level * 5}%`;
      else if (def.id === "vip_magnet") currentEffect = `天团奖励 +${level * 10}%`;
      else if (def.id === "gacha_luck") currentEffect = `高阶掉率 +${(level * 1.2).toFixed(1)}%`;
    }
    return { ...def, level, nextCost: techNextCost(def, level), currentEffect };
  });

  const relicList = RELIC_CATALOG.map((def) => {
    const level = bunker.relics[def.id] || 0;
    let currentEffect = "未激活";
    if (level > 0) {
      if (def.id === "relic_drill") currentEffect = `飞升初始 +${level * 120} 积分，造价 -${level * 2}%`;
      else if (def.id === "relic_crit") currentEffect = `2x 暴击概率 ${Math.min(100, level * 5)}%`;
      else if (def.id === "relic_battery") currentEffect = `离线蓄能 +${(level * 2.4).toFixed(1)}h`;
      else if (def.id === "relic_expedition") currentEffect = `耗时 -${(level * 2.5).toFixed(1)}%，奖励 +${level * 10}%`;
      else if (def.id === "relic_troupe") currentEffect = `天团收益 +${level * 12}%`;
      else if (def.id === "relic_singularity") currentEffect = `全堡永久产速 +${level * 18}%`;
    }
    return { ...def, level, nextCost: relicNextCost(def, level), currentEffect };
  });

  const relicDrillLv = bunker.relics.relic_drill || 0;
  const relicCritLv = bunker.relics.relic_crit || 0;
  const relicBatteryLv = bunker.relics.relic_battery || 0;
  const relicExpLv = bunker.relics.relic_expedition || 0;
  const relicTroupeLv = bunker.relics.relic_troupe || 0;
  const relicSingularityLv = bunker.relics.relic_singularity || 0;

  const drillingDiscount = Math.min(
    0.65,
    (bunker.tech.drilling || 0) * 0.03 + relicDrillLv * 0.02 + (advisorId === "cmei" ? 0.08 : 0),
  );
  const techOfflineHours = (bunker.tech.battery || 0) * 1.5 + relicBatteryLv * 2.4 + (advisorId === "dafeiyu" ? 8 : 0);
  const techCompoundPct = (bunker.tech.compound || 0) * 8;
  const techResonancePct = (bunker.tech.elevator || 0) * 5;
  const techVipPct = (bunker.tech.vip_magnet || 0) * 10 + relicTroupeLv * 12;
  const techGachaLuck = (bunker.tech.gacha_luck || 0) * 0.012;
  let critChancePct = Math.min(100, relicCritLv * 5);

  const equippedMap = new Map();
  const equippedSetIds = new Map([["cryo", new Set()], ["slacker", new Set()], ["singularity", new Set()]]);
  let globalChipPct = 0;
  let offlineHoursBonus = 0;
  let eventPointsBonus = advisorId === "luna-lab" ? 3 : 0;
  let overclockChipBonus = advisorId === "gmei" ? 0.25 : 0;
  let vipBonusPct = techVipPct;
  let globalCrewResonanceBonus = techResonancePct;

  for (const f of BUNKER_FLOORS) {
    if (f.id === "surface") continue;
    const fState = bunker.floors[f.id];
    if (!fState?.unlocked) continue;
    const maxSlots = slotsForLevel(fState.level);
    const activeChips = (fState.chips || []).slice(0, maxSlots);
    activeChips.forEach((cid, slotIndex) => {
      const cdef = CHIP_CATALOG.find((c) => c.id === cid);
      const ownedRec = bunker.chips[cid];
      if (!cdef || !ownedRec || ownedRec.count <= 0) return;
      const lvl = Math.max(1, Math.min(5, Number(ownedRec.level) || 1));
      const scale = chipScaleForLevel(lvl) * chipEffectMult;
      globalChipPct += Math.round(cdef.globalPct * scale);
      offlineHoursBonus += cdef.offlineHoursBonus;
      eventPointsBonus += cdef.eventPointsBonus;
      overclockChipBonus += Number((cdef.overclockBonus * scale).toFixed(2));
      vipBonusPct += Math.round(cdef.vipBonusPct * scale);
      globalCrewResonanceBonus += Math.round((cdef.crewResonancePct || 0) * scale);
      equippedSetIds.get(cdef.setId)?.add(cid);
      const arr = equippedMap.get(cid) || [];
      arr.push({ floorId: f.id, slotIndex });
      equippedMap.set(cid, arr);
    });
  }

  // Chip Set Resonances (2pc & 4pc)
  const chipSets = CHIP_SET_DEFS.map((s) => {
    const count = equippedSetIds.get(s.id)?.size || 0;
    const t2 = count >= 2;
    const t4 = count >= 4;
    if (s.id === "cryo") {
      if (t2) { critChancePct = Math.min(100, critChancePct + 15); globalChipPct += 12; }
      if (t4) { critChancePct = Math.min(100, critChancePct + 15); globalChipPct += 16; }
    } else if (s.id === "slacker") {
      if (t2) { offlineHoursBonus += 6; globalChipPct += 12; }
      if (t4) { offlineHoursBonus += 8; eventPointsBonus += 4; }
    } else if (s.id === "singularity") {
      if (t2) { globalCrewResonanceBonus += 20; globalChipPct += 15; }
      if (t4) { globalCrewResonanceBonus += 20; globalChipPct += 25; }
    }
    return {
      id: s.id,
      name: s.name,
      equippedCount: count,
      tier2Active: t2,
      tier4Active: t4,
      bonusSummary: t4 ? s.tier4Desc : s.tier2Desc,
    };
  });

  const busyCrewIds = new Set(bunker.expeditions.map((e) => e.crewId));
  const crewList = CREW_CATALOG.map((def) => {
    const owned = Boolean(bunker.crew[def.id]);
    const rec = bunker.crew[def.id] ?? { stars: 0, shards: 0, assignedFloor: "" };
    const stars = owned ? Math.max(1, Math.min(5, Number(rec.stars) || 1)) : 0;
    const assignedFloor = owned && rec.assignedFloor && bunker.floors[rec.assignedFloor]?.unlocked ? rec.assignedFloor : "";
    const resonating = Boolean(assignedFloor && (assignedFloor === def.specialtyFloor || def.id === "star_admiral"));
    const starMult = owned ? 1 + (stars - 1) * 0.25 : 0;
    const resMult = resonating ? 1 + globalCrewResonanceBonus / 100 : 0.55;
    const powerPct = owned ? Math.round(def.specialtyBonus * starMult * resMult) : def.specialtyBonus;
    const nextStarShards = owned && stars < 5 ? STAR_SHARDS[stars] : null;
    return {
      ...def,
      owned,
      stars,
      shards: Math.max(0, Number(rec.shards || 0)),
      nextStarShards,
      assignedFloor,
      resonating,
      powerPct,
      onExpedition: busyCrewIds.has(def.id),
    };
  });

  const chipList = CHIP_CATALOG.map((def) => {
    const rec = bunker.chips[def.id];
    const owned = Boolean(rec && rec.count > 0);
    const level = owned ? Math.max(1, Math.min(5, Number(rec.level) || 1)) : 1;
    const upgradeCost = owned && level < 5 ? CHIP_UPGRADE_COSTS[level] : null;
    return {
      ...def,
      owned,
      count: owned ? Number(rec.count) : 0,
      level,
      maxLevel: 5,
      upgradeCost,
      equippedOn: equippedMap.get(def.id) || [],
    };
  });

  const vips = AI_SQUAD_CATALOG.map((def) => {
    const metCount = Math.max(0, Number(bunker.vipsMet[def.id] || 0));
    const affinityXp = Math.max(0, Number(bunker.vipAffinity[def.id] || 0)) + metCount * 10;
    const prog = affinityProgressForXp(affinityXp);
    return {
      ...def,
      metCount,
      met: metCount > 0 || affinityXp > 0,
      affinityXp,
      affinityLevel: prog.level,
      nextAffinityXp: prog.nextXp,
      canSignAdvisor: prog.level >= 3,
      isAdvisor: advisorId === def.id,
    };
  });

  // Crew Duo Synergies (active when both crew are stationed on the same floor)
  const floorSynergyPct = {};
  const synergies = CREW_SYNERGY_DEFS.map((syn) => {
    const c1 = crewList.find((c) => c.id === syn.crewIds[0]);
    const c2 = crewList.find((c) => c.id === syn.crewIds[1]);
    const sameFloor = Boolean(c1?.owned && c2?.owned && c1.assignedFloor && c1.assignedFloor === c2.assignedFloor);
    const activeFloor = sameFloor ? c1.assignedFloor : "";
    if (sameFloor) {
      floorSynergyPct[activeFloor] = (floorSynergyPct[activeFloor] || 0) + syn.bonusPct;
      if (syn.id === "syn_tea_code") eventPointsBonus += 2;
    }
    return {
      id: syn.id,
      name: syn.name,
      crewIds: syn.crewIds,
      crewNames: [c1?.name || syn.crewIds[0], c2?.name || syn.crewIds[1]],
      bonusPct: syn.bonusPct,
      desc: syn.desc,
      banter: syn.banter,
      activeFloor,
      active: sameFloor,
    };
  });

  const crewCollected = crewList.filter((c) => c.owned).length;
  const chipsCollected = chipList.filter((c) => c.owned).length;
  const vipsMet = vips.filter((v) => v.met).length;
  const codexSetBonuses =
    (crewCollected === CREW_CATALOG.length ? 20 : 0) +
    (chipsCollected === CHIP_CATALOG.length ? 20 : 0) +
    (vipsMet === AI_SQUAD_CATALOG.length ? 25 : 0);

  // Alchemy recipes & Wonder server-wide yield
  const alchemyRecipes = ALCHEMY_RECIPES.map((r) => {
    const cnt = Math.max(0, Number(bunker.alchemyCodex[r.id] || 0));
    return { ...r, count: cnt, discovered: cnt > 0 };
  });
  const alchemyDiscovered = alchemyRecipes.filter((r) => r.discovered).length;
  const alchemyCodexPct = alchemyDiscovered * 2;
  const activeAlchemyBuffPct = bunker.alchemyBuffUntil > nowMs ? bunker.alchemyBuffPct : 0;

  const wonderProgress = Math.max(0, Number(extraCtx.wonderProgress || 0));
  const myWonderContributed = Math.max(0, Number(extraCtx.myWonderContributed || 0));
  const claimedWonder = Array.isArray(bunker.claimedWonderTiers[weekKey]) ? bunker.claimedWonderTiers[weekKey] : [];
  let wonderYieldPct = 0;
  const wonderTiers = WONDER_TIERS.map((wt) => {
    const reached = wonderProgress >= wt.target;
    const contribMet = myWonderContributed >= wt.minContrib;
    if (reached) wonderYieldPct = Math.max(wonderYieldPct, wt.yieldPct);
    const claimed = claimedWonder.includes(wt.tier);
    return {
      tier: wt.tier,
      target: wt.target,
      minContrib: wt.minContrib,
      rewardSummary: wt.rewardSummary,
      reached,
      contribMet,
      claimed,
      claimable: reached && contribMet && !claimed,
    };
  });

  const affinityBonusPct = vips.reduce((s, v) => s + Math.max(0, v.affinityLevel - 1) * 2, 0);
  const advisorYieldPct =
    advisorId === "gmei"
      ? 18
      : advisorId === "hajimi" || advisorId === "cmei" || advisorId === "doubao" || advisorId === "kmei"
        ? 15
        : advisorId === "luna-lab"
          ? 12
          : 0;
  const nightOwlActive = isShanghaiNightOwl(nowMs);
  const nightOwlPct = nightOwlActive ? 15 : 0;

  // Permanent meta-progression bonuses across months!
  const achievementBonusPct = bunker.claimedAchievements.length * 2;
  const medalBonusPct = bunker.streak.monthlyMedals * 5 + bunker.season.completedSeasons * 8;
  const starCoreBonusPct = bunker.starCores * 10 + relicSingularityLv * 18;
  const permanentBonusPct =
    (crewCollected + chipsCollected + vipsMet) * 3 +
    codexSetBonuses +
    achievementBonusPct +
    medalBonusPct +
    starCoreBonusPct +
    alchemyCodexPct +
    affinityBonusPct;
  const activeVipBuffPct = bunker.activeVipBuffUntil > nowMs ? bunker.activeVipBuffPct : 0;
  const feverActive = bunker.feverUntil > nowMs;
  const feverMult = feverActive ? 2.0 : 1.0;

  let unlockedCount = 0;
  let unlockedUnderground = 0;
  let totalLevel = 0;
  let baseHourlyYield = 0;
  let hourlyYield = 0;
  let deepestCode = "B1";

  const floors = BUNKER_FLOORS.map((def) => {
    const cur = bunker.floors[def.id];
    const unlocked = Boolean(cur?.unlocked);
    const maxLevel = floorMaxLevelForEra(def.maxLevel, era);
    const level = unlocked ? Math.max(1, Math.min(maxLevel, Number(cur.level) || 1)) : 0;
    const crewSlots = def.id === "surface" ? 0 : unlocked ? slotsForLevel(level) : 0;
    const chipSlots = def.id === "surface" ? 0 : unlocked ? slotsForLevel(level) : 0;
    const assignedCrew = crewList.filter((c) => c.assignedFloor === def.id);
    const equippedChips = unlocked && def.id !== "surface" ? (cur.chips || []).slice(0, chipSlots) : [];
    const milestoneMult = unlocked ? floorMilestoneMultiplier(level) : 1;
    const nextMilestone = unlocked ? nextFloorMilestone(level, maxLevel) : null;

    let floorBase = 0;
    let effectiveYield = 0;
    if (unlocked) {
      unlockedCount += 1;
      if (def.id !== "surface") {
        unlockedUnderground += 1;
        deepestCode = def.code;
      }
      totalLevel += level;
      floorBase = Math.round(level * def.yieldPerLevel * milestoneMult);
      baseHourlyYield += floorBase;

      const crewPct = assignedCrew.reduce((s, c) => s + c.powerPct, 0) + (floorSynergyPct[def.id] || 0);
      const localChipPct = equippedChips.reduce((s, cid) => {
        const cdef = CHIP_CATALOG.find((c) => c.id === cid);
        const rec = bunker.chips[cid];
        if (!cdef || !rec) return s;
        return s + Math.round(cdef.floorPct * chipScaleForLevel(rec.level || 1) * chipEffectMult);
      }, 0);
      const totalMult =
        1 +
        (crewPct +
          localChipPct +
          globalChipPct +
          techCompoundPct +
          permanentBonusPct +
          activeVipBuffPct +
          activeAlchemyBuffPct +
          advisorYieldPct +
          wonderYieldPct +
          nightOwlPct) /
          100;
      effectiveYield = Math.max(floorBase, Math.round(floorBase * totalMult * feverMult));
      hourlyYield += effectiveYield;
    }

    const rawNextCost = unlocked && level < maxLevel ? floorUpgradeCostForLevel(def, level) : null;
    const nextUpgradeCost = rawNextCost !== null ? Math.max(10, Math.round(rawNextCost * (1 - drillingDiscount))) : null;
    const discountedUnlockCost = def.unlockCost > 0 ? Math.max(10, Math.round(def.unlockCost * (1 - drillingDiscount))) : 0;

    return {
      ...def,
      maxLevel,
      unlocked,
      level,
      milestoneMult,
      nextMilestone,
      discountedUnlockCost,
      tierName: unlocked ? def.tierNames[Math.min(def.tierNames.length - 1, level - 1)] : "未开挖岩层",
      nextUpgradeCost,
      crewSlots,
      chipSlots,
      assignedCrewIds: assignedCrew.map((c) => c.id),
      equippedChipIds: equippedChips,
      effectiveYield,
    };
  });

  const starSum = crewList.reduce((s, c) => s + c.stars, 0);
  const techSum = techList.reduce((s, t) => s + t.level, 0);
  const prosperity = unlockedCount * 40 + totalLevel * 35 + starSum * 25 + chipsCollected * 20 + vipsMet * 30 + techSum * 20;
  const offlineCapHours = Math.min(72, Number((8 + offlineHoursBonus + techOfflineHours).toFixed(1)));
  const elapsedHours = Math.max(0, Math.min(offlineCapHours, (nowMs - (Number(bunker.lastCollectAt) || nowMs)) / 3600000));
  const pendingCollect = Math.max(0, Math.floor(elapsedHours * hourlyYield));

  // Prestige / Ascension calculation (genuine multi-week milestone)
  const reqProsperity = 1800 + (era - 1) * 900;
  const reqUnderground = Math.min(10, 8 + Math.floor((era - 1) / 2));
  const canAscend = prosperity >= reqProsperity || unlockedUnderground >= reqUnderground;
  const ascendRewardCores = canAscend
    ? Math.max(3, Math.floor(prosperity / 180) + unlockedUnderground + era)
    : 0;
  const eraTitle = ERA_TITLES[Math.min(ERA_TITLES.length - 1, era - 1)];

  // Season pass state (Lv.1 -> Lv.30)
  const seasonLevel = Math.min(SEASON_MAX_LEVEL, Math.floor(bunker.season.xp / SEASON_XP_PER_LEVEL));
  const seasonCurrentLevelXp = seasonLevel >= SEASON_MAX_LEVEL ? SEASON_XP_PER_LEVEL : bunker.season.xp % SEASON_XP_PER_LEVEL;
  const seasonRewards = Array.from({ length: SEASON_MAX_LEVEL }, (_, i) => {
    const lv = i + 1;
    const reward = seasonRewardForLevel(lv);
    const unlockedLv = seasonLevel >= lv;
    const claimed = bunker.season.claimedLevels.includes(lv);
    return { ...reward, unlocked: unlockedLv, claimed, claimable: unlockedLv && !claimed };
  });
  const claimableSeasonCount = seasonRewards.filter((r) => r.claimable).length;

  // Achievements progress
  const metricValues = {
    unlockedUnderground,
    totalUpgrades: bunker.stats.totalUpgrades,
    lifetimePoints: bunker.stats.lifetimePoints,
    crewCollected,
    expeditionsDone: bunker.stats.expeditionsDone,
    chipsCollected,
    vipsMet,
    totalCheckins: bunker.streak.totalCheckins,
    era,
  };
  const achievements = ACHIEVEMENT_CATALOG.map((def) => {
    const progress = Math.max(0, Number(metricValues[def.metric] || 0));
    const claimed = bunker.claimedAchievements.includes(def.id);
    const completed = progress >= def.target;
    return { ...def, progress: Math.min(def.target, progress), rawProgress: progress, completed, claimed, claimable: completed && !claimed };
  });
  const claimableAchievementCount = achievements.filter((a) => a.claimable).length;

  // Expeditions view
  const maxExpeditionSlots = relicExpLv >= 4 ? 3 : 2;
  const expDurationMult = Math.max(0.4, (1 - relicExpLv * 0.025) * (advisorId === "xiaoman" ? 0.8 : 1));
  const expRewardMult = 1 + relicExpLv * 0.1 + (advisorId === "xiaoman" ? 0.2 : 0);
  const stressTestsToday = Math.max(0, Number(extraCtx.stressTestsToday || 0));
  const alchemyToday = Math.max(0, Number(extraCtx.alchemyToday || 0));
  const vipGiftsToday = Math.max(0, Number(extraCtx.vipGiftsToday || 0));
  const wonderContribsToday = Math.max(0, Number(extraCtx.wonderContribsToday || 0));
  const helpedTargetsToday = Array.isArray(extraCtx.helpedTargetsToday) ? extraCtx.helpedTargetsToday : [];
  const activeExpeditions = bunker.expeditions.map((e) => {
    const def = EXPEDITION_CATALOG.find((x) => x.id === e.missionId) || EXPEDITION_CATALOG[0];
    const crew = CREW_CATALOG.find((c) => c.id === e.crewId);
    const remainingSec = Math.max(0, Math.ceil((e.endsAt - nowMs) / 1000));
    return {
      id: e.id,
      missionId: e.missionId,
      missionName: def.name,
      crewId: e.crewId,
      crewName: crew?.name || e.crewId,
      startedAt: e.startedAt,
      endsAt: e.endsAt,
      remainingSec,
      ready: remainingSec <= 0,
    };
  });
  const readyExpeditionCount = activeExpeditions.filter((e) => e.ready).length;

  return {
    floors,
    unlockedCount,
    totalFloors: BUNKER_FLOORS.length,
    totalLevel,
    deepestCode,
    prosperity,
    baseHourlyYield,
    hourlyYield,
    offlineCapHours,
    pendingCollect,
    vipInvites: bunker.vipInvites,
    activeVipBuffUntil: bunker.activeVipBuffUntil > nowMs ? bunker.activeVipBuffUntil : 0,
    activeVipBuffPct,
    overclockChipBonus: Number(overclockChipBonus.toFixed(2)),
    crew: crewList,
    chips: chipList,
    tech: techList,
    vips,
    gacha: {
      tickets: bunker.gacha.tickets,
      singleCost: GACHA_SINGLE_COST,
      tenCost: GACHA_TEN_COST,
      totalRolls: bunker.gacha.totalRolls,
      pitySr: bunker.gacha.pitySr,
      pitySsr: bunker.gacha.pitySsr,
    },
    codex: {
      crewCollected,
      crewTotal: CREW_CATALOG.length,
      chipsCollected,
      chipsTotal: CHIP_CATALOG.length,
      vipsMet,
      vipsTotal: AI_SQUAD_CATALOG.length,
      permanentBonusPct,
      achievementBonusPct,
      medalBonusPct,
      starCoreBonusPct,
    },
    claimedMilestones: Array.isArray(bunker.claimedMilestones[weekKey]) ? bunker.claimedMilestones[weekKey] : [],
    // Multi-month systems
    prestige: {
      era,
      eraTitle,
      starCores: bunker.starCores,
      totalStarCoresEarned: bunker.totalStarCoresEarned,
      starCoreBonusPct,
      canAscend,
      reqProsperity,
      reqUnderground,
      ascendRewardCores,
      critChancePct,
      relics: relicList,
    },
    streak: {
      ...bunker.streak,
      nextMilestoneDay: Math.ceil((bunker.streak.totalCheckins + 1) / 30) * 30,
    },
    season: {
      monthKey: bunker.season.monthKey,
      xp: bunker.season.xp,
      level: seasonLevel,
      maxLevel: SEASON_MAX_LEVEL,
      xpPerLevel: SEASON_XP_PER_LEVEL,
      currentLevelXp: seasonCurrentLevelXp,
      completedSeasons: bunker.season.completedSeasons,
      claimableCount: claimableSeasonCount,
      rewards: seasonRewards,
    },
    expeditions: {
      maxSlots: maxExpeditionSlots,
      active: activeExpeditions,
      readyCount: readyExpeditionCount,
      catalog: EXPEDITION_CATALOG.map((m) => ({
        ...m,
        effectiveDurationSec: Math.max(60, Math.round(m.durationSec * expDurationMult)),
        effectivePoints: Math.round(m.points * expRewardMult),
      })),
    },
    achievements: {
      list: achievements,
      claimedCount: bunker.claimedAchievements.length,
      totalCount: ACHIEVEMENT_CATALOG.length,
      claimableCount: claimableAchievementCount,
    },
    advisorVipId: advisorId,
    vipGiftCost: VIP_GIFT_COST,
    vipGiftsToday,
    maxDailyVipGifts: MAX_DAILY_VIP_GIFTS,
    fever: {
      active: feverActive,
      until: feverActive ? bunker.feverUntil : 0,
      remainingSec: feverActive ? Math.max(0, Math.ceil((bunker.feverUntil - nowMs) / 1000)) : 0,
      multiplier: feverMult,
      stressTestsToday,
      maxDailyStressTests: MAX_DAILY_STRESS_TESTS,
      freeAvailable: stressTestsToday === 0,
      nextCost: stressTestsToday < MAX_DAILY_STRESS_TESTS ? STRESS_TEST_COSTS[stressTestsToday] : null,
    },
    chipSets,
    synergies,
    alchemy: {
      brewsToday: alchemyToday,
      maxDailyBrews: MAX_DAILY_ALCHEMY,
      freeAvailable: alchemyToday === 0,
      nextCost: alchemyToday < MAX_DAILY_ALCHEMY ? ALCHEMY_COSTS[alchemyToday] : ALCHEMY_COSTS[ALCHEMY_COSTS.length - 1],
      activeBuffUntil: bunker.alchemyBuffUntil > nowMs ? bunker.alchemyBuffUntil : 0,
      activeBuffPct: activeAlchemyBuffPct,
      discoveredCount: alchemyDiscovered,
      totalRecipes: ALCHEMY_RECIPES.length,
      codexBonusPct: alchemyCodexPct,
      recipes: alchemyRecipes,
    },
    wonder: {
      weekKey,
      progress: wonderProgress,
      myContributed: myWonderContributed,
      contributesToday: wonderContribsToday,
      maxDailyContributes: MAX_DAILY_WONDER_CONTRIBS,
      contributeCost: WONDER_CONTRIBUTE_COST,
      globalYieldPct: wonderYieldPct,
      tiers: wonderTiers,
    },
    social: {
      helpsToday: helpedTargetsToday.length,
      maxDailyHelps: MAX_DAILY_NEIGHBOR_HELPS,
      helpedTargetsToday,
      recentLogs: bunker.neighborLogs,
    },
    nightOwlActive,
    _bonuses: {
      eventPointsBonus,
      overclockChipBonus,
      vipBonusPct,
      techGachaLuck,
      drillingDiscount,
      critChancePct,
      expDurationMult,
      expRewardMult,
      relicDrillLv,
      advisorId,
      feverMult,
      ssrPityCap: advisorId === "hajimi" ? 24 : 30,
      socialMult: advisorId === "doubao" ? 1.5 : 1.0,
      seasonXpMult: advisorId === "kmei" ? 1.2 : 1.0,
      collectFlatBonus: advisorId === "dafeiyu" ? 15 : 0,
    },
  };
}

function httpError(message, code, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export function createEngagementStore({ filePath = "" } = {}) {
  let state = emptyState();

  if (filePath) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (parsed && typeof parsed === "object" && parsed.users) {
          state = {
            users: parsed.users || {},
            stationKudos: parsed.stationKudos || {},
            weeklyWonder: parsed.weeklyWonder || {},
          };
        }
      }
    } catch {
      state = emptyState();
    }
  }

  function persist() {
    if (!filePath) return;
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
      fs.renameSync(tmp, filePath);
    } catch {
      // Best-effort persistence
    }
  }

  function ensureUser(userKey, displayName = "", nowMs = Date.now()) {
    const key = String(userKey);
    if (!state.users[key]) {
      state.users[key] = {
        name: displayName || `玩家 ${key}`,
        gamePoints: 80,
        allTimeBest: 0,
        weekKey: "",
        weekBest: 0,
        daily: {},
        unlockedDecor: [...DEFAULT_UNLOCKED],
        equippedDecor: { ...DEFAULT_EQUIPPED },
        bunker: defaultBunkerState(nowMs),
      };
    } else {
      if (displayName && displayName !== state.users[key].name) state.users[key].name = displayName;
      state.users[key].bunker = normalizeBunkerState(state.users[key].bunker, nowMs);
    }
    return state.users[key];
  }

  function ensureDaily(user, day) {
    if (!user.daily[day]) {
      user.daily[day] = {
        checkin: false,
        practice_clear: false,
        boss_poke: false,
        kudos_give: false,
        kudosTarget: null,
        eventsHandled: 0,
        upgradesToday: 0,
        stressTestCount: 0,
        alchemyCount: 0,
        vipGiftCount: 0,
        randomVipGreets: 0,
        wonderContribCount: 0,
        neighborHelps: [],
      };
    }
    if (!Array.isArray(user.daily[day].neighborHelps)) user.daily[day].neighborHelps = [];
    if (typeof user.daily[day].stressTestCount !== "number") user.daily[day].stressTestCount = 0;
    if (typeof user.daily[day].alchemyCount !== "number") user.daily[day].alchemyCount = 0;
    if (typeof user.daily[day].vipGiftCount !== "number") user.daily[day].vipGiftCount = 0;
    if (typeof user.daily[day].randomVipGreets !== "number") user.daily[day].randomVipGreets = 0;
    if (typeof user.daily[day].wonderContribCount !== "number") user.daily[day].wonderContribCount = 0;
    return user.daily[day];
  }

  function ensureWeeklyWonder(weekKey) {
    if (!state.weeklyWonder || state.weeklyWonder.weekKey !== weekKey) {
      state.weeklyWonder = { weekKey, totalContributed: 0, contributors: {} };
    }
    if (!state.weeklyWonder.contributors) state.weeklyWonder.contributors = {};
    return state.weeklyWonder;
  }

  function buildExtraCtx(userKey, daily, weekKey, stationTokens = 0) {
    const ww = ensureWeeklyWonder(weekKey);
    const tokenBoost = computeWonderTokenBoost(stationTokens);
    return {
      stressTestsToday: Number(daily?.stressTestCount || 0),
      alchemyToday: Number(daily?.alchemyCount || 0),
      vipGiftsToday: Number(daily?.vipGiftCount || 0),
      wonderContribsToday: Number(daily?.wonderContribCount || 0),
      helpedTargetsToday: Array.isArray(daily?.neighborHelps) ? daily.neighborHelps : [],
      wonderProgress: Number(ww.totalContributed || 0) + tokenBoost,
      myWonderContributed: Number(ww.contributors[String(userKey)] || 0),
    };
  }

  function addPoints(user, amount) {
    const delta = Math.max(0, Math.round(amount));
    if (delta <= 0) return;
    user.gamePoints += delta;
    user.bunker.stats.lifetimePoints = Number(user.bunker.stats.lifetimePoints || 0) + delta;
  }

  function addSeasonXp(user, xp) {
    const mult = user.bunker.advisorVipId === "kmei" ? 1.2 : 1.0;
    const delta = Math.max(0, Math.round(xp * mult));
    if (delta <= 0) return;
    user.bunker.season.xp = Math.min(SEASON_MAX_LEVEL * SEASON_XP_PER_LEVEL, Number(user.bunker.season.xp || 0) + delta);
  }

  function getBunkerLeaderboard(currentKey, nowMs = Date.now()) {
    return Object.entries(state.users)
      .map(([uid, u]) => {
        const m = computeBunkerMetrics(u.bunker, nowMs);
        return {
          userId: Number(uid) || uid,
          name: u.name,
          deepestCode: m.deepestCode,
          totalLevel: m.totalLevel,
          prosperity: m.prosperity,
          era: m.prestige.era,
          self: String(uid) === String(currentKey),
        };
      })
      .sort((a, b) => b.era - a.era || b.prosperity - a.prosperity || b.totalLevel - a.totalLevel)
      .slice(0, 10)
      .map((row, idx) => ({ rank: idx + 1, ...row }));
  }

  function getView(userKey, displayName = "", now = new Date(), stationTokens = 0) {
    const day = shanghaiDayKey(now);
    const weekKey = shanghaiWeekKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const extraCtx = buildExtraCtx(userKey, daily, weekKey, stationTokens);
    const { _bonuses, ...bunkerMetrics } = computeBunkerMetrics(user.bunker, now.getTime(), weekKey, extraCtx);

    const practiceLeaderboard = Object.entries(state.users)
      .filter(([, u]) => u.weekKey === weekKey && u.weekBest > 0)
      .sort((a, b) => b[1].weekBest - a[1].weekBest)
      .slice(0, 8)
      .map(([uid, u], idx) => ({
        rank: idx + 1,
        userId: Number(uid) || uid,
        name: u.name,
        score: u.weekBest,
        self: String(uid) === String(userKey),
      }));

    const quests = [
      { key: "checkin", label: "每日开堡签到", description: "连签逐日递增奖励 + 1 扭蛋币 + 120 赛季经验", rewardPoints: 15, done: Boolean(daily.checkin) },
      { key: "bunker_upgrade", label: "建设升级一层", description: "升级任意楼层或向下开挖（+10 积分 + 45 经验）", rewardPoints: 10, done: Number(daily.upgradesToday || 0) > 0 },
      { key: "boss_poke", label: "汇报牛老板", description: `点击 B1 牛老板互动满 ${BOSS_POKE_THRESHOLD} 次（+5 积分 + 35 经验）`, rewardPoints: 5, done: Boolean(daily.boss_poke) },
      { key: "kudos_give", label: "请同站喝咖啡", description: "给榜上大佬送一杯冰红茶（+5 积分 + 35 经验）", rewardPoints: 5, done: Boolean(daily.kudos_give) },
    ];

    return {
      day,
      weekKey,
      gamePoints: user.gamePoints,
      quests,
      completedQuestCount: quests.filter((q) => q.done).length,
      totalQuestCount: quests.length,
      myPracticeBest: user.allTimeBest,
      myPracticeWeekBest: user.weekKey === weekKey ? user.weekBest : 0,
      practiceLeaderboard,
      kudosGivenToday: Boolean(daily.kudos_give),
      kudosTargetUserId: daily.kudosTarget,
      stationKudos: { ...state.stationKudos },
      eventsHandledToday: Number(daily.eventsHandled || 0),
      maxDailyEvents: MAX_DAILY_EVENTS,
      decor: {
        catalog: DECOR_CATALOG,
        unlocked: [...user.unlockedDecor],
        equipped: { ...DEFAULT_EQUIPPED, ...user.equippedDecor },
      },
      bunker: {
        ...bunkerMetrics,
        leaderboard: getBunkerLeaderboard(userKey, now.getTime()),
      },
    };
  }

  function checkin(userKey, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const prevDay = shanghaiPrevDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    let awardedPoints = 0;
    let streakBonusMsg = "";
    const alreadyDone = Boolean(daily.checkin);
    if (!alreadyDone) {
      daily.checkin = true;
      const st = user.bunker.streak;
      st.current = st.lastDay === prevDay ? st.current + 1 : 1;
      st.best = Math.max(st.best, st.current);
      st.totalCheckins += 1;
      st.lastDay = day;

      const socialMult = user.bunker.advisorVipId === "doubao" ? 1.5 : 1.0;
      awardedPoints = Math.round((15 + Math.min(30, (st.current - 1) * 3)) * socialMult);
      addPoints(user, awardedPoints);
      user.bunker.gacha.tickets += 1;
      addSeasonXp(user, 120);

      if (st.current % 7 === 0) {
        user.bunker.gacha.tickets += 2;
        user.bunker.vipInvites += 1;
        streakBonusMsg = `连续 ${st.current} 天额外送 2 扭蛋币与 1 邀请函`;
      }
      if (st.totalCheckins % 30 === 0) {
        st.monthlyMedals += 1;
        user.bunker.starCores += 2;
        user.bunker.totalStarCoresEarned += 2;
        streakBonusMsg = `累计 ${st.totalCheckins} 天颁授永久全勤勋章（全局 +5%）与 2 星核`;
      }
      persist();
    }
    return { awardedPoints, alreadyDone, streakBonusMsg, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function unlockFloor(userKey, floorId, displayName = "", now = new Date()) {
    const def = BUNKER_FLOORS.find((f) => f.id === floorId);
    if (!def) throw httpError("未知楼层", "unknown_floor");
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const cur = user.bunker.floors[def.id];
    if (cur?.unlocked) {
      return { unlocked: false, alreadyUnlocked: true, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
    }
    const idx = BUNKER_FLOORS.findIndex((f) => f.id === floorId);
    if (idx > 0) {
      const prev = BUNKER_FLOORS[idx - 1];
      if (!user.bunker.floors[prev.id]?.unlocked) {
        throw httpError(`请先开挖上一层「${prev.code} ${prev.name}」`, "previous_floor_locked");
      }
    }
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    const cost = def.unlockCost > 0 ? Math.max(10, Math.round(def.unlockCost * (1 - metrics._bonuses.drillingDiscount))) : 0;
    if (user.gamePoints < cost) throw httpError(`积分不足，开挖 ${def.code} 需要 ${cost} 积分`, "insufficient_points");
    user.gamePoints -= cost;
    user.bunker.floors[def.id] = { unlocked: true, level: 1, chips: [] };
    user.bunker.stats.totalUpgrades += 1;
    let questBonus = 0;
    if (!daily.upgradesToday) {
      questBonus = 10;
      addPoints(user, questBonus);
      addSeasonXp(user, 45);
    }
    daily.upgradesToday = Number(daily.upgradesToday || 0) + 1;
    addSeasonXp(user, 25);
    persist();
    return { unlocked: true, cost, questBonus, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function upgradeFloor(userKey, floorId, displayName = "", now = new Date()) {
    const def = BUNKER_FLOORS.find((f) => f.id === floorId);
    if (!def) throw httpError("未知楼层", "unknown_floor");
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const cur = user.bunker.floors[def.id];
    const maxLevel = floorMaxLevelForEra(def.maxLevel, user.bunker.era);
    if (!cur?.unlocked) throw httpError(`请先开挖解锁 ${def.code}`, "floor_locked");
    if (cur.level >= maxLevel) throw httpError(`${def.code} 已升至本纪元上限 Lv.${maxLevel}`, "floor_max_level");
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    const rawCost = floorUpgradeCostForLevel(def, cur.level);
    const cost = Math.max(10, Math.round(rawCost * (1 - metrics._bonuses.drillingDiscount)));
    if (user.gamePoints < cost) throw httpError(`积分不足，升至 Lv.${cur.level + 1} 需要 ${cost} 积分`, "insufficient_points");
    user.gamePoints -= cost;
    cur.level += 1;
    user.bunker.stats.totalUpgrades += 1;
    let questBonus = 0;
    if (!daily.upgradesToday) {
      questBonus = 10;
      addPoints(user, questBonus);
      addSeasonXp(user, 45);
    }
    daily.upgradesToday = Number(daily.upgradesToday || 0) + 1;
    addSeasonXp(user, 15);
    const hitMilestone = cur.level % 5 === 0;
    persist();
    return {
      upgraded: true,
      floorId: def.id,
      newLevel: cur.level,
      hitMilestone,
      milestoneMult: floorMilestoneMultiplier(cur.level),
      tierName: def.tierNames[Math.min(def.tierNames.length - 1, cur.level - 1)],
      cost,
      questBonus,
      balance: user.gamePoints,
      engagement: getView(userKey, displayName, now),
    };
  }

  function upgradeTech(userKey, techId, displayName = "", now = new Date()) {
    const def = TECH_CATALOG.find((t) => t.id === techId);
    if (!def) throw httpError("未知地堡科技", "unknown_tech");
    const user = ensureUser(userKey, displayName, now.getTime());
    const cur = user.bunker.tech[def.id] || 0;
    if (cur >= def.maxLevel) throw httpError(`${def.name} 已研发至满级`, "tech_max_level");
    const cost = techNextCost(def, cur);
    if (user.gamePoints < cost) throw httpError(`积分不足，研发需 ${cost} 积分`, "insufficient_points");
    user.gamePoints -= cost;
    user.bunker.tech[def.id] = cur + 1;
    addSeasonXp(user, 15);
    persist();
    return { upgraded: true, techId: def.id, newLevel: cur + 1, cost, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function collectIdleYield(userKey, displayName = "", now = new Date()) {
    const user = ensureUser(userKey, displayName, now.getTime());
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    let collected = metrics.pendingCollect;
    let critical = false;
    if (collected > 0) {
      collected += Number(metrics._bonuses.collectFlatBonus || 0);
      if (Math.random() * 100 < metrics._bonuses.critChancePct) {
        critical = true;
        collected = Math.round(collected * 2);
      }
      addPoints(user, collected);
      addSeasonXp(user, 20);
      user.bunker.lastCollectAt = now.getTime();
      persist();
    }
    return { collected, critical, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function handleBunkerEvent(userKey, kind, displayName = "", now = new Date()) {
    const spec = EVENT_REWARDS[kind];
    if (!spec) throw httpError("未知地堡事件类型", "unknown_event");
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    let awardedPoints = 0;
    let critical = false;
    let extraDrop = "";
    const reachedLimit = Number(daily.eventsHandled || 0) >= MAX_DAILY_EVENTS;
    if (!reachedLimit) {
      daily.eventsHandled = Number(daily.eventsHandled || 0) + 1;
      awardedPoints = Math.round((spec.points + Number(metrics._bonuses.eventPointsBonus || 0)) * metrics._bonuses.feverMult);
      if (Math.random() * 100 < metrics._bonuses.critChancePct) {
        critical = true;
        awardedPoints *= 2;
      }
      if (spec.ticketChance && Math.random() < spec.ticketChance) {
        user.bunker.gacha.tickets += 1;
        extraDrop = "扭蛋币 +1";
      } else if (spec.shardChance && Math.random() < spec.shardChance) {
        const ownedIds = Object.keys(user.bunker.crew);
        const cid = ownedIds[Math.floor(Math.random() * ownedIds.length)];
        if (cid && user.bunker.crew[cid]) {
          user.bunker.crew[cid].shards = Number(user.bunker.crew[cid].shards || 0) + 1;
          const cname = CREW_CATALOG.find((c) => c.id === cid)?.name || "小马";
          extraDrop = `${cname}碎片 +1`;
        }
      }
      addPoints(user, awardedPoints);
      addSeasonXp(user, 8);
      user.bunker.stats.eventsTotal += 1;
      persist();
    }
    return {
      kind,
      label: spec.label,
      awardedPoints,
      critical,
      extraDrop,
      reachedLimit,
      eventsHandledToday: daily.eventsHandled,
      maxDailyEvents: MAX_DAILY_EVENTS,
      balance: user.gamePoints,
      engagement: getView(userKey, displayName, now),
    };
  }

  function startExpedition(userKey, missionId, crewId, displayName = "", now = new Date()) {
    const mission = EXPEDITION_CATALOG.find((m) => m.id === missionId);
    if (!mission) throw httpError("未知远征路线", "unknown_expedition");
    const user = ensureUser(userKey, displayName, now.getTime());
    const crewDef = CREW_CATALOG.find((c) => c.id === crewId);
    if (!crewDef || !user.bunker.crew[crewId]) throw httpError("请派遣已拥有的小马船员", "crew_not_owned");
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    if (user.bunker.expeditions.length >= metrics.expeditions.maxSlots) {
      throw httpError(`最多同时派遣 ${metrics.expeditions.maxSlots} 支远征队`, "expedition_slots_full");
    }
    if (user.bunker.expeditions.some((e) => e.crewId === crewId)) {
      throw httpError(`${crewDef.name} 正在执行远征任务`, "crew_busy");
    }
    const durationSec = Math.max(60, Math.round(mission.durationSec * metrics._bonuses.expDurationMult));
    const entry = {
      id: `exp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      missionId: mission.id,
      crewId,
      startedAt: now.getTime(),
      endsAt: now.getTime() + durationSec * 1000,
    };
    user.bunker.expeditions.push(entry);
    persist();
    return { started: true, expedition: entry, engagement: getView(userKey, displayName, now) };
  }

  function claimExpedition(userKey, expeditionId, displayName = "", now = new Date()) {
    const user = ensureUser(userKey, displayName, now.getTime());
    const idx = user.bunker.expeditions.findIndex((e) => e.id === expeditionId);
    if (idx < 0) throw httpError("未找到该远征记录", "expedition_not_found");
    const entry = user.bunker.expeditions[idx];
    if (entry.endsAt > now.getTime()) throw httpError("远征小队仍在返航途中", "expedition_not_ready");

    const mission = EXPEDITION_CATALOG.find((m) => m.id === entry.missionId) || EXPEDITION_CATALOG[0];
    const crewDef = CREW_CATALOG.find((c) => c.id === entry.crewId);
    const crewRec = user.bunker.crew[entry.crewId];
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());

    const stars = Math.max(1, Number(crewRec?.stars || 1));
    const greatSuccess = Math.random() < Math.min(0.75, stars * 0.14);
    const mult = metrics._bonuses.expRewardMult * (greatSuccess ? 1.5 : 1);
    const pts = Math.round(mission.points * mult);
    const tickets = mission.tickets + (mission.tickets === 0 && Math.random() < mission.ticketChance ? 1 : 0) + (greatSuccess ? 1 : 0);
    const invites = mission.invites;
    const starCores = mission.starCores;

    addPoints(user, pts);
    addSeasonXp(user, mission.seasonXp);
    user.bunker.gacha.tickets += tickets;
    user.bunker.vipInvites += invites;
    user.bunker.starCores += starCores;
    user.bunker.totalStarCoresEarned += starCores;
    user.bunker.stats.expeditionsDone += 1;

    const extras = [];
    if (tickets) extras.push(`${tickets} 扭蛋币`);
    if (invites) extras.push(`${invites} 邀请函`);
    if (starCores) extras.push(`${starCores} 星核`);
    if (crewRec && Math.random() < mission.shardChance) {
      const addShards = greatSuccess ? 2 : 1;
      crewRec.shards = Number(crewRec.shards || 0) + addShards;
      extras.push(`${crewDef?.name || "小马"}碎片 +${addShards}`);
    }
    if (mission.grantChip) {
      const pool = CHIP_CATALOG.filter((c) => c.rarity === "SR" || c.rarity === "SSR");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!user.bunker.chips[pick.id]) user.bunker.chips[pick.id] = { count: 1, level: 1 };
      else user.bunker.chips[pick.id].count += 1;
      extras.push(`芯片「${pick.name}」`);
    }

    user.bunker.expeditions.splice(idx, 1);
    persist();
    return {
      claimed: true,
      greatSuccess,
      awardedPoints: pts,
      report: `${crewDef?.name || "远征队"}${mission.flavor}，带回 ${pts} 积分${extras.length ? `与 ${extras.join("、")}` : ""}`,
      engagement: getView(userKey, displayName, now),
    };
  }

  function claimSeasonReward(userKey, level, displayName = "", now = new Date()) {
    const lv = Math.trunc(Number(level) || 0);
    if (lv < 1 || lv > SEASON_MAX_LEVEL) throw httpError("无效赛季等级", "invalid_season_level");
    const user = ensureUser(userKey, displayName, now.getTime());
    const curLevel = Math.min(SEASON_MAX_LEVEL, Math.floor(user.bunker.season.xp / SEASON_XP_PER_LEVEL));
    if (curLevel < lv) throw httpError(`当前赛季等级 Lv.${curLevel}，尚未达成 Lv.${lv}`, "season_level_locked");
    if (user.bunker.season.claimedLevels.includes(lv)) {
      return { claimed: false, alreadyClaimed: true, engagement: getView(userKey, displayName, now) };
    }
    const reward = seasonRewardForLevel(lv);
    user.bunker.season.claimedLevels.push(lv);
    addPoints(user, reward.points);
    user.bunker.gacha.tickets += reward.tickets;
    user.bunker.vipInvites += reward.invites;
    user.bunker.starCores += reward.starCores;
    user.bunker.totalStarCoresEarned += reward.starCores;
    persist();
    return { claimed: true, level: lv, rewardSummary: reward.summary, engagement: getView(userKey, displayName, now) };
  }

  function claimAchievement(userKey, achievementId, displayName = "", now = new Date()) {
    const def = ACHIEVEMENT_CATALOG.find((a) => a.id === achievementId);
    if (!def) throw httpError("未知成就", "unknown_achievement");
    const user = ensureUser(userKey, displayName, now.getTime());
    if (user.bunker.claimedAchievements.includes(def.id)) {
      return { claimed: false, alreadyClaimed: true, engagement: getView(userKey, displayName, now) };
    }
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    const item = metrics.achievements.list.find((a) => a.id === def.id);
    if (!item?.completed) throw httpError("尚未达成该成就目标", "achievement_locked");
    user.bunker.claimedAchievements.push(def.id);
    addPoints(user, def.points);
    user.bunker.gacha.tickets += def.tickets;
    user.bunker.starCores += def.starCores;
    user.bunker.totalStarCoresEarned += def.starCores;
    addSeasonXp(user, 40);
    persist();
    return {
      claimed: true,
      achievementId: def.id,
      rewardSummary: `${def.points} 积分${def.tickets ? ` + ${def.tickets} 扭蛋币` : ""}${def.starCores ? ` + ${def.starCores} 星核` : ""} + 永久产速 +2%`,
      engagement: getView(userKey, displayName, now),
    };
  }

  function ascendBunker(userKey, displayName = "", now = new Date()) {
    const user = ensureUser(userKey, displayName, now.getTime());
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    if (!metrics.prestige.canAscend) {
      throw httpError(`需繁荣度达 ${metrics.prestige.reqProsperity} 或开挖至 B${metrics.prestige.reqUnderground} 才可飞升`, "ascend_locked");
    }
    const gainCores = metrics.prestige.ascendRewardCores;
    user.bunker.era += 1;
    user.bunker.starCores += gainCores;
    user.bunker.totalStarCoresEarned += gainCores;

    // Reset only floor levels back to fast-start B1/B2 while preserving ALL crew, chips, tech, vips, achievements, medals & relics!
    for (const f of BUNKER_FLOORS) {
      const startOpen = f.id === "surface" || f.id === "b1" || f.id === "b2";
      const prevChips = user.bunker.floors[f.id]?.chips || [];
      user.bunker.floors[f.id] = {
        unlocked: startOpen,
        level: startOpen ? 1 : 0,
        chips: startOpen ? prevChips.slice(0, 1) : [],
      };
    }
    // Reassign crew on locked floors to empty pool
    for (const rec of Object.values(user.bunker.crew)) {
      if (rec.assignedFloor && !user.bunker.floors[rec.assignedFloor]?.unlocked) {
        rec.assignedFloor = "";
      }
    }
    const starterPoints = 120 + (user.bunker.relics.relic_drill || 0) * 120;
    user.gamePoints = starterPoints;
    user.bunker.lastCollectAt = now.getTime();
    addSeasonXp(user, 150);
    persist();
    return {
      ascended: true,
      newEra: user.bunker.era,
      gainCores,
      starterPoints,
      engagement: getView(userKey, displayName, now),
    };
  }

  function upgradeRelic(userKey, relicId, displayName = "", now = new Date()) {
    const def = RELIC_CATALOG.find((r) => r.id === relicId);
    if (!def) throw httpError("未知星核圣物", "unknown_relic");
    const user = ensureUser(userKey, displayName, now.getTime());
    const cur = user.bunker.relics[def.id] || 0;
    if (cur >= def.maxLevel) throw httpError(`${def.name} 已升至满级`, "relic_max_level");
    const cost = relicNextCost(def, cur);
    if (user.bunker.starCores < cost) throw httpError(`星核不足，强化需 ${cost} 枚星核`, "insufficient_star_cores");
    user.bunker.starCores -= cost;
    user.bunker.relics[def.id] = cur + 1;
    addSeasonXp(user, 25);
    persist();
    return { upgraded: true, relicId: def.id, newLevel: cur + 1, cost, engagement: getView(userKey, displayName, now) };
  }

  function recruitCrew(userKey, crewId, displayName = "", now = new Date()) {
    const def = CREW_CATALOG.find((c) => c.id === crewId);
    if (!def) throw httpError("未知小马角色", "unknown_crew");
    const user = ensureUser(userKey, displayName, now.getTime());
    if (user.bunker.crew[def.id]) throw httpError(`${def.name} 已在编队中`, "already_owned");
    if (user.gamePoints < def.recruitCost) throw httpError(`积分不足，招募需 ${def.recruitCost} 积分`, "insufficient_points");
    user.gamePoints -= def.recruitCost;
    user.bunker.crew[def.id] = { stars: 1, shards: 0, assignedFloor: "" };
    addSeasonXp(user, 25);
    persist();
    return { recruited: true, crewId: def.id, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function assignCrew(userKey, crewId, floorId, displayName = "", now = new Date()) {
    const def = CREW_CATALOG.find((c) => c.id === crewId);
    if (!def) throw httpError("未知小马角色", "unknown_crew");
    const user = ensureUser(userKey, displayName, now.getTime());
    const rec = user.bunker.crew[def.id];
    if (!rec) throw httpError("尚未招募该小马", "crew_not_owned");
    if (!floorId) {
      rec.assignedFloor = "";
      persist();
      return { assigned: true, crewId: def.id, floorId: "", engagement: getView(userKey, displayName, now) };
    }
    const fdef = BUNKER_FLOORS.find((f) => f.id === floorId && f.id !== "surface");
    const fState = fdef ? user.bunker.floors[fdef.id] : null;
    if (!fdef || !fState?.unlocked) throw httpError("目标楼层未解锁", "floor_locked");
    const maxSlots = slotsForLevel(fState.level);
    const currentOnFloor = Object.entries(user.bunker.crew).filter(([cid, r]) => cid !== def.id && r.assignedFloor === fdef.id);
    if (currentOnFloor.length >= maxSlots) {
      currentOnFloor[0][1].assignedFloor = "";
    }
    rec.assignedFloor = fdef.id;
    persist();
    return { assigned: true, crewId: def.id, floorId: fdef.id, engagement: getView(userKey, displayName, now) };
  }

  function starUpCrew(userKey, crewId, displayName = "", now = new Date()) {
    const def = CREW_CATALOG.find((c) => c.id === crewId);
    if (!def) throw httpError("未知小马角色", "unknown_crew");
    const user = ensureUser(userKey, displayName, now.getTime());
    const rec = user.bunker.crew[def.id];
    if (!rec) throw httpError("尚未拥有该小马", "crew_not_owned");
    if (rec.stars >= 5) throw httpError(`${def.name} 已达满星 ★5`, "crew_max_star");
    const need = STAR_SHARDS[rec.stars];
    if ((rec.shards || 0) < need) throw httpError(`碎片不足，升星需 ${need} 片`, "insufficient_shards");
    rec.shards -= need;
    rec.stars += 1;
    addSeasonXp(user, 30);
    persist();
    return { starred: true, newStars: rec.stars, engagement: getView(userKey, displayName, now) };
  }

  function equipChip(userKey, floorId, slotIndex, chipId, displayName = "", now = new Date()) {
    const fdef = BUNKER_FLOORS.find((f) => f.id === floorId && f.id !== "surface");
    const user = ensureUser(userKey, displayName, now.getTime());
    const fState = fdef ? user.bunker.floors[fdef.id] : null;
    if (!fdef || !fState?.unlocked) throw httpError("目标楼层未解锁", "floor_locked");
    const maxSlots = slotsForLevel(fState.level);
    const idx = Math.max(0, Math.min(maxSlots - 1, Math.trunc(Number(slotIndex) || 0)));
    fState.chips = Array.isArray(fState.chips) ? [...fState.chips] : [];
    while (fState.chips.length <= idx) fState.chips.push("");

    if (!chipId) {
      fState.chips[idx] = "";
      fState.chips = fState.chips.filter(Boolean);
      persist();
      return { equipped: true, chipId: "", engagement: getView(userKey, displayName, now) };
    }
    const cdef = CHIP_CATALOG.find((c) => c.id === chipId);
    const owned = user.bunker.chips[chipId];
    if (!cdef || !owned || owned.count <= 0) throw httpError("尚未拥有该芯片", "chip_not_owned");
    fState.chips = fState.chips.map((c, i) => (i !== idx && c === chipId ? "" : c));
    fState.chips[idx] = chipId;
    fState.chips = fState.chips.filter(Boolean).slice(0, maxSlots);
    persist();
    return { equipped: true, floorId: fdef.id, chipId, engagement: getView(userKey, displayName, now) };
  }

  function upgradeChip(userKey, chipId, displayName = "", now = new Date()) {
    const cdef = CHIP_CATALOG.find((c) => c.id === chipId);
    const user = ensureUser(userKey, displayName, now.getTime());
    const rec = user.bunker.chips[chipId];
    if (!cdef || !rec || rec.count <= 0) throw httpError("尚未拥有该芯片", "chip_not_owned");
    if (rec.level >= 5) throw httpError(`${cdef.name} 已达满级 Lv.5`, "chip_max_level");
    const cost = CHIP_UPGRADE_COSTS[rec.level];
    if (user.gamePoints < cost) throw httpError(`积分不足，强化需 ${cost} 积分`, "insufficient_points");
    user.gamePoints -= cost;
    rec.level += 1;
    addSeasonXp(user, 20);
    persist();
    return { upgraded: true, chipId, newLevel: rec.level, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function rollGacha(userKey, rawCount = 1, displayName = "", now = new Date()) {
    const count = Number(rawCount) === 10 ? 10 : 1;
    const user = ensureUser(userKey, displayName, now.getTime());
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    const luck = Number(metrics._bonuses.techGachaLuck || 0);
    const g = user.bunker.gacha;
    let spentPoints = 0;
    let spentTickets = 0;

    if (count === 1 && g.tickets >= 1) {
      g.tickets -= 1;
      spentTickets = 1;
    } else if (count === 10 && g.tickets >= 10) {
      g.tickets -= 10;
      spentTickets = 10;
    } else {
      const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
      if (user.gamePoints < cost) throw httpError(`积分不足，${count === 10 ? "十连" : "单抽"}需 ${cost} 积分`, "insufficient_points");
      user.gamePoints -= cost;
      spentPoints = cost;
    }

    const rewards = [];
    for (let i = 0; i < count; i += 1) {
      g.totalRolls += 1;
      g.pitySr += 1;
      g.pitySsr += 1;

      const roll = Math.random();
      let rarity = "R";
      const ssrCap = metrics._bonuses.ssrPityCap || 30;
      if (g.pitySsr >= ssrCap || roll < 0.08 + luck * 0.4) {
        rarity = "SSR";
        g.pitySsr = 0;
        g.pitySr = 0;
      } else if (g.pitySr >= 10 || roll < 0.34 + luck) {
        rarity = "SR";
        g.pitySr = 0;
      }

      const categoryRoll = Math.random();
      if (categoryRoll < 0.44) {
        const pool = CREW_CATALOG.filter((c) => c.rarity === rarity);
        const pick = pool[Math.floor(Math.random() * pool.length)] || CREW_CATALOG[0];
        if (!user.bunker.crew[pick.id]) {
          user.bunker.crew[pick.id] = { stars: 1, shards: 0, assignedFloor: "" };
          rewards.push({ kind: "crew", id: pick.id, name: pick.name, rarity: pick.rarity, detail: `新入队 ${pick.role}`, isNew: true });
        } else {
          const addShards = rarity === "SSR" ? 3 : rarity === "SR" ? 2 : 1;
          user.bunker.crew[pick.id].shards = (user.bunker.crew[pick.id].shards || 0) + addShards;
          rewards.push({ kind: "shard", id: pick.id, name: `${pick.name} 碎片`, rarity: pick.rarity, detail: `+${addShards} 升星碎片` });
        }
      } else if (categoryRoll < 0.84) {
        const pool = CHIP_CATALOG.filter((c) => c.rarity === rarity);
        const pick = pool[Math.floor(Math.random() * pool.length)] || CHIP_CATALOG[0];
        const isNew = !user.bunker.chips[pick.id];
        if (isNew) user.bunker.chips[pick.id] = { count: 1, level: 1 };
        else user.bunker.chips[pick.id].count += 1;
        rewards.push({ kind: "chip", id: pick.id, name: pick.name, rarity: pick.rarity, detail: pick.effectLabel, isNew });
      } else {
        user.bunker.vipInvites += 1;
        const pts = rarity === "SSR" ? 32 : rarity === "SR" ? 18 : 10;
        addPoints(user, pts);
        rewards.push({ kind: "invite", id: "vip_invite", name: "AI 天团邀请函", rarity, detail: `+1 邀请函与 +${pts} 积分` });
      }
    }

    addSeasonXp(user, count * 8);
    persist();
    return { count, spentPoints, spentTickets, rewards, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function greetAiVip(userKey, vipId, useInvite = false, displayName = "", now = new Date(), isFavoriteModel = false, count = 1) {
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) throw httpError("未知 AI 天团访客", "unknown_vip");
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const reqCount = useInvite ? Math.min(50, Math.max(1, Math.floor(Number(count) || 1))) : 1;
    let actual = 1;
    if (useInvite) {
      if (user.bunker.vipInvites < 1) throw httpError("VIP 邀请函不足", "no_invites");
      actual = Math.min(reqCount, user.bunker.vipInvites);
      user.bunker.vipInvites -= actual;
    } else {
      if (Number(daily.randomVipGreets || 0) >= MAX_DAILY_RANDOM_VIP_GREETS) {
        throw httpError(`今日偶遇接待已达上限（${MAX_DAILY_RANDOM_VIP_GREETS}/${MAX_DAILY_RANDOM_VIP_GREETS}），可使用邀请函继续接待`, "vip_greet_daily_cap");
      }
      daily.randomVipGreets = Number(daily.randomVipGreets || 0) + 1;
    }
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    const favMult = isFavoriteModel ? 1.5 : 1.0;
    const mult = (1 + Number(metrics._bonuses.vipBonusPct || 0) / 100) * favMult;
    let pts = Math.round(def.rewardPoints * mult) * actual;
    addPoints(user, pts);
    addSeasonXp(user, (isFavoriteModel ? 35 : 25) * actual);
    user.bunker.vipsMet[def.id] = Number(user.bunker.vipsMet[def.id] || 0) + actual;
    user.bunker.vipAffinity[def.id] = Number(user.bunker.vipAffinity[def.id] || 0) + (isFavoriteModel ? 40 : 20) * actual;
    user.bunker.stats.vipsTotal += actual;

    let extra = "";
    if (def.tickets) {
      const totalTickets = def.tickets * actual;
      user.bunker.gacha.tickets += totalTickets;
      extra = `扭蛋币 +${totalTickets}`;
    } else if (def.invites) {
      if (!useInvite) {
        user.bunker.vipInvites += def.invites;
        extra = `VIP 邀请函 +${def.invites}`;
      } else {
        const bonusPts = 12 * actual;
        addPoints(user, bonusPts);
        pts += bonusPts;
        extra = `粮仓补给 +${bonusPts} 积分`;
      }
    } else if (def.grantChip) {
      const pool = CHIP_CATALOG.filter((c) => c.rarity === "R" || c.rarity === "SR");
      let lastName = "";
      for (let i = 0; i < actual; i++) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (!user.bunker.chips[pick.id]) user.bunker.chips[pick.id] = { count: 1, level: 1 };
        else user.bunker.chips[pick.id].count += 1;
        lastName = pick.name;
      }
      extra = actual === 1 ? `获赠芯片「${lastName}」` : `获赠 ${actual} 枚随机芯片`;
    } else if (def.buffPct) {
      const buffedPct = Math.round(def.buffPct * (1 + (user.bunker.relics.relic_troupe || 0) * 0.1));
      user.bunker.activeVipBuffPct = buffedPct;
      const baseMs = Math.max(now.getTime(), Number(user.bunker.activeVipBuffUntil || 0));
      const targetMs = Math.min(now.getTime() + 12 * 60 * 60 * 1000, baseMs + actual * 10 * 60 * 1000);
      user.bunker.activeVipBuffUntil = targetMs;
      const remMins = Math.ceil((targetMs - now.getTime()) / 60000);
      extra = `全堡产速 +${buffedPct}%（累计 ${remMins} 分钟）`;
    }
    if (isFavoriteModel) {
      extra = extra ? `${extra}，主力模型双倍羁绊` : "主力模型共鸣 +50% 积分与双倍羁绊";
    }
    persist();
    return { vipId: def.id, name: def.name, invitedCount: actual, awardedPoints: pts, extra, favoriteMatch: Boolean(isFavoriteModel), balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function claimStationMilestone(userKey, tierId, stationTokens = 0, displayName = "", now = new Date()) {
    const def = STATION_MILESTONES.find((m) => m.id === tierId);
    if (!def) throw httpError("未知里程碑", "unknown_milestone");
    const weekKey = shanghaiWeekKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const list = Array.isArray(user.bunker.claimedMilestones[weekKey]) ? user.bunker.claimedMilestones[weekKey] : [];
    if (list.includes(def.id)) return { claimed: false, alreadyClaimed: true, engagement: getView(userKey, displayName, now, stationTokens) };
    if (Number(stationTokens || 0) < def.targetTokens) throw httpError("全站本周 Token 尚未达到该里程碑", "milestone_not_reached");
    const metrics = computeBunkerMetrics(user.bunker, now.getTime());
    if (metrics.prosperity < def.minProsperity) {
      throw httpError(`需地堡繁荣度达 ${def.minProsperity} 才可领取该档空投（当前 ${metrics.prosperity}）`, "milestone_prosperity_locked");
    }
    list.push(def.id);
    user.bunker.claimedMilestones[weekKey] = list;
    addPoints(user, def.points);
    user.bunker.gacha.tickets += def.tickets;
    user.bunker.vipInvites += def.invites;
    addSeasonXp(user, 45);
    persist();
    return { claimed: true, tierId: def.id, rewardSummary: def.rewardSummary, engagement: getView(userKey, displayName, now, stationTokens) };
  }

  function giveKudos(userKey, targetUserId, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const target = String(targetUserId ?? "").trim();
    if (!target || target === String(userKey)) throw httpError("不能给自己送咖啡哦", "invalid_target");
    let awardedPoints = 0;
    const alreadyDone = Boolean(daily.kudos_give);
    if (!alreadyDone) {
      daily.kudos_give = true;
      daily.kudosTarget = target;
      awardedPoints = 5;
      addPoints(user, awardedPoints);
      addSeasonXp(user, 35);
      state.stationKudos[target] = (state.stationKudos[target] || 0) + 1;
      persist();
    }
    return { awardedPoints, alreadyDone, targetUserId: target, targetTotalKudos: state.stationKudos[target] || 0, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function submitPractice(userKey, score, displayName = "", now = new Date()) {
    const pts = Math.max(0, Math.min(99999, Math.trunc(Number(score) || 0)));
    const day = shanghaiDayKey(now);
    const weekKey = shanghaiWeekKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const isNewRecord = pts > user.allTimeBest;
    if (isNewRecord) user.allTimeBest = pts;
    if (user.weekKey !== weekKey) {
      user.weekKey = weekKey;
      user.weekBest = pts;
    } else if (pts > user.weekBest) {
      user.weekBest = pts;
    }
    let awardedPoints = 0;
    const unlockedItems = [];
    if (pts >= PRACTICE_PASS_SCORE && !daily.practice_clear) {
      daily.practice_clear = true;
      awardedPoints = 15;
      addPoints(user, awardedPoints);
      addSeasonXp(user, 35);
      if (!user.unlockedDecor.includes("gold_trophy")) {
        user.unlockedDecor.push("gold_trophy");
        unlockedItems.push("gold_trophy");
      }
    }
    persist();
    return { score: pts, isNewRecord, awardedPoints, unlockedItems, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function claimBossEgg(userKey, hits, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    let awardedPoints = 0;
    const alreadyDone = Boolean(daily.boss_poke);
    if (!alreadyDone && Number(hits) >= BOSS_POKE_THRESHOLD) {
      daily.boss_poke = true;
      awardedPoints = 5;
      addPoints(user, awardedPoints);
      addSeasonXp(user, 35);
      persist();
    }
    return { awardedPoints, alreadyDone, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function unlockOrEquipDecor(userKey, itemId, action = "unlock", displayName = "", now = new Date()) {
    const item = DECOR_CATALOG.find((d) => d.id === itemId);
    if (!item) throw httpError("未知工位装扮", "unknown_item");
    const user = ensureUser(userKey, displayName, now.getTime());
    if (action === "equip") {
      if (!user.unlockedDecor.includes(item.id)) throw httpError("请先解锁该装扮", "item_locked");
      user.equippedDecor[item.slot] = user.equippedDecor[item.slot] === item.id ? "" : item.id;
      persist();
      return { action: "equip", itemId: item.id, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
    }
    if (!user.unlockedDecor.includes(item.id)) {
      if (user.gamePoints < item.cost) throw httpError("积分不足", "insufficient_points");
      user.gamePoints -= item.cost;
      user.unlockedDecor.push(item.id);
    }
    user.equippedDecor[item.slot] = item.id;
    persist();
    return { action: "unlock", itemId: item.id, balance: user.gamePoints, engagement: getView(userKey, displayName, now) };
  }

  function startStressTest(userKey, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const count = Number(daily.stressTestCount || 0);
    if (count >= MAX_DAILY_STRESS_TESTS) {
      throw httpError(`今日极限压力测试已达上限（${MAX_DAILY_STRESS_TESTS}/${MAX_DAILY_STRESS_TESTS}），明日重置`, "stress_daily_cap");
    }
    const cost = STRESS_TEST_COSTS[count] ?? STRESS_TEST_COSTS[STRESS_TEST_COSTS.length - 1];
    if (cost > 0 && user.gamePoints < cost) {
      throw httpError(`积分不足，再次拉闸压力测试需 ${cost} 积分`, "insufficient_points");
    }
    if (cost > 0) user.gamePoints -= cost;
    daily.stressTestCount = count + 1;
    const rewardPts = 15;
    addPoints(user, rewardPts);
    addSeasonXp(user, 25);
    user.bunker.feverUntil = Math.max(user.bunker.feverUntil || 0, now.getTime()) + 10 * 60 * 1000;
    persist();
    return {
      started: true,
      cost,
      awardedPoints: rewardPts,
      feverUntil: user.bunker.feverUntil,
      engagement: getView(userKey, displayName, now),
    };
  }

  function giftAiVip(userKey, vipId, displayName = "", now = new Date()) {
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) throw httpError("未知 AI 天团成员", "unknown_vip");
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    if (Number(daily.vipGiftCount || 0) >= MAX_DAILY_VIP_GIFTS) {
      throw httpError(`今日特调饮品投喂已达上限（${MAX_DAILY_VIP_GIFTS}/${MAX_DAILY_VIP_GIFTS}），明日再来`, "vip_gift_daily_cap");
    }
    if (user.gamePoints < VIP_GIFT_COST) {
      throw httpError(`积分不足，调制「${def.favDrink}」需 ${VIP_GIFT_COST} 积分`, "insufficient_points");
    }
    user.gamePoints -= VIP_GIFT_COST;
    daily.vipGiftCount = Number(daily.vipGiftCount || 0) + 1;
    user.bunker.vipAffinity[def.id] = Number(user.bunker.vipAffinity[def.id] || 0) + 25;
    const totalXp = user.bunker.vipAffinity[def.id] + Number(user.bunker.vipsMet[def.id] || 0) * 10;
    const prog = affinityProgressForXp(totalXp);
    addSeasonXp(user, 20);
    persist();
    return {
      gifted: true,
      vipId: def.id,
      favDrink: def.favDrink,
      affinityLevel: prog.level,
      canSignAdvisor: prog.level >= 3,
      engagement: getView(userKey, displayName, now),
    };
  }

  function setAdvisorVip(userKey, vipId, displayName = "", now = new Date()) {
    const user = ensureUser(userKey, displayName, now.getTime());
    if (!vipId) {
      user.bunker.advisorVipId = "";
      persist();
      return { advisorVipId: "", engagement: getView(userKey, displayName, now) };
    }
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) throw httpError("未知 AI 天团成员", "unknown_vip");
    const totalXp = Number(user.bunker.vipAffinity[def.id] || 0) + Number(user.bunker.vipsMet[def.id] || 0) * 10;
    const prog = affinityProgressForXp(totalXp);
    if (prog.level < 3) {
      throw httpError(`需与 ${def.name} 羁绊达 Lv.3 才可签署首席驻场契约（当前 Lv.${prog.level}）`, "affinity_locked");
    }
    user.bunker.advisorVipId = user.bunker.advisorVipId === def.id ? "" : def.id;
    persist();
    return {
      advisorVipId: user.bunker.advisorVipId,
      advisorName: def.name,
      engagement: getView(userKey, displayName, now),
    };
  }

  function forgeChip(userKey, chipId, displayName = "", now = new Date()) {
    const cdef = CHIP_CATALOG.find((c) => c.id === chipId);
    if (!cdef) throw httpError("未知芯片", "unknown_chip");
    const user = ensureUser(userKey, displayName, now.getTime());
    const rec = user.bunker.chips[chipId];
    if (!rec || rec.count < 3) {
      throw httpError("需至少持有 3 枚同名芯片（保留 1 枚并熔铸 2 枚富余芯片）", "insufficient_duplicates");
    }
    rec.count -= 2;
    let rewardText = "";
    if (cdef.rarity === "SSR") {
      user.bunker.starCores += 2;
      user.bunker.totalStarCoresEarned += 2;
      addPoints(user, 80);
      rewardText = "熔铸溢出传奇能量，转化为 +2 枚星核与 +80 积分";
    } else {
      const targetRarity = cdef.rarity === "R" ? "SR" : "SSR";
      const pool = CHIP_CATALOG.filter((c) => c.rarity === targetRarity);
      const pick = pool[Math.floor(Math.random() * pool.length)] || CHIP_CATALOG[0];
      if (!user.bunker.chips[pick.id]) user.bunker.chips[pick.id] = { count: 1, level: 1 };
      else user.bunker.chips[pick.id].count += 1;
      rewardText = `成功重铸跃升获得 [${targetRarity}]「${pick.name}」`;
    }
    addSeasonXp(user, 25);
    persist();
    return { forged: true, rewardText, engagement: getView(userKey, displayName, now) };
  }

  function brewAlchemy(userKey, params = {}, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const count = Number(daily.alchemyCount || 0);
    if (count >= MAX_DAILY_ALCHEMY) {
      throw httpError(`今日炼丹炉已达热量上限（${MAX_DAILY_ALCHEMY}/${MAX_DAILY_ALCHEMY}），明日再来开炉`, "alchemy_daily_cap");
    }
    const cost = ALCHEMY_COSTS[count] ?? ALCHEMY_COSTS[ALCHEMY_COSTS.length - 1];
    if (cost > 0 && user.gamePoints < cost) {
      throw httpError(`积分不足，开炉炼丹需 ${cost} 积分`, "insufficient_points");
    }
    if (cost > 0) user.gamePoints -= cost;
    daily.alchemyCount = count + 1;

    const temp = String(params?.temp || "balanced");
    const ctxMode = String(params?.context || "128k");
    const batch = String(params?.batch || "steady");
    const roll = Math.random();

    let recipeId = "pill_rag";
    if (roll < 0.14) {
      recipeId = "pill_sota";
    } else if (roll < 0.48) {
      if (temp === "strict" && ctxMode === "2m") recipeId = "pill_cot";
      else if (batch === "overclock") recipeId = "pill_flash";
      else recipeId = "pill_lora";
    } else {
      if (temp === "wild") recipeId = Math.random() < 0.55 ? "pill_halluc" : "pill_oom";
      else if (batch === "overclock") recipeId = Math.random() < 0.5 ? "pill_oom" : "pill_repeat";
      else recipeId = Math.random() < 0.55 ? "pill_rag" : "pill_repeat";
    }

    const recipe = ALCHEMY_RECIPES.find((r) => r.id === recipeId) || ALCHEMY_RECIPES[0];
    const isNew = !user.bunker.alchemyCodex[recipe.id];
    user.bunker.alchemyCodex[recipe.id] = Number(user.bunker.alchemyCodex[recipe.id] || 0) + 1;

    let awardedPoints = 20;
    let extraText = "";
    if (recipe.id === "pill_sota") {
      awardedPoints = 55;
      user.bunker.gacha.tickets += 1;
      user.bunker.alchemyBuffPct = 45;
      user.bunker.alchemyBuffUntil = now.getTime() + 30 * 60 * 1000;
      extraText = "全堡产速 +45%（30分钟）+ 1 扭蛋币";
    } else if (recipe.id === "pill_lora") {
      awardedPoints = 30;
      const pool = CHIP_CATALOG.filter((c) => c.rarity === "R" || c.rarity === "SR");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!user.bunker.chips[pick.id]) user.bunker.chips[pick.id] = { count: 1, level: 1 };
      else user.bunker.chips[pick.id].count += 1;
      extraText = `出炉芯片「${pick.name}」`;
    } else if (recipe.id === "pill_flash") {
      awardedPoints = 28;
      user.bunker.alchemyBuffPct = 30;
      user.bunker.alchemyBuffUntil = now.getTime() + 20 * 60 * 1000;
      const cids = Object.keys(user.bunker.crew);
      const cid = cids[Math.floor(Math.random() * cids.length)];
      if (cid) user.bunker.crew[cid].shards = Number(user.bunker.crew[cid].shards || 0) + 1;
      extraText = "全堡产速 +30%（20分钟）+ 1 小马碎片";
    } else if (recipe.id === "pill_cot") {
      awardedPoints = 42;
      addSeasonXp(user, 35);
      extraText = "额外 +35 赛季经验";
    } else if (recipe.id === "pill_rag") {
      awardedPoints = 28;
      if (Math.random() < 0.35) {
        user.bunker.vipInvites += 1;
        extraText = "附赠 1 张 VIP 邀请函";
      }
    } else if (recipe.id === "pill_halluc") {
      awardedPoints = 22;
      const cids = Object.keys(user.bunker.crew);
      const cid = cids[Math.floor(Math.random() * cids.length)];
      if (cid) user.bunker.crew[cid].shards = Number(user.bunker.crew[cid].shards || 0) + 1;
      extraText = "意外摸出 1 片小马碎片";
    } else if (recipe.id === "pill_oom") {
      awardedPoints = 24;
      extraText = "炉盖蹦飞震落金块";
    }

    addPoints(user, awardedPoints);
    addSeasonXp(user, 20);
    persist();
    return {
      brewed: true,
      recipe,
      isNew,
      awardedPoints,
      extraText,
      engagement: getView(userKey, displayName, now),
    };
  }

  function findStoredNeighborKey(targetUserId) {
    const raw = String(targetUserId || "").trim();
    if (!raw) return "";
    if (state.users[raw]) return raw;
    if (state.users[`u:${raw}`]) return `u:${raw}`;
    if (state.users[`g:${raw}`]) return `g:${raw}`;
    return "";
  }

  function synthesizeNeighborBunker(targetUserId, targetName = "", nowMs = Date.now()) {
    const seedStr = String(targetUserId || "101");
    let hash = 0;
    for (let i = 0; i < seedStr.length; i += 1) hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    const depth = 4 + (hash % 5); // B4..B8
    const b = defaultBunkerState(nowMs);
    b.era = 1 + (hash % 2);
    b.advisorVipId = AI_SQUAD_CATALOG[hash % AI_SQUAD_CATALOG.length].id;
    BUNKER_FLOORS.forEach((f, idx) => {
      if (idx <= depth) {
        const lv = idx === 0 ? 5 : Math.max(3, 11 - idx + (hash % 3));
        b.floors[f.id] = { unlocked: true, level: Math.min(12, lv), chips: ["copper_turbo"] };
      }
    });
    CREW_CATALOG.slice(0, 5).forEach((c, idx) => {
      b.crew[c.id] = { stars: 2 + (idx % 3), shards: 0, assignedFloor: `b${Math.min(depth, idx + 1)}` };
    });
    return { name: targetName || `极客堡主 ${seedStr.slice(-4)}`, bunker: b };
  }

  function getNeighborBunker(userKey, targetUserId, targetName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const visitor = ensureUser(userKey, "", now.getTime());
    const daily = ensureDaily(visitor, day);
    const rawTarget = String(targetUserId || "").trim();
    if (!rawTarget || rawTarget === String(userKey) || `u:${rawTarget}` === String(userKey)) {
      throw httpError("这就是你自己的算力地堡哦", "visit_self");
    }
    const storedKey = findStoredNeighborKey(rawTarget);
    const source = storedKey
      ? { name: state.users[storedKey].name, bunker: state.users[storedKey].bunker }
      : synthesizeNeighborBunker(rawTarget, targetName, now.getTime());
    const m = computeBunkerMetrics(source.bunker, now.getTime());
    return {
      targetUserId: rawTarget,
      name: targetName || source.name,
      era: m.prestige.era,
      eraTitle: m.prestige.eraTitle,
      prosperity: m.prosperity,
      deepestCode: m.deepestCode,
      hourlyYield: m.hourlyYield,
      advisorVipId: m.advisorVipId,
      helpedToday: daily.neighborHelps.includes(rawTarget),
      helpsRemainingToday: Math.max(0, MAX_DAILY_NEIGHBOR_HELPS - daily.neighborHelps.length),
      floors: m.floors,
      crew: m.crew,
      vips: m.vips,
    };
  }

  function helpNeighbor(userKey, targetUserId, targetName = "", displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const visitor = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(visitor, day);
    const rawTarget = String(targetUserId || "").trim();
    if (!rawTarget || rawTarget === String(userKey) || `u:${rawTarget}` === String(userKey)) {
      throw httpError("不能互助自己的地堡", "invalid_target");
    }
    if (daily.neighborHelps.includes(rawTarget)) {
      throw httpError("今天已经给这位邻居投喂过补给啦", "already_helped_target");
    }
    if (daily.neighborHelps.length >= MAX_DAILY_NEIGHBOR_HELPS) {
      throw httpError(`今日邻里互助次数已满（${MAX_DAILY_NEIGHBOR_HELPS}/${MAX_DAILY_NEIGHBOR_HELPS}）`, "help_daily_cap");
    }
    daily.neighborHelps.push(rawTarget);
    const mult = visitor.bunker.advisorVipId === "doubao" ? 1.5 : 1.0;
    const pts = Math.round(18 * mult);
    let gotTicket = false;
    if (Math.random() < 0.35) {
      visitor.bunker.gacha.tickets += 1;
      gotTicket = true;
    }
    addPoints(visitor, pts);
    addSeasonXp(visitor, 20);
    state.stationKudos[rawTarget] = (state.stationKudos[rawTarget] || 0) + 1;

    const storedKey = findStoredNeighborKey(rawTarget);
    if (storedKey && state.users[storedKey]) {
      const targetUser = state.users[storedKey];
      addPoints(targetUser, 15);
      targetUser.bunker = normalizeBunkerState(targetUser.bunker, now.getTime());
      targetUser.bunker.neighborLogs.unshift(`${visitor.name} 串门帮忙紧固液冷阀并投喂冰红茶，留下 +15 积分`);
      targetUser.bunker.neighborLogs = targetUser.bunker.neighborLogs.slice(0, 8);
    }
    persist();
    return {
      helped: true,
      awardedPoints: pts,
      gotTicket,
      helpsRemainingToday: Math.max(0, MAX_DAILY_NEIGHBOR_HELPS - daily.neighborHelps.length),
      neighbor: getNeighborBunker(userKey, rawTarget, targetName, now),
      engagement: getView(userKey, displayName, now),
    };
  }

  function contributeWonder(userKey, stationTokens = 0, displayName = "", now = new Date()) {
    const day = shanghaiDayKey(now);
    const weekKey = shanghaiWeekKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    if (Number(daily.wonderContribCount || 0) >= MAX_DAILY_WONDER_CONTRIBS) {
      throw httpError(`今日奇观共建投料已达上限（${MAX_DAILY_WONDER_CONTRIBS}/${MAX_DAILY_WONDER_CONTRIBS}），明日继续共建`, "wonder_daily_cap");
    }
    if (user.gamePoints < WONDER_CONTRIBUTE_COST) {
      throw httpError(`积分不足，每次共建投料需 ${WONDER_CONTRIBUTE_COST} 积分`, "insufficient_points");
    }
    user.gamePoints -= WONDER_CONTRIBUTE_COST;
    daily.wonderContribCount = Number(daily.wonderContribCount || 0) + 1;
    const ww = ensureWeeklyWonder(weekKey);
    ww.totalContributed = Number(ww.totalContributed || 0) + WONDER_CONTRIBUTE_COST;
    ww.contributors[String(userKey)] = Number(ww.contributors[String(userKey)] || 0) + WONDER_CONTRIBUTE_COST;

    const cids = Object.keys(user.bunker.crew);
    const cid = cids[Math.floor(Math.random() * cids.length)];
    let shardName = "";
    if (cid && user.bunker.crew[cid] && Math.random() < 0.4) {
      user.bunker.crew[cid].shards = Number(user.bunker.crew[cid].shards || 0) + 1;
      shardName = CREW_CATALOG.find((c) => c.id === cid)?.name || "小马";
    }
    addSeasonXp(user, 15);
    persist();
    return {
      contributed: WONDER_CONTRIBUTE_COST,
      shardName,
      engagement: getView(userKey, displayName, now, stationTokens),
    };
  }

  function claimWonderTier(userKey, tier, stationTokens = 0, displayName = "", now = new Date()) {
    const tDef = WONDER_TIERS.find((t) => t.tier === Number(tier));
    if (!tDef) throw httpError("未知奇观阶段", "unknown_wonder_tier");
    const day = shanghaiDayKey(now);
    const weekKey = shanghaiWeekKey(now);
    const user = ensureUser(userKey, displayName, now.getTime());
    const daily = ensureDaily(user, day);
    const extraCtx = buildExtraCtx(userKey, daily, weekKey, stationTokens);
    if (extraCtx.wonderProgress < tDef.target) {
      throw httpError("全站奇观共建进度尚未达到该阶段", "wonder_locked");
    }
    if (extraCtx.myWonderContributed < tDef.minContrib) {
      throw httpError(`需个人累计投料满 ${tDef.minContrib} 才可领取该阶段奇观宝箱（当前 ${extraCtx.myWonderContributed}）`, "wonder_contrib_locked");
    }
    const claimed = Array.isArray(user.bunker.claimedWonderTiers[weekKey]) ? user.bunker.claimedWonderTiers[weekKey] : [];
    if (claimed.includes(tDef.tier)) {
      return { claimed: false, alreadyClaimed: true, engagement: getView(userKey, displayName, now, stationTokens) };
    }
    claimed.push(tDef.tier);
    user.bunker.claimedWonderTiers[weekKey] = claimed;
    addPoints(user, tDef.points);
    user.bunker.gacha.tickets += tDef.tickets;
    user.bunker.starCores += tDef.starCores;
    user.bunker.totalStarCoresEarned += tDef.starCores;
    addSeasonXp(user, 55);
    persist();
    return {
      claimed: true,
      tier: tDef.tier,
      rewardSummary: tDef.rewardSummary,
      engagement: getView(userKey, displayName, now, stationTokens),
    };
  }

  return {
    getView,
    checkin,
    unlockFloor,
    upgradeFloor,
    upgradeTech,
    collectIdleYield,
    handleBunkerEvent,
    startExpedition,
    claimExpedition,
    claimSeasonReward,
    claimAchievement,
    ascendBunker,
    upgradeRelic,
    recruitCrew,
    assignCrew,
    starUpCrew,
    equipChip,
    upgradeChip,
    forgeChip,
    rollGacha,
    greetAiVip,
    giftAiVip,
    setAdvisorVip,
    startStressTest,
    brewAlchemy,
    getNeighborBunker,
    helpNeighbor,
    contributeWonder,
    claimWonderTier,
    claimStationMilestone,
    giveKudos,
    submitPractice,
    claimBossEgg,
    unlockOrEquipDecor,
  };
}
