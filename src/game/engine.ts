import {
  GameData, Plant, Zombie,
  PlantType, LaneIndex, ZombieType, PLANT_DEFS, LANE_COUNT, COLS,
  CELL_W, CELL_H, GRID_LEFT, SUN_FALL_INTERVAL, STARTING_SUN,
} from './types';
import { uid, rand, randInt, dist } from './utils';

const GAME_WIDTH = 1260;
const GAME_HEIGHT = 700;

export function createGame(): GameData {
  return {
    state: 'menu',
    plants: [],
    zombies: [],
    projectiles: [],
    suns: [],
    particles: [],
    shake: { intensity: 0, duration: 0, elapsed: 0 },
    sunCount: STARTING_SUN,
    score: 0,
    wave: 0,
    zombiesKilled: 0,
    waveTimer: 0,
    waveZombiesRemaining: 0,
    waveZombiesTotal: 0,
    selectedPlant: null,
    shovelMode: false,
    gameTime: 0,
    lawnMowers: [true, true, true, true, true],
    highScores: loadHighScores(),
  };
}

function loadHighScores(): number[] {
  try {
    const s = localStorage.getItem('pvz_highscores');
    return s ? JSON.parse(s) : [];
  } catch { return []; }
}

function saveHighScores(scores: number[]): void {
  localStorage.setItem('pvz_highscores', JSON.stringify(scores));
}

function addHighScore(g: GameData): void {
  const scores = [...g.highScores, g.score].sort((a, b) => b - a).slice(0, 10);
  g.highScores = scores;
  saveHighScores(scores);
}

function colToX(col: number): number {
  return GRID_LEFT + col * CELL_W + CELL_W / 2;
}

function laneToY(lane: LaneIndex): number {
  return lane * CELL_H + CELL_H / 2;
}

function addParticle(g: GameData, x: number, y: number, count: number, color: string, size?: number): void {
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 180);
    g.particles.push({
      id: uid(),
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: rand(0.3, 0.8),
      maxLife: 0.8,
      color,
      size: size ?? rand(2, 5),
    });
  }
}

function addScreenShake(g: GameData, intensity: number, duration: number): void {
  g.shake.intensity = Math.max(g.shake.intensity, intensity);
  g.shake.duration = Math.max(g.shake.duration, duration);
  g.shake.elapsed = 0;
}

function spawnZombie(g: GameData, type: ZombieType, wave: number): void {
  const waveMult = 1 + (wave - 1) * 0.28;
  let hp = 100;
  let speed = rand(30, 45);
  let damage = 20;
  let attackCooldown = 800;
  const lane = randInt(0, LANE_COUNT - 1) as LaneIndex;

  switch (type) {
    case 'cone': hp = 200; speed = rand(28, 40); break;
    case 'bucket': hp = 500; speed = rand(22, 32); break;
    case 'flag': hp = 120; speed = rand(50, 65); break;
    case 'runner': hp = 85; speed = rand(80, 105); attackCooldown = 650; break;
    case 'shield': hp = 280; speed = rand(20, 28); damage = 24; break;
    case 'tiny': hp = 55; speed = rand(68, 90); damage = 12; break;
    case 'brute': hp = 800; speed = rand(16, 24); damage = 38; attackCooldown = 1100; break;
    default: hp = 100; speed = rand(30, 45);
  }

  hp = Math.round(hp * waveMult);

  g.zombies.push({
    id: uid(),
    lane,
    x: GAME_WIDTH + 40 + rand(0, 120 + wave * 15),
    hp,
    maxHp: hp,
    speed,
    damage,
    attackTimer: 0,
    attackCooldown,
    slowed: false,
    slowTimer: 0,
    type,
    dying: false,
  });

  g.waveZombiesRemaining--;
}

