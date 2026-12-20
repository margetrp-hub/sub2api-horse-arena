export type RankingPeriod = "today" | "week" | "month";
export type GatewayMode = "sub2api-embedded" | "sub2api" | "newapi" | "demo";
export type FloorId =
  | "surface"
  | "b1"
  | "b2"
  | "b3"
  | "b4"
  | "b5"
  | "b6"
  | "b7"
  | "b8"
  | "b9"
  | "b10";
export type UndergroundFloorId = Exclude<FloorId, "surface">;
export type BunkerEventKind = "steam_vent" | "feed_coffee" | "mine_crystal" | "pet_cat";
export type Rarity = "R" | "SR" | "SSR";

export interface FloorMilestoneInfo {
  targetLevel: number;
  levelsLeft: number;
  nextMult: number;
}

export interface BunkerFloorState {
  id: FloorId;
  code: string;
  name: string;
  subtitle: string;
  roomTheme: "b1" | "b2" | "b3" | "deep";
  tint: string;
  unlocked: boolean;
  level: number;
  maxLevel: number;
  milestoneMult?: number;
  nextMilestone?: FloorMilestoneInfo | null;
  unlockCost: number;
  discountedUnlockCost: number;
  upgradeCosts: number[];
  tierNames: string[];
  tierName: string;
  yieldPerLevel: number;
  nextUpgradeCost: number | null;
  crewSlots: number;
  chipSlots: number;
  assignedCrewIds: string[];
  equippedChipIds: string[];
  effectiveYield: number;
}

export interface CrewDef {
  id: string;
  name: string;
  role: string;
  rarity: Rarity;
  spriteRow: 0 | 1 | 2;
  specialtyFloor: UndergroundFloorId;
  specialtyBonus: number;
  recruitCost: number;
  trait: string;
}

export interface CrewMemberState extends CrewDef {
  owned: boolean;
  stars: number;
  shards: number;
  nextStarShards: number | null;
  assignedFloor: UndergroundFloorId | "";
  resonating: boolean;
  powerPct: number;
  onExpedition?: boolean;
}

export interface ChipDef {
  id: string;
  name: string;
  rarity: Rarity;
  effectLabel: string;
  floorPct: number;
  globalPct: number;
  offlineHoursBonus: number;
  eventPointsBonus: number;
  overclockBonus: number;
  vipBonusPct: number;
  crewResonancePct: number;
}

export interface ChipOwnedState extends ChipDef {
  owned: boolean;
  count: number;
  level: number;
  maxLevel: number;
  upgradeCost: number | null;
  equippedOn: Array<{ floorId: UndergroundFloorId; slotIndex: number }>;
}

export interface TechDef {
  id: string;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costMult: number;
  perLevelLabel: string;
}

export interface TechNodeState extends TechDef {
  level: number;
  nextCost: number | null;
  currentEffect: string;
}

export interface RelicDef {
  id: string;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  perLevelLabel: string;
}

export interface RelicNodeState extends RelicDef {
  level: number;
  nextCost: number | null;
  currentEffect: string;
}

export interface PrestigeState {
  era: number;
  eraTitle: string;
  starCores: number;
  totalStarCoresEarned: number;
  starCoreBonusPct: number;
  canAscend: boolean;
  reqProsperity: number;
  reqUnderground: number;
  ascendRewardCores: number;
  critChancePct: number;
  relics: RelicNodeState[];
}

export interface StreakState {
  current: number;
  best: number;
  totalCheckins: number;
  lastDay: string;
  monthlyMedals: number;
  nextMilestoneDay: number;
}

