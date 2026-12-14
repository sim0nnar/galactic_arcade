import type { Enemy, GameState } from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { clamp, type Rng } from "../utils/math";
import { BulletController } from "./BulletController";

/** Mueve cada enemigo según el patrón de su tipo (HU-06 T03–T06). */
export class EnemyController {
  static update(enemy: Enemy, state: GameState, dtSec: number, rng: Rng): void {
    enemy.age += dtSec;
    enemy.hitFlashMs = Math.max(0, enemy.hitFlashMs - dtSec * 1000);

    switch (enemy.type) {
      case "BASIC":
      case "TANK":
        // Movimiento vertical descendente.
        enemy.y += enemy.speed * dtSec;
        break;
      case "FAST":
        // Movimiento diagonal con rebote en los bordes.
        enemy.y += enemy.speed * dtSec;
        enemy.x += enemy.vx * dtSec;
        EnemyController.bounce(enemy);
        break;
      case "SWEEPER":
        // Baja hasta su franja y luego patrulla de izquierda a derecha disparando.
        if (enemy.y < enemy.anchorY) {
          enemy.y += enemy.speed * dtSec;
        } else {
          enemy.x += enemy.vx * dtSec;
          enemy.y += 14 * dtSec;
          EnemyController.bounce(enemy);
          enemy.fireTimerMs -= dtSec * 1000;
          if (enemy.fireTimerMs <= 0) {
            enemy.fireTimerMs = 1600 + rng() * 900;
            state.enemyBullets.push(
              BulletController.createEnemyBullet(
                enemy.x + enemy.width / 2,
                enemy.y + enemy.height,
                0,
                230,
              ),
            );
          }
        }
        break;
      case "CHASER": {
        // Perseguidor: ajusta su trayectoria hacia la nave mientras está por encima.
        enemy.y += enemy.speed * dtSec;
        const player = state.player;
        if (enemy.y + enemy.height < player.y) {
          const dx = player.x + player.width / 2 - (enemy.x + enemy.width / 2);
          const maxStep = 140 * dtSec;
          enemy.x += clamp(dx, -maxStep, maxStep);
        }
        break;
      }
    }

    enemy.x = clamp(enemy.x, 0, WORLD_WIDTH - enemy.width);
    if (enemy.y > WORLD_HEIGHT) enemy.active = false;
  }

  private static bounce(enemy: Enemy): void {
    if (enemy.x <= 0) enemy.vx = Math.abs(enemy.vx);
    if (enemy.x + enemy.width >= WORLD_WIDTH) enemy.vx = -Math.abs(enemy.vx);
  }
}