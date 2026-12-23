import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TREM, ORDEM, POSICAO, BALANCO, TAU, voltasPorSegundo, tempoDoEscape, anguloDoEixo, faseDeEncaixe,
  contornoDaEngrenagem, envoltoria, BATIDAS_POR_SEGUNDO,
} from '../src/relogio/engrenagens.ts';

const perto = (a: number, b: number, folga = 1e-9) => assert.ok(Math.abs(a - b) < folga, `${a} != ${b}`);

test('o eixo do centro dá uma volta por hora e o dos segundos uma por minuto', () => {
  perto(Math.abs(voltasPorSegundo('centro')), 1 / 3600);
  perto(Math.abs(voltasPorSegundo('quarta')), 1 / 60);
  perto(Math.abs(voltasPorSegundo('escape')), 1 / 5);
  perto(Math.abs(voltasPorSegundo('tambor')), 1 / 21600);
});

test('rodas engrenadas giram em sentidos opostos', () => {
  for (let i = 1; i < ORDEM.length; i++) assert.ok(voltasPorSegundo(ORDEM[i]) * voltasPorSegundo(ORDEM[i - 1]) < 0);
});

test('a distância entre eixos engrenados é a soma dos raios', () => {
  for (let i = 1; i < ORDEM.length; i++) {
    const [a, b] = [POSICAO[ORDEM[i - 1]], POSICAO[ORDEM[i]]];
    perto(Math.hypot(b[0] - a[0], b[1] - a[1]), TREM[ORDEM[i - 1]].raio + TREM[ORDEM[i]].raioPinhao);
  }
});

test('roda e pinhão do mesmo par têm o mesmo tamanho de dente', () => {
  for (let i = 1; i < ORDEM.length; i++) {
    const motora = TREM[ORDEM[i - 1]];
    const movida = TREM[ORDEM[i]];
    perto(motora.raio / motora.roda, movida.raioPinhao / movida.pinhao, 1e-4);
  }
});

test('o dente de uma roda sempre cai no vão da outra, em qualquer instante', () => {
  const direcao = 0.7;
  const fase = faseDeEncaixe(0.2, 72, 12, direcao);
  for (const giro of [0, 0.013, 0.5, 2.1]) {
    const u = ((direcao - (0.2 + giro)) * 72) / TAU;
    const v = ((direcao + Math.PI - (fase - (giro * 72) / 12)) * 12) / TAU;
    const resto = (((u + v) % 1) + 1) % 1;
    perto(resto, 0.5, 1e-6);
  }
});

test('o escape anda em passos e não perde tempo', () => {
  const passo = 1 / BATIDAS_POR_SEGUNDO;
  for (let n = 1; n < 20; n++) perto(tempoDoEscape(n * passo + passo * 0.5), (n + 1) * passo);
  perto(Math.abs(anguloDoEixo('quarta', 60.05)), TAU, 0.03);
});

test('nada bate na borda da caixa', () => {
  for (const eixo of ORDEM) assert.ok(Math.hypot(...POSICAO[eixo]) + TREM[eixo].raio < 1.72, eixo);
  assert.ok(Math.hypot(...BALANCO) + 0.5 < 1.72);
});

test('o contorno e a envoltória têm o tamanho certo', () => {
  const g = contornoDaEngrenagem(20, 1);
  assert.equal(g.length, 120);
  assert.ok(Math.max(...g.map(([x, y]) => Math.hypot(x, y))) <= 1.1);
  const casco = envoltoria([{ p: [0, 0], r: 0.5 }, { p: [2, 0], r: 0.5 }]);
  const xs = casco.map((p) => p[0]);
  perto(Math.min(...xs), -0.5, 0.01);
  perto(Math.max(...xs), 2.5, 0.01);
});
