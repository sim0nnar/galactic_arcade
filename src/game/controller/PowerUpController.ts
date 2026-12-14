import type { Enemy, Player, PowerUp, PowerUpType } from "../model/types";
import {
  MAX_LIVES,
  POWER_UP_DROP_CHANCE,
  POWER_UP_DURATION_MS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "../utils/constants";
import { clamp, type Rng } from "../utils/math";

let nextPowerUpId = 1;
const SIZE = 24;

/** Mejoras que sueltan los enemigos (HU-08). */
export class PowerUpController {
  static create(type: PowerUpType, centerX: number, centerY: number): PowerUp {
    return {
      id: nextPowerUpId++,
      type,
      x: clamp(centerX - SIZE / 2, 0, WORLD_WIDTH - SIZE),
      y: centerY - SIZE / 2,
      width: SIZE,
      height: SIZE,
      vy: 115,
      active: true,
    };
  }

  static maybeDrop(enemy: Enemy, rng: Rng): PowerUp | null {
    if (rng() >= POWER_UP_DROP_CHANCE) return null;
    const roll = rng();
    let type: PowerUpType = "TRIPLE";
    if (roll > 0.38) type = "RAPID";
    if (roll > 0.7) type = "SHIELD";
    if (roll > 0.9) type = "LIFE";
    return PowerUpController.create(type, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
  }

  static update(powerUps: PowerUp[], dtSec: number): void {
    for (const p of powerUps) {
      p.y += p.vy * dtSec;
      if (p.y > WORLD_HEIGHT) p.active = false;
    }
  }

  static apply(player: Player, type: PowerUpType): void {
    switch (type) {
      case "TRIPLE":
        player.tripleMs = POWER_UP_DURATION_MS;
        break;
      case "RAPID":
        player.rapidMs = POWER_UP_DURATION_MS;
        break;
      case "SHIELD":
        player.shieldMs = POWER_UP_DURATION_MS;
        break;
      case "LIFE":
        player.lives = Math.min(MAX_LIVES, player.lives + 1);
        break;
    }
  }
}