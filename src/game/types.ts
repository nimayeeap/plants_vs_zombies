export type LaneIndex = 0 | 1 | 2 | 3 | 4;
export type PlantType =
  | 'peashooter'
  | 'sunflower'
  | 'wallnut'
  | 'snowpea'
  | 'cherrybomb'
  | 'repeater'
  | 'tallnut'
  | 'potatomine'
  | 'spikeweed'
  | 'firepea'
  | 'cabbage'
  | 'magnetshroom';
export type GameState = 'menu' | 'playing' | 'paused' | 'gameover';
export type ZombieType = 'normal' | 'cone' | 'bucket' | 'flag' | 'runner' | 'shield' | 'tiny' | 'brute';

export interface Plant {
  id: string;
  type: PlantType;
  lane: LaneIndex;
  col: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  shootCooldown: number;
  damage: number;
  slow: boolean;
  sunProduction: number;
  sunTimer: number;
  sunCooldown: number;
  isExploding: boolean;
  explodeTimer: number;
}

export interface Zombie {
  id: string;
  lane: LaneIndex;
  x: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackTimer: number;
  attackCooldown: number;
  slowed: boolean;
  slowTimer: number;
  type: ZombieType;
  dying: boolean;
}

export interface Projectile {
  id: string;
  lane: LaneIndex;
  x: number;
  speed: number;
  damage: number;
  slow: boolean;
  isExploding: boolean;
  kind?: 'pea' | 'fire' | 'cabbage';
}

export interface Sun {
  id: string;
  x: number;
  y: number;
  targetY: number;
  collected: boolean;
  expiring: boolean;
  expireTimer: number;
  opacity: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface ScreenShake {
  intensity: number;
  duration: number;
  elapsed: number;
}

export interface GameData {
  state: GameState;
  plants: Plant[];
  zombies: Zombie[];
  projectiles: Projectile[];
  suns: Sun[];
  particles: Particle[];
  shake: ScreenShake;
  sunCount: number;
  score: number;
  wave: number;
  zombiesKilled: number;
  waveTimer: number;
  waveZombiesRemaining: number;
  waveZombiesTotal: number;
  selectedPlant: PlantType | null;
  shovelMode: boolean;
  gameTime: number;
  lawnMowers: boolean[];
  highScores: number[];
}

export const PLANT_DEFS: Record<PlantType, {
  name: string;
  cost: number;
  hp: number;
  cooldown: number;
  damage: number;
  color: string;
  emoji: string;
  description: string;
}> = {
  peashooter: {
    name: 'Peashooter',
    cost: 100,
    hp: 100,
    cooldown: 1400,
    damage: 20,
    color: '#4ade80',
    emoji: '🌿',
    description: 'Reliable lane shooter',
  },
  sunflower: {
    name: 'Sunflower',
    cost: 50,
    hp: 80,
    cooldown: 10000,
    damage: 0,
    color: '#facc15',
    emoji: '🌻',
    description: 'Produces extra sun',
  },
  wallnut: {
    name: 'Wall-nut',
    cost: 50,
    hp: 400,
    cooldown: 15000,
    damage: 0,
    color: '#a16207',
    emoji: '🥜',
    description: 'Cheap blocker',
  },
  snowpea: {
    name: 'Snow Pea',
    cost: 175,
    hp: 100,
    cooldown: 1400,
    damage: 20,
    color: '#67e8f9',
    emoji: '❄️',
    description: 'Shots slow zombies',
  },
  cherrybomb: {
    name: 'Cherry Bomb',
    cost: 150,
    hp: 100,
    cooldown: 35000,
    damage: 200,
    color: '#ef4444',
    emoji: '💣',
    description: 'Explodes in an area',
  },
  repeater: {
    name: 'Repeater',
    cost: 200,
    hp: 100,
    cooldown: 1000,
    damage: 20,
    color: '#22c55e',
    emoji: '🌿🌿',
    description: 'Fires two shots',
  },
  tallnut: {
    name: 'Tall-nut',
    cost: 125,
    hp: 800,
    cooldown: 25000,
    damage: 0,
    color: '#a16207',
    emoji: '🧱',
    description: 'Huge defensive wall',
  },
  potatomine: {
    name: 'Potato Mine',
    cost: 25,
    hp: 100,
    cooldown: 20000,
    damage: 180,
    color: '#d4a574',
    emoji: '🥔',
    description: 'Explodes on contact',
  },
  spikeweed: {
    name: 'Spikeweed',
    cost: 100,
    hp: 250,
    cooldown: 0,
    damage: 10,
    color: '#65a30d',
    emoji: '🌵',
    description: 'Hurts zombies on contact',
  },
  firepea: {
    name: 'Fire Pea',
    cost: 225,
    hp: 100,
    cooldown: 1200,
    damage: 35,
    color: '#f97316',
    emoji: '🔥',
    description: 'Heavy damage peas',
  },
  cabbage: {
    name: 'Cabbage-pult',
    cost: 125,
    hp: 100,
    cooldown: 1800,
    damage: 28,
    color: '#84cc16',
    emoji: '🥬',
    description: 'Lobs heavy cabbages',
  },
  magnetshroom: {
    name: 'Magnet-shroom',
    cost: 150,
    hp: 90,
    cooldown: 6000,
    damage: 0,
    color: '#a855f7',
    emoji: '🧲',
    description: 'Strips metal gear',
  },
};

export const LANE_COUNT = 5;
export const COLS = 9;
export const GAME_WIDTH = 1260;
export const GAME_HEIGHT = 700;
export const CELL_W = 140;
export const CELL_H = 140;
export const GRID_LEFT = 56;
export const GRID_TOP = 0;
export const SUN_FALL_INTERVAL = 5000;
export const STARTING_SUN = 150;
