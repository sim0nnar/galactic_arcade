import type { GameInput, Player } from "../model/types";
import {
  PLAYER_LIVES,
  PLAYER_SPEED,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "../utils/constants";
import { clamp } from "../utils/math";

/** Controla el movimiento de la nave y la mantiene dentro del área de juego. */
export class PlayerController {
  static create(): Player {
    const width = 40;
    const height = 40;
    return {
      x: WORLD_WIDTH / 2 - width / 2,
      y: WORLD_HEIGHT - height - 36,
      width,
      height,
      speed: PLAYER_SPEED,
      lives: PLAYER_LIVES,
      energy: 0,
      invulnerableMs: 0,
      fireCooldownMs: 0,
      tripleMs: 0,
      rapidMs: 0,
      shieldMs: 0,
    };
  }

  static update(player: Player, input: GameInput, dtSec: number): void {
    if (input.targetX !== null) {
      const dx = input.targetX - (player.x + player.width / 2);
      const maxStep = player.speed * 1.8 * dtSec;
      player.x += clamp(dx, -maxStep, maxStep);
    } else {
      player.x += input.moveDir * player.speed * dtSec;
    }
    player.x = clamp(player.x, 0, WORLD_WIDTH - player.width);

    const dtMs = dtSec * 1000;
    player.invulnerableMs = Math.max(0, player.invulnerableMs - dtMs);
    player.fireCooldownMs = Math.max(0, player.fireCooldownMs - dtMs);
    player.tripleMs = Math.max(0, player.tripleMs - dtMs);
    player.rapidMs = Math.max(0, player.rapidMs - dtMs);
    player.shieldMs = Math.max(0, player.shieldMs - dtMs);
  }
}