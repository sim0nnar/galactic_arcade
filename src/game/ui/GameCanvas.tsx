import { useImperativeHandle, useRef, type PointerEvent, type Ref } from "react";
import type { GameManager } from "../GameManager";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { renderGame } from "./renderer";

export interface GameCanvasHandle {
  draw: (timeMs: number) => void;
}

interface Props {
  manager: GameManager;
  ref?: Ref<GameCanvasHandle>;
}

/** Lienzo del juego: dibuja el estado y traduce el arrastre del dedo en movimiento. */
export function GameCanvas({ manager, ref }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useImperativeHandle(ref, () => ({
    draw(timeMs: number) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Ajusta la resolución interna al tamaño real en pantalla.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * dpr);
      const height = Math.round(canvas.clientHeight * dpr);
      if (width === 0 || height === 0) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(width / WORLD_WIDTH, 0, 0, height / WORLD_HEIGHT, 0, 0);
      renderGame(ctx, manager.state, timeMs);
    },
  }));

  const toWorldX = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH;
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label="Área de juego"
      className="absolute inset-0 h-full w-full touch-none select-none"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        manager.input.targetX = toWorldX(event);
      }}
      onPointerMove={(event) => {
        if (manager.input.targetX !== null) manager.input.targetX = toWorldX(event);
      }}
      onPointerUp={() => {
        manager.input.targetX = null;
      }}
      onPointerCancel={() => {
        manager.input.targetX = null;
      }}
    />
  );
}