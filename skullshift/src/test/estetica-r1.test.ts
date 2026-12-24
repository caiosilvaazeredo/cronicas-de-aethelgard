import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Rodada 1 de qualidade (estética): regressões de leiaute e de emissores verificadas no código. */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('R1-10: faixas do Rei Tubarão abaixo das marcas I/II/III', () => {
  it('a faixa fica a 205 px ou mais do topo da câmera', () => {
    const s = src('game/sharkking.ts');
    const y = Number(/BANNER_Y = (\d+)/.exec(s)?.[1]);
    expect(y).toBeGreaterThanOrEqual(205);
    expect(s).not.toMatch(/cam\.scrollY \+ 150/);
  });
});

describe('R1-11: telas fora da fase', () => {
  it('em pé, o painel de opções termina acima do "TROCAR BOTÕES" em todas as abas', () => {
    const s = src('scenes/SettingsScene.ts');
    expect(s).toMatch(/this\.scale\.height - 480 - py - 30/);
    // Conta da tela em pé (1080 × 1920): abas em 2 linhas, até 4 opções por aba.
    const HH = 1920;
    const py = 270 + 2 * 140 - 20;
    const free = HH - 480 - py - 30;
    for (const rows of [3, 4]) {
      const rowH = Math.min(460, Math.max(200, free / rows));
      const top = py + Math.max(0, (free - rows * rowH) / 2);
      const bottom = top + rows * rowH + 30;
      // Botão em HH - 320, escala 1,5, metade de cima de ~33 px; selo "T" ainda acima.
      expect(bottom).toBeLessThan(HH - 320 - 33 * 1.5 - 40);
    }
  });

  it('"Como jogar" sem devices usa o teclado inteiro', () => {
    expect(src('scenes/HowToScene.ts')).toMatch(/data\.devices\?\.length \? data\.devices : \['kb-full'\]/);
  });

  it('TEC-05: Vila, Empório e Menu não criam um emissor por explosão', () => {
    const v = src('scenes/VillageScene.ts');
    expect(v).toMatch(/this\.anvilSparks\.explode\(5\)/);
    expect(src('scenes/ShopScene.ts')).toMatch(/crumbs\.explode\(6, /);
    expect(src('scenes/MenuScene.ts')).toMatch(/crumbs\.explode\(8, /);
    for (const f of ['scenes/VillageScene.ts', 'scenes/ShopScene.ts', 'scenes/MenuScene.ts'])
      expect(src(f)).not.toMatch(/emitting: false \}\)[^;]*\.explode\(/);
  });
});
