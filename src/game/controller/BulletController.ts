import type { Bullet, Player } from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";

let nextBulletId = 1;

/** Crea y mueve los proyectiles; retira los que salen del escenario (HU-02). */
export class BulletController {
  static createPlayerShots(player: Player, speed: number): Bullet[] {
    const cx = player.x + player.width / 2;
    const make = (offsetX: number, vx: number): Bullet => ({
      id: nextBulletId++,
      x: cx + offsetX - 2.5,
      y: player.y - 12,
      width: 5,
      height: 14,
      vx,
      vy: -speed,
      damage: 1,
      active: true,
      fromEnemy: false,
    });
    if (player.tripleMs > 0) {
      return [make(0, 0), make(-12, -speed * 0.18), make(12, speed * 0.18)];
    }
    return [make(0, 0)];
  }

  static createEnemyBullet(x: number, y: number, vx: number, vy: number): Bullet {
    return {
      id: nextBulletId++,
      x: x - 4,
      y: y - 4,
      width: 8,
      height: 8,
      vx,
      vy,
      damage: 1,
      active: true,
      fromEnemy: true,
    };
  }

  static update(bullets: Bullet[], dtSec: number): void {
    for (const b of bullets) {
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      if (
        b.y + b.height < 0 ||
        b.y > WORLD_HEIGHT ||
        b.x + b.width < 0 ||
        b.x > WORLD_WIDTH
      ) {
        b.active = false;
      }
    }
  }
}