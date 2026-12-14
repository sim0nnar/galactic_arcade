import type { Enemy, EnemyType } from "../model/types";
import { WORLD_WIDTH } from "../utils/constants";
import type { Rng } from "../utils/math";

interface EnemySpec {
  width: number;
  height: number;
  hp: number;
  speed: number;
  damage: number;
  points: number;
}

/** Características de cada tipo de enemigo (HU-06 T01, T02; HU-05 T02). */
export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  BASIC: { width: 34, height: 30, hp: 1, speed: 95, damage: 1, points: 10 },
  FAST: { width: 28, height: 32, hp: 1, speed: 190, damage: 1, points: 20 },
  SWEEPER: { width: 40, height: 26, hp: 2, speed: 120, damage: 1, points: 30 },
  CHASER: { width: 32, height: 32, hp: 2, speed: 125, damage: 2, points: 40 },
  TANK: { width: 48, height: 44, hp: 4, speed: 55, damage: 2, points: 50 },
};

let nextEnemyId = 1;
const MARGIN = 8;

/** Centraliza la creación de enemigos (HU-06 T08). */
export class EnemyFactory {
  static create(type: EnemyType, speedMultiplier: number, rng: Rng): Enemy {
    const spec = ENEMY_SPECS[type];
    // Siempre nace dentro de los límites horizontales del escenario.
    const x = MARGIN + rng() * (WORLD_WIDTH - spec.width - MARGIN * 2);
    const speed = spec.speed * speedMultiplier;
    const dir = rng() < 0.5 ? -1 : 1;
    let vx = 0;
    if (type === "FAST") vx = dir * speed * 0.65;
    if (type === "SWEEPER") vx = dir * speed;
    return {
      id: nextEnemyId++,
      type,
      x,
      y: -spec.height,
      width: spec.width,
      height: spec.height,
      hp: spec.hp,
      maxHp: spec.hp,
      speed,
      damage: spec.damage,
      points: spec.points,
      vx,
      age: 0,
      fireTimerMs: 900 + rng() * 900,
      anchorY: 70 + rng() * 170,
      hitFlashMs: 0,
      active: true,
    };
  }
}