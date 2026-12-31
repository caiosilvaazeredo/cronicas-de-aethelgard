import type Phaser from 'phaser';
import type { BossBar } from '../boss';
import type { ShotKind } from './art';

/** Velocidade da rolagem automática (px/s). */
export const SCROLL = 150;

export interface Shot {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  /** Arte animada (2 quadros) dos tiros inimigos. */
  anim?: string;
  /** Movimento próprio (teleguiado, órbita...), chamado antes de somar a velocidade. */
  move?: (sh: Shot, dt: number, time: number) => void;
  /** O grito sônico não apaga (perigo de cenário, rastro). */
  tough?: boolean;
  /** Ao sumir por qualquer motivo. */
  gone?: () => void;
  vx: number;
  vy: number;
  r: number;
  enemy: boolean;
  /** Tiro que atravessa: quem ele já acertou. */
  went?: Set<object>;
}

/** O que o voo (shmup.ts) oferece às ondas (waves.ts) e ao chefe (boss.ts). */
export interface FlightWorld {
  readonly scene: Phaser.Scene;
  /** Id da fase (cada voo tem as suas ondas e o seu cenário). */
  readonly level: string;
  /** Andamento da rolagem, 0 a 1. */
  readonly progress: number;
  /** Metade da largura visível (em pé a tela mostra menos). */
  readonly halfView: number;
  /** O chefe já entrou? */
  readonly bossOn: boolean;
  readonly pact: 'bat' | 'bee';
  /** Reino inimigo: o contrário da montaria. */
  readonly enemy: 'bat' | 'bee';
  /** Com a abelha os inimigos são mais fortes e vêm em maior número. */
  readonly hard: boolean;
  /** Céu de Brasa: tropa da brasa. */
  readonly ember: boolean;
  /** Faixa vertical jogável e bordas da tela agora (px do mundo). */
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly done: boolean;
  readonly playerX: number;
  readonly playerY: number;
  readonly playerAlive: boolean;
  readonly shots: Shot[];
  bar(): BossBar | undefined;
  popText(x: number, y: number, text: string, color: string): void;
  enemyShot(x: number, y: number, a: number, speed: number, kind: ShotKind): void;
  /** Encostou no jogador? (já aplica o dano) */
  hits(x: number, y: number, r: number, time: number): boolean;
  /** Explosão de inimigo derrubado. */
  pop(x: number, y: number): void;
  /** Ajudantes do chefe: uma fila de voadores na altura y. */
  minions(n: number, y: number): void;
  bossDefeated(): void;
  /** Faísca de acerto no ponto do tiro. */
  spark(x: number, y: number): void;
  /** Vento que empurra o jogador (px/s) por 'ms'; o último pedido vale. */
  gust(vx: number, vy: number, ms: number): void;
  /** Dano em área nos inimigos comuns (raio que cai, queda de destroço). */
  strike(x: number, y: number, r: number, dmg: number): void;
}
