import type { BulletSpeed, GameSettings } from "../model/types";

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 720;

export const PLAYER_LIVES = 3;
export const MAX_LIVES = 5;
export const PLAYER_SPEED = 330;
export const INVULNERABLE_MS = 1500;
export const SHIELD_BREAK_INVULNERABLE_MS = 600;

export const FIRE_COOLDOWN_MS = 240;
export const RAPID_FIRE_COOLDOWN_MS = 110;
export const BULLET_SPEEDS: Record<BulletSpeed, number> = { slow: 420, normal: 600, fast: 820 };

export const POWER_UP_DURATION_MS = 10000;
export const POWER_UP_DROP_CHANCE = 0.14;

export const ENERGY_PER_KILL = 8;
export const ENERGY_MAX = 100;
export const SPECIAL_ENEMY_DAMAGE = 3;
export const SPECIAL_BOSS_DAMAGE = 15;

export const BOSS_WARNING_MS = 2500;
export const LEVEL_BANNER_MS = 2200;

export const DEFAULT_SETTINGS: GameSettings = {
  music: true,
  sfx: true,
  autoFire: true,
  bulletSpeed: "normal",
};