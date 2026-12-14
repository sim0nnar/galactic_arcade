// Modelos de datos del videojuego (HU-01). Solo datos: sin lógica ni dibujo.

export const GameStatus = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
} as const;
export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type EnemyType = "BASIC" | "FAST" | "TANK" | "SWEEPER" | "CHASER";
export type PowerUpType = "TRIPLE" | "RAPID" | "SHIELD" | "LIFE";
export type BulletSpeed = "slow" | "normal" | "fast";

export interface Player extends Rect {
  speed: number;
  lives: number;
  /** Energía de 0 a 100. Al llenarse permite lanzar la bomba. */
  energy: number;
  invulnerableMs: number;
  fireCooldownMs: number;
  tripleMs: number;
  rapidMs: number;
  shieldMs: number;
}

export interface Bullet extends Rect {
  id: number;
  vx: number;
  vy: number;
  damage: number;
  active: boolean;
  fromEnemy: boolean;
}

export interface Enemy extends Rect {
  id: number;
  type: EnemyType;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  points: number;
  vx: number;
  age: number;
  fireTimerMs: number;
  anchorY: number;
  hitFlashMs: number;
  active: boolean;
}

export interface Boss extends Rect {
  tier: number;
  name: string;
  maxHp: number;
  hp: number;
  speed: number;
  dir: 1 | -1;
  phase: 1 | 2 | 3;
  attackTimerMs: number;
  attackCount: number;
  entering: boolean;
  hitFlashMs: number;
}

export interface PowerUp extends Rect {
  id: number;
  type: PowerUpType;
  vy: number;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
  size: number;
  color: string;
}

export interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
}

export interface Score {
  current: number;
  record: number;
}

/** Estado centralizado de una partida (HU-01 T03). */
export interface GameState {
  status: GameStatus;
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  enemyBullets: Bullet[];
  powerUps: PowerUp[];
  particles: Particle[];
  stars: Star[];
  boss: Boss | null;
  bossPending: boolean;
  bossWarningMs: number;
  levelBannerMs: number;
  score: Score;
  level: number;
  killsInLevel: number;
  enemiesKilled: number;
  elapsedMs: number;
  spawnTimerMs: number;
  shakeMs: number;
}

/** Resultado guardado de una partida (HU-12 T02). */
export interface GameRecord {
  date: string;
  score: number;
  level: number;
  enemiesKilled: number;
  durationSec: number;
  result: "VICTORY" | "GAME_OVER";
}

export interface GameStats {
  gamesPlayed: number;
  bestScore: number;
  maxLevel: number;
}

export interface GameSettings {
  music: boolean;
  sfx: boolean;
  autoFire: boolean;
  bulletSpeed: BulletSpeed;
}

export interface GameInput {
  moveDir: -1 | 0 | 1;
  targetX: number | null;
  firing: boolean;
}

export type GameEvent =
  | "shoot"
  | "hit"
  | "explosion"
  | "playerHit"
  | "powerUp"
  | "special"
  | "bossWarning"
  | "bossDefeated"
  | "levelUp"
  | "gameOver"
  | "victory";

/** Datos que la interfaz necesita mostrar; se compara para redibujar solo si cambia. */
export interface HudSnapshot {
  status: GameStatus;
  lives: number;
  score: number;
  record: number;
  level: number;
  energy: number;
  kills: number;
  killsTarget: number;
  enemiesKilled: number;
  durationSec: number;
  powerUps: { type: PowerUpType; secs: number }[];
  boss: { name: string; hp: number; maxHp: number; phase: number } | null;
  banner: string | null;
}