function spawnWave(g: GameData): void {
  g.wave++;
  const total = 3 + g.wave * 3;
  g.waveZombiesTotal = total;
  g.waveZombiesRemaining = total;

  for (let i = 0; i < total; i++) {
    const delay = i * rand(900, 2200);
    let type: ZombieType = 'normal';
    const r = Math.random();

    if (g.wave >= 7 && r < 0.08) type = 'brute';
    else if (g.wave >= 6 && r < 0.18) type = 'shield';
    else if (g.wave >= 5 && r < 0.26) type = 'bucket';
    else if (g.wave >= 4 && r < 0.38) type = 'runner';
    else if (g.wave >= 3 && r < 0.5) type = 'cone';
    else if (g.wave >= 2 && r < 0.62) type = 'flag';
    else if (g.wave >= 2 && r < 0.72) type = 'tiny';

    const spawnData = { time: delay, type };
    (g as { _pendingSpawns?: Array<{ time: number; type: ZombieType }> })._pendingSpawns ??= [];
    (g as { _pendingSpawns?: Array<{ time: number; type: ZombieType }> })._pendingSpawns!.push(spawnData);
  }
}

export function startGame(g: GameData): void {
  g.plants = [];
  g.zombies = [];
  g.projectiles = [];
  g.suns = [];
  g.particles = [];
  g.shake = { intensity: 0, duration: 0, elapsed: 0 };
  g.sunCount = STARTING_SUN;
  g.score = 0;
  g.wave = 0;
  g.zombiesKilled = 0;
  g.waveTimer = SUN_FALL_INTERVAL - 2000;
  g.waveZombiesRemaining = 0;
  g.waveZombiesTotal = 0;
  g.selectedPlant = null;
  g.shovelMode = false;
  g.gameTime = 0;
  g.lawnMowers = [true, true, true, true, true];
  (g as { _pendingSpawns?: Array<{ time: number; type: ZombieType }> })._pendingSpawns = [];
  g.state = 'playing';
  (g as { _firstWaveDelay?: number })._firstWaveDelay = 2500;
}

function removePlantAt(g: GameData, col: number, lane: LaneIndex): boolean {
  const index = g.plants.findIndex((p) => p.col === col && p.lane === lane);
  if (index === -1) return false;
  const plant = g.plants[index];
  addParticle(g, colToX(col), laneToY(lane), 10, PLANT_DEFS[plant.type].color);
  addScreenShake(g, 2, 0.08);
  g.plants.splice(index, 1);
  return true;
}

function tryPlacePlant(g: GameData, col: number, lane: LaneIndex): boolean {
  const plantType = g.selectedPlant;
  if (!plantType) return false;

  const def = PLANT_DEFS[plantType];
  if (g.sunCount < def.cost) return false;

  const exists = g.plants.find((p) => p.lane === lane && p.col === col);
  if (exists) return false;

  g.sunCount -= def.cost;
  g.plants.push({
    id: uid(),
    type: plantType,
    lane,
    col,
    hp: def.hp,
    maxHp: def.hp,
    shootTimer: 0,
    shootCooldown: def.cooldown,
    damage: def.damage,
    slow: plantType === 'snowpea',
    sunProduction: plantType === 'sunflower' ? 25 : 0,
    sunTimer: 0,
    sunCooldown: def.cooldown,
    isExploding: false,
    explodeTimer: 0,
  });

  addParticle(g, colToX(col), laneToY(lane), 8, '#fef3c7');
  addScreenShake(g, 3, 0.1);
  return true;
}

function fireProjectile(g: GameData, plant: Plant, laneOverride?: LaneIndex): void {
  if (plant.type === 'cherrybomb') {
    plant.isExploding = true;
    plant.explodeTimer = 0.6;
    addScreenShake(g, 12, 0.35);
    addParticle(g, colToX(plant.col), laneToY(plant.lane), 25, '#ef4444');
    addParticle(g, colToX(plant.col), laneToY(plant.lane), 15, '#fbbf24');

    for (const z of g.zombies) {
      if (z.dying) continue;
      const dx = Math.abs(z.x - colToX(plant.col));
      const dy = Math.abs(laneToY(z.lane) - laneToY(plant.lane));
      if (dx < CELL_W * 2.2 && dy < CELL_H * 2.0) {
        z.hp -= plant.damage;
        addParticle(g, z.x, laneToY(z.lane), 5, '#ef4444');
      }
    }
    plant.hp = 0;
    return;
  }

  const lane = laneOverride ?? plant.lane;
  const px = colToX(plant.col) + 20;
  const kind = plant.type === 'firepea' ? 'fire' : plant.type === 'cabbage' ? 'cabbage' : 'pea';
  g.projectiles.push({
    id: uid(),
    lane,
    x: px,
    speed: plant.type === 'cabbage' ? 220 : 280,
    damage: plant.damage,
    slow: plant.slow,
    isExploding: false,
    kind,
  });
}