export interface SeasonRewardState {
  level: number;
  points: number;
  tickets: number;
  invites: number;
  starCores: number;
  summary: string;
  unlocked: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface SeasonPassState {
  monthKey: string;
  xp: number;
  level: number;
  maxLevel: number;
  xpPerLevel: number;
  currentLevelXp: number;
  completedSeasons: number;
  claimableCount: number;
  rewards: SeasonRewardState[];
}

export interface ExpeditionCatalogItem {
  id: string;
  name: string;
  durationSec: number;
  durationLabel: string;
  effectiveDurationSec: number;
  points: number;
  effectivePoints: number;
  seasonXp: number;
  tickets: number;
  invites: number;
  starCores: number;
  shardChance: number;
  ticketChance: number;
  grantChip: boolean;
  summary: string;
  flavor: string;
}

export interface ActiveExpeditionState {
  id: string;
  missionId: string;
  missionName: string;
  crewId: string;
  crewName: string;
  startedAt: number;
  endsAt: number;
  remainingSec: number;
  ready: boolean;
}

export interface ExpeditionsState {
  maxSlots: number;
  active: ActiveExpeditionState[];
  readyCount: number;
  catalog: ExpeditionCatalogItem[];
}

export interface AchievementItemState {
  id: string;
  category: string;
  name: string;
  desc: string;
  metric: string;
  target: number;
  points: number;
  tickets: number;
  starCores: number;
  progress: number;
  rawProgress: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface AchievementsState {
  list: AchievementItemState[];
  claimedCount: number;
  totalCount: number;
  claimableCount: number;
}

export interface AiVipDef {
  id: string;
  name: string;
  title: string;
  spriteIndex: number;
  accentColor: string;
  quote: string;
  rewardPoints: number;
  rewardSummary: string;
}

export interface AiVipState extends AiVipDef {
  metCount: number;
  met: boolean;
}

export interface GachaRewardItem {
  kind: "crew" | "shard" | "chip" | "invite" | "points";
  id: string;
  name: string;
  rarity: Rarity;
  detail: string;
  isNew?: boolean;
}

export interface GachaState {
  tickets: number;
  singleCost: number;
  tenCost: number;
  totalRolls: number;
  pitySr: number;
  pitySsr: number;
}

export interface OverclockState {
  personalTokens: number;
  tierIndex: number;
  badgeTitle: string;
  multiplier: number;
  chipBonus: number;
  totalMultiplier: number;
  nextTierTokens: number | null;
  nextBadgeTitle: string | null;
  progressPct: number;
}

export interface StationMilestoneState {
  id: string;
  label: string;
  targetTokens: number;
  rewardSummary: string;
  reached: boolean;
  claimed: boolean;
}

export interface CodexSummary {
  crewCollected: number;
  crewTotal: number;
  chipsCollected: number;
  chipsTotal: number;
  vipsMet: number;
  vipsTotal: number;
  permanentBonusPct: number;
  achievementBonusPct?: number;
  medalBonusPct?: number;
  starCoreBonusPct?: number;
}

export interface BunkerLeaderboardRow {
  rank: number;
  userId: number | string;
  name: string;
  deepestCode: string;
  totalLevel: number;
  prosperity: number;
  era?: number;
  self?: boolean;
}

export interface BunkerOverview {
  floors: BunkerFloorState[];
  unlockedCount: number;
  totalFloors: number;
  totalLevel: number;
  deepestCode: string;
  prosperity: number;
  baseHourlyYield: number;
  hourlyYield: number;
  offlineCapHours: number;
  pendingCollect: number;
  vipInvites: number;
  activeVipBuffUntil: number;
  activeVipBuffPct: number;
  overclockChipBonus: number;
  crew: CrewMemberState[];
  chips: ChipOwnedState[];
  tech: TechNodeState[];
  vips: AiVipState[];
  gacha: GachaState;
  codex: CodexSummary;
  claimedMilestones: string[];
  leaderboard: BunkerLeaderboardRow[];
  prestige: PrestigeState;
  streak: StreakState;
  season: SeasonPassState;
  expeditions: ExpeditionsState;
  achievements: AchievementsState;
}

export interface QuestItem {
  key: string;
  label: string;
  description: string;
  rewardPoints: number;
  done: boolean;
}

export interface BunkerPlayer {
  rank: number;
  userId?: number | string;
  name: string;
  tokens: number;
  requests: number;
  title: string;
  self: boolean;
}

export interface BunkerRankingSnapshot {
  period: RankingPeriod;
  source: GatewayMode;
  live: boolean;
  totalTokens: number;
  personalTokens: number;
  activeUsers: number;
  top10ThresholdTokens: number;
  generatedAt: string;
  players: BunkerPlayer[];
}

export interface GatewayCapabilities {
  contractVersion: string;
  mode: GatewayMode;
  live: boolean;
  apiBase: string;
  features: {
    ranking: boolean;
    currentUser: boolean;
    points: boolean;
    engagement: boolean;
    bunker: boolean;
    lottery: boolean;
  };
}

export interface BunkerAppData {
  day: string;
  weekKey: string;
  points: number;
  pointsLabel: string;
  quests: QuestItem[];
  completedQuestCount: number;
  totalQuestCount: number;
  kudosGivenToday: boolean;
  stationKudos: Record<string, number>;
  eventsHandledToday: number;
  maxDailyEvents: number;
  bunker: BunkerOverview;
}
