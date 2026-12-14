import { BossController } from "../controller/BossController";
import { ENEMY_COLORS } from "../GameManager";
import {
  GameStatus,
  type Boss,
  type Enemy,
  type GameState,
  type Player,
  type PowerUpType,
} from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";

// Colores del lienzo: el canvas no puede leer las clases de estilo de la interfaz.
const PALETTE = {
  spaceTop: "#070418",
  spaceBottom: "#160a36",
  star: "#cfd8ff",
  ship: "#7df9ff",
  shipDark: "#1c6f8f",
  flame: "#ffb347",
  bullet: "#b6fff0",
  enemyBullet: "#ff4d6d",
  shield: "#69a8ff",
  bossHull: "#3b1d6e",
  bossEdge: "#ff5fb0",
  core: "#ffe14d",
};

export const POWER_UP_COLORS: Record<PowerUpType, string> = {
  TRIPLE: "#7df9ff",
  RAPID: "#ffe14d",
  SHIELD: "#69a8ff",
  LIFE: "#ff5fb0",
};
const POWER_UP_LETTERS: Record<PowerUpType, string> = { TRIPLE: "T", RAPID: "R", SHIELD: "E", LIFE: "+" };

/** Dibuja un fotograma completo de la partida en coordenadas del mundo (480×720). */
export function renderGame(ctx: CanvasRenderingContext2D, state: GameState, timeMs: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, PALETTE.spaceTop);
  gradient.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.save();
  if (state.shakeMs > 0) {
    const amount = Math.min(8, state.shakeMs / 40);
    ctx.translate(Math.sin(timeMs / 13) * amount, Math.cos(timeMs / 17) * amount);
  }

  // Fondo animado de estrellas.
  ctx.fillStyle = PALETTE.star;
  for (const star of state.stars) {
    ctx.globalAlpha = 0.25 + star.size / 3.2;
    ctx.fillRect(star.x, star.y, star.size, star.size * (1 + star.speed / 60));
  }
  ctx.globalAlpha = 1;

  if (state.status !== GameStatus.MENU) {
    for (const p of state.powerUps) drawPowerUp(ctx, p.type, p.x, p.y, p.width, timeMs);
    for (const enemy of state.enemies) drawEnemy(ctx, enemy, timeMs);
    if (state.boss) drawBoss(ctx, state.boss, timeMs);

    // Proyectiles del jugador con estela luminosa.
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    for (const b of state.bullets) {
      const trail = ctx.createLinearGradient(0, b.y, 0, b.y + b.height + 14);
      trail.addColorStop(0, "#ffffff");
      trail.addColorStop(0.4, PALETTE.bullet);
      trail.addColorStop(1, "rgba(125,249,255,0)");
      ctx.fillStyle = trail;
      ctx.fillRect(b.x, b.y, b.width, b.height + 14);
    }
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.fillStyle = PALETTE.enemyBullet;
    for (const b of state.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x + b.width / 2, b.y + b.height / 2, b.width / 2 + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    if (state.status !== GameStatus.GAME_OVER) drawPlayer(ctx, state.player, timeMs);
  }

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.lifeMs / p.maxLifeMs);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, timeMs: number): void {
  // Parpadeo mientras dura la protección tras recibir daño.
  if (player.invulnerableMs > 0 && Math.floor(timeMs / 90) % 2 === 0) return;
  const { x, y, width: w, height: h } = player;
  const cx = x + w / 2;

  const flame = 8 + Math.sin(timeMs / 45) * 4;
  ctx.fillStyle = PALETTE.flame;
  ctx.beginPath();
  ctx.moveTo(cx - 6, y + h - 4);
  ctx.lineTo(cx, y + h + flame);
  ctx.lineTo(cx + 6, y + h - 4);
  ctx.fill();

  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 12;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(cx, y + h - 9);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.shipDark;
  ctx.beginPath();
  ctx.moveTo(cx, y + 11);
  ctx.lineTo(cx + 6, y + h - 13);
  ctx.lineTo(cx - 6, y + h - 13);
  ctx.closePath();
  ctx.fill();

  if (player.shieldMs > 0) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.55 + Math.sin(timeMs / 120) * 0.25;
    ctx.beginPath();
    ctx.arc(cx, y + h / 2, w * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, timeMs: number): void {
  const { x, y, width: w, height: h } = enemy;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const color = enemy.hitFlashMs > 0 ? "#ffffff" : ENEMY_COLORS[enemy.type];
  ctx.fillStyle = color;
  ctx.shadowColor = ENEMY_COLORS[enemy.type];
  ctx.shadowBlur = 8;
  ctx.beginPath();

  switch (enemy.type) {
    case "BASIC": {
      const wing = Math.sin(timeMs / 140 + enemy.id) * 3;
      ctx.moveTo(x, y + 4 + wing);
      ctx.lineTo(x + w * 0.3, y);
      ctx.lineTo(x + w * 0.7, y);
      ctx.lineTo(x + w, y + 4 + wing);
      ctx.lineTo(x + w * 0.8, y + h);
      ctx.lineTo(cx, y + h * 0.7);
      ctx.lineTo(x + w * 0.2, y + h);
      break;
    }
    case "FAST":
      ctx.moveTo(x, y);
      ctx.lineTo(cx, y + h * 0.3);
      ctx.lineTo(x + w, y);
      ctx.lineTo(cx, y + h);
      break;
    case "SWEEPER":
      ctx.ellipse(cx, cy + 3, w / 2, h / 3, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + w * 0.26, cy);
      ctx.arc(cx, cy, w * 0.26, 0, Math.PI, true);
      break;
    case "CHASER":
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, cy);
      break;
    case "TANK": {
      const c = 10;
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + w - c, y);
      ctx.lineTo(x + w, y + c);
      ctx.lineTo(x + w, y + h - c);
      ctx.lineTo(x + w - c, y + h);
      ctx.lineTo(x + c, y + h);
      ctx.lineTo(x, y + h - c);
      ctx.lineTo(x, y + c);
      break;
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Ojos / cabina.
  ctx.fillStyle = "#12061f";
  if (enemy.type === "CHASER") {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.type !== "FAST") {
    ctx.fillRect(cx - w * 0.22, cy - 3, 5, 5);
    ctx.fillRect(cx + w * 0.22 - 5, cy - 3, 5, 5);
  }

  // Barra de resistencia para los enemigos que aguantan varios impactos.
  if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y - 7, w, 3);
    ctx.fillStyle = ENEMY_COLORS[enemy.type];
    ctx.fillRect(x, y - 7, w * Math.max(0, enemy.hp / enemy.maxHp), 3);
  }
}