function spawnSun(g: GameData, x: number, y: number, targetY: number): void {
  g.suns.push({
    id: uid(),
    x,
    y,
    targetY,
    collected: false,
    expiring: false,
    expireTimer: 8,
    opacity: 1,
  });
}

function addNaturalSun(g: GameData): void {
  const x = rand(GRID_LEFT, GRID_LEFT + COLS * CELL_W);
  const targetY = rand(0, LANE_COUNT * CELL_H);
  spawnSun(g, x, -20, targetY);
}

function damageZombie(g: GameData, z: Zombie, amount: number, color: string): void {
  z.hp -= amount;
  addParticle(g, z.x, laneToY(z.lane), 3, color, 3);
}

export function updateGame(g: GameData, dt: number): void {
  if (g.state !== 'playing') return;

  const delta = Math.min(dt, 0.1);
  g.gameTime += delta;

  if (g.shake.duration > 0) g.shake.elapsed += delta;

  const timed = g as {
    _firstWaveDelay?: number;
    _nextWaveDelay?: number;
    _pendingSpawns?: Array<{ time: number; type: ZombieType }>;
  };

  if (timed._firstWaveDelay !== undefined) {
    timed._firstWaveDelay -= delta * 1000;
    if (timed._firstWaveDelay <= 0) {
      timed._firstWaveDelay = undefined;
      spawnWave(g);
    }
  }

  const pending = timed._pendingSpawns || [];
  for (let i = pending.length - 1; i >= 0; i--) {
    pending[i].time -= delta * 1000;
    if (pending[i].time <= 0) {
      spawnZombie(g, pending[i].type, g.wave);
      pending.splice(i, 1);
    }
  }

  g.waveTimer += delta * 1000;
  if (g.waveTimer > SUN_FALL_INTERVAL) {
    g.waveTimer -= SUN_FALL_INTERVAL;
    addNaturalSun(g);
  }

  for (const s of g.suns) {
    if (s.collected) continue;
    s.y += (s.targetY - s.y) * 1.5 * delta;
    if (Math.abs(s.y - s.targetY) < 2) s.y = s.targetY;
    s.expireTimer -= delta;
    if (s.expireTimer < 3) s.opacity = 0.4 + 0.6 * (Math.sin(s.expireTimer * 6) * 0.5 + 0.5);
    if (s.expireTimer <= 0) s.collected = true;
  }
  g.suns = g.suns.filter((s) => !s.collected);

  for (const plant of g.plants) {
    if (plant.isExploding) {
      plant.explodeTimer -= delta;
      if (plant.explodeTimer <= 0) plant.hp = 0;
      continue;
    }
    if (plant.hp <= 0) continue;

    const hasTarget = g.zombies.some((z) => !z.dying && z.lane === plant.lane && z.x > colToX(plant.col) && z.x < GAME_WIDTH + 200);

    if (hasTarget && ['peashooter', 'snowpea', 'repeater', 'firepea', 'cabbage'].includes(plant.type)) {
      plant.shootTimer -= delta * 1000;
      if (plant.shootTimer <= 0) {
        plant.shootTimer = plant.shootCooldown;
        fireProjectile(g, plant);
        // Repeater: fire a second shot 150ms later via a staggered projectile
        if (plant.type === 'repeater') {
          const secondPea = {
            id: uid(),
            lane: plant.lane,
            x: colToX(plant.col) + 10,
            speed: 280,
            damage: plant.damage,
            slow: plant.slow,
            isExploding: false,
            kind: 'pea' as const,
          };
          // Insert slightly behind so it visually trails
          setTimeout(() => {
            if (plant.hp > 0 && g.state === 'playing') {
              g.projectiles.push(secondPea);
            }
          }, 150);
        }
      }
    }

    // Cherry Bomb: trigger explosion when any zombie is nearby (within 3 cells, any lane)
    if (plant.type === 'cherrybomb' && !plant.isExploding) {
      const zombieNearby = g.zombies.some((z) =>
        !z.dying &&
        z.x > colToX(plant.col) - CELL_W &&
        z.x < colToX(plant.col) + CELL_W * 3 &&
        Math.abs(z.lane - plant.lane) <= 2
      );
      if (zombieNearby) {
        fireProjectile(g, plant);
      }
    }

    if (plant.type === 'potatomine' && !plant.isExploding) {
      const zombieNearby = g.zombies.some((z) => !z.dying && z.lane === plant.lane && Math.abs(z.x - colToX(plant.col)) < CELL_W * 0.45);
      if (zombieNearby) {
        plant.isExploding = true;
        plant.explodeTimer = 0.4;
        addScreenShake(g, 10, 0.3);
        addParticle(g, colToX(plant.col), laneToY(plant.lane), 20, '#d4a574');
        addParticle(g, colToX(plant.col), laneToY(plant.lane), 12, '#fbbf24');
        for (const z of g.zombies) {
          if (!z.dying && z.lane === plant.lane && Math.abs(z.x - colToX(plant.col)) < CELL_W * 0.9) {
            damageZombie(g, z, plant.damage, '#ef4444');
          }
        }
        plant.hp = 0;
      }
    }

    if (plant.type === 'sunflower') {
      plant.sunTimer -= delta * 1000;
      if (plant.sunTimer <= 0) {
        plant.sunTimer = plant.sunCooldown;
        const sx = colToX(plant.col) + rand(-25, 25);
        const sy = laneToY(plant.lane) - 15;
        spawnSun(g, sx, sy, sy + rand(25, 55));
      }
    }

    if (plant.type === 'magnetshroom') {
      plant.shootTimer -= delta * 1000;
      if (plant.shootTimer <= 0) {
        const target = g.zombies.find((z) =>
          !z.dying &&
          ['bucket', 'shield'].includes(z.type) &&
          Math.abs(z.lane - plant.lane) <= 1 &&
          z.x > colToX(plant.col) &&
          z.x < colToX(plant.col) + CELL_W * 3
        );
        if (target) {
          plant.shootTimer = plant.shootCooldown;
          if (target.type === 'bucket') {
            target.type = 'normal';
            target.maxHp = Math.min(target.maxHp, 140);
            target.hp = Math.min(target.hp, target.maxHp);
          } else if (target.type === 'shield') {
            target.type = 'normal';
            target.maxHp = Math.min(target.maxHp, 120);
            target.hp = Math.min(target.hp, target.maxHp);
          }
          addParticle(g, target.x, laneToY(target.lane), 12, '#a855f7');
          addScreenShake(g, 4, 0.12);
        } else {
          // No target found — reset timer quickly so it keeps scanning
          plant.shootTimer = 500;
        }
      }
    }
  }

  for (const p of g.projectiles) {
    p.x += p.speed * delta;
    for (const z of g.zombies) {
      if (z.dying || z.lane !== p.lane) continue;
      if (Math.abs(p.x - z.x) < 25) {
        damageZombie(g, z, p.damage, p.kind === 'fire' ? '#fb923c' : p.slow ? '#67e8f9' : p.kind === 'cabbage' ? '#84cc16' : '#4ade80');
        if (p.slow) {
          z.slowed = true;
          z.slowTimer = 3;
        }
        p.x = 9999;
        break;
      }
    }
  }
  g.projectiles = g.projectiles.filter((p) => p.x < GAME_WIDTH + 100 && p.x > -100);

  for (const z of g.zombies) {
    if (z.dying) continue;

    if (z.slowed) {
      z.slowTimer -= delta;
      if (z.slowTimer <= 0) z.slowed = false;
    }

    const spike = g.plants.find((p) =>
      p.hp > 0 &&
      p.type === 'spikeweed' &&
      p.lane === z.lane &&
      Math.abs(z.x - colToX(p.col)) < CELL_W * 0.55
    );
    if (spike) {
      // ~60 DPS: damage * 60fps * delta
      damageZombie(g, z, spike.damage * 60 * delta, '#65a30d');
    }

    const blocked = g.plants.some((p) => p.hp > 0 && !p.isExploding && p.lane === z.lane && z.x > colToX(p.col) - 25 && z.x < colToX(p.col) + 25 && p.type !== 'spikeweed');

    if (blocked) {
      const plant = g.plants.find((p) => p.hp > 0 && !p.isExploding && p.lane === z.lane && z.x > colToX(p.col) - 25 && z.x < colToX(p.col) + 25 && p.type !== 'spikeweed');
      if (plant) {
        z.attackTimer -= delta * 1000;
        if (z.attackTimer <= 0) {
          z.attackTimer = z.attackCooldown;
          plant.hp -= z.damage;
          addParticle(g, colToX(plant.col), laneToY(plant.lane), 2, '#fbbf24', 2);
          if (plant.hp <= 0) {
            addParticle(g, colToX(plant.col), laneToY(plant.lane), 10, PLANT_DEFS[plant.type].color);
            addScreenShake(g, 4, 0.1);
          }
        }
      }
    } else {
      const typeMult = z.type === 'runner' ? 1.1 : z.type === 'brute' ? 0.85 : 1;
      const spd = (z.slowed ? z.speed * 0.4 : z.speed) * typeMult;
      z.x -= spd * delta;
    }
  }

  for (const z of g.zombies) {
    if (z.dying) continue;
    if (z.hp <= 0) {
      z.dying = true;
      g.score += z.type === 'brute' ? 500 : z.type === 'bucket' ? 300 : z.type === 'shield' ? 250 : z.type === 'cone' ? 200 : z.type === 'runner' ? 160 : z.type === 'tiny' ? 80 : 100;
      g.zombiesKilled++;
      addParticle(g, z.x, laneToY(z.lane), 8, '#6b7280');
      if (Math.random() < 0.15) spawnSun(g, z.x, laneToY(z.lane) - 10, laneToY(z.lane) + 5);
    }
  }

  g.zombies = g.zombies.filter((z) => !z.dying);
  g.plants = g.plants.filter((p) => p.hp > 0 || (p.isExploding && p.explodeTimer > 0));

  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (!g.lawnMowers[lane]) continue;
    const zombieInLane = g.zombies.find((z) => z.lane === lane && z.x < GRID_LEFT + 30);
    if (zombieInLane) {
      g.lawnMowers[lane] = false;
      for (const z of g.zombies) {
        if (z.lane === lane) {
          z.hp = 0;
          z.dying = true;
        }
      }
      addScreenShake(g, 8, 0.3);
      addParticle(g, GRID_LEFT + 20, laneToY(lane as LaneIndex), 15, '#fbbf24');
    }
  }

  for (const z of g.zombies) {
    if (z.x < GRID_LEFT - 10) {
      g.state = 'gameover';
      addHighScore(g);
      addScreenShake(g, 20, 0.6);
      return;
    }
  }

  if (g.waveZombiesRemaining <= 0 && g.zombies.length === 0 && timed._firstWaveDelay === undefined) {
    if (timed._nextWaveDelay === undefined) {
      timed._nextWaveDelay = 3000;
    } else {
      timed._nextWaveDelay -= delta * 1000;
      if (timed._nextWaveDelay <= 0) {
        timed._nextWaveDelay = undefined;
        spawnWave(g);
      }
    }
  }

  for (const p of g.particles) {
    p.x += p.vx * delta;
    p.y += p.vy * delta;
    p.vy += 200 * delta;
    p.life -= delta;
  }
  g.particles = g.particles.filter((p) => p.life > 0);

  if (g.shake.elapsed >= g.shake.duration) {
    g.shake.intensity = 0;
    g.shake.duration = 0;
    g.shake.elapsed = 0;
  }
}

export function clickGame(g: GameData, mx: number, my: number): void {
  if (g.state !== 'playing') return;

  for (const s of g.suns) {
    if (!s.collected && dist(mx, my, s.x, s.y) < 25) {
      s.collected = true;
      g.sunCount += 25;
      addParticle(g, s.x, s.y, 6, '#fef08a', 3);
      return;
    }
  }

  const col = Math.floor((mx - GRID_LEFT) / CELL_W);
  const lane = Math.floor(my / CELL_H) as LaneIndex;
  if (col < 0 || col >= COLS || lane < 0 || lane >= LANE_COUNT) return;

  if (g.shovelMode) {
    removePlantAt(g, col, lane);
    return;
  }

  if (!g.selectedPlant) return;
  tryPlacePlant(g, col, lane);
}

export function selectPlant(g: GameData, type: PlantType | null): void {
  g.selectedPlant = type;
  g.shovelMode = false;
}

export function toggleShovel(g: GameData): void {
  g.shovelMode = !g.shovelMode;
  if (g.shovelMode) g.selectedPlant = null;
}

export { GAME_WIDTH, GAME_HEIGHT, colToX, laneToY, addParticle, addScreenShake };
