import type { EnemyType } from "../model/types";
import type { Rng } from "../utils/math";

export interface LevelConfig {
  level: number;
  killsToAdvance: number;
  spawnIntervalMs: number;
  speedMultiplier: number;
  /** Peso de aparición de cada tipo de enemigo. */
  weights: [EnemyType, number][];
  /** Nivel de jefe que aparece al terminar la oleada; 0 si no hay. */
  bossTier: number;
}

/** Reglas de cada nivel: la dificultad sube de forma progresiva (HU-07). */
export const LEVELS: LevelConfig[] = [
  {
    level: 1,
    killsToAdvance: 12,
    spawnIntervalMs: 1100,
    speedMultiplier: 1,
    weights: [
      ["BASIC", 70],
      ["FAST", 30],
    ],
    bossTier: 0,
  },
  {
    level: 2,
    killsToAdvance: 16,
    spawnIntervalMs: 950,
    speedMultiplier: 1.12,
    weights: [
      ["BASIC", 45],
      ["FAST", 30],
      ["SWEEPER", 25],
    ],
    bossTier: 0,
  },
  {
    level: 3,
    killsToAdvance: 18,
    spawnIntervalMs: 850,
    speedMultiplier: 1.22,
    weights: [
      ["BASIC", 35],
      ["FAST", 25],
      ["SWEEPER", 20],
      ["TANK", 20],
    ],
    bossTier: 1,
  },
  {
    level: 4,
    killsToAdvance: 22,
    spawnIntervalMs: 760,
    speedMultiplier: 1.35,
    weights: [
      ["BASIC", 25],
      ["FAST", 25],
      ["SWEEPER", 20],
      ["TANK", 15],
      ["CHASER", 15],
    ],
    bossTier: 0,
  },
  {
    level: 5,
    killsToAdvance: 24,
    spawnIntervalMs: 680,
    speedMultiplier: 1.48,
    weights: [
      ["BASIC", 20],
      ["FAST", 25],
      ["SWEEPER", 20],
      ["TANK", 15],
      ["CHASER", 20],
    ],
    bossTier: 2,
  },
];

export const MAX_LEVEL = LEVELS.length;

export class LevelController {
  static get(level: number): LevelConfig {
    const config = LEVELS[Math.min(Math.max(level, 1), MAX_LEVEL) - 1];
    if (!config) throw new Error(`Nivel desconocido: ${level}`);
    return config;
  }

  /** Elige un tipo de enemigo al azar según los pesos del nivel (HU-06 T09). */
  static pickEnemyType(config: LevelConfig, rng: Rng): EnemyType {
    let total = 0;
    for (const [, weight] of config.weights) total += weight;
    let roll = rng() * total;
    for (const [type, weight] of config.weights) {
      roll -= weight;
      if (roll < 0) return type;
    }
    return "BASIC";
  }
}