function drawBoss(ctx: CanvasRenderingContext2D, boss: Boss, timeMs: number): void {
  const { x, y, width: w, height: h } = boss;
  const cx = x + w / 2;
  const flash = boss.hitFlashMs > 0;

  ctx.shadowColor = PALETTE.bossEdge;
  ctx.shadowBlur = 18;
  ctx.fillStyle = flash ? "#ffffff" : PALETTE.bossHull;
  ctx.strokeStyle = boss.phase === 3 ? "#ff4d6d" : PALETTE.bossEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.25);
  ctx.lineTo(x + w * 0.22, y);
  ctx.lineTo(x + w * 0.78, y);
  ctx.lineTo(x + w, y + h * 0.25);
  ctx.lineTo(x + w * 0.86, y + h * 0.8);
  ctx.lineTo(x + w * 0.62, y + h * 0.62);
  ctx.lineTo(cx + 22, y + h);
  ctx.lineTo(cx - 22, y + h);
  ctx.lineTo(x + w * 0.38, y + h * 0.62);
  ctx.lineTo(x + w * 0.14, y + h * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.bossEdge;
  ctx.fillRect(x + w * 0.2, y + h * 0.22, 26, 8);
  ctx.fillRect(x + w * 0.8 - 26, y + h * 0.22, 26, 8);

  // Núcleo: punto débil que recibe daño doble.
  const weak = BossController.weakPoint(boss);
  const pulse = 0.75 + Math.sin(timeMs / 110) * 0.25;
  ctx.shadowColor = PALETTE.core;
  ctx.shadowBlur = 16 * pulse;
  ctx.fillStyle = PALETTE.core;
  ctx.beginPath();
  ctx.arc(weak.x + weak.width / 2, weak.y + weak.height / 2, (weak.width / 2 - 3) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  type: PowerUpType,
  x: number,
  y: number,
  size: number,
  timeMs: number,
): void {
  const color = POWER_UP_COLORS[type];
  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10 + Math.sin(timeMs / 150) * 5;
  ctx.fillStyle = "#12061f";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(POWER_UP_LETTERS[type], cx, cy + 1);
}