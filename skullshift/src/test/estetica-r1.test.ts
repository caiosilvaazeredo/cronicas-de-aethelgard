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
    // O fim do painel sai do próprio botão (meia altura dele e 28 px de folga); a explicação termina ali e a lista, acima dela.
    expect(s).toMatch(/const bottom = spots\[1\]\[1\] - half - 28;/);
    expect(s).toMatch(/this\.side = \{ x: 36, y: bottom - ih, w: W - 72, h: ih \}/);
    expect(s).toMatch(/h: bottom - top - ih - 20 \}/);
    expect(s).toMatch(/pill\(1, 'TROCAR BOTÕES'/);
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
