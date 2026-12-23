import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capitulos, misturar, PARTES, EXPLOSAO, NOMES } from '../src/historia/roteiro.ts';
import { doEndereco, paraEndereco, PADRAO } from '../src/historia/opcoes.ts';
import { POSICAO, ANCORA, BALANCO } from '../src/relogio/engrenagens.ts';

const lista = capitulos({ tambor: POSICAO.tambor, escape: POSICAO.escape, ancora: ANCORA, balanco: BALANCO });

test('em cada capítulo a cena é exatamente a pose dele', () => {
  lista.forEach((c, i) => {
    const e = misturar(lista, i);
    assert.ok(Math.abs(e.zoom - c.pose.zoom) < 1e-9, c.id);
    assert.ok(Math.abs(e.abrir - c.pose.abrir) < 1e-9, c.id);
    for (const parte of PARTES) {
      const esperado = c.pose.esconder.includes(parte) ? 0 : c.pose.fantasma?.includes(parte) ? 0.12 : 1;
      assert.ok(Math.abs(e.opacidade[parte] - esperado) < 1e-9, `${c.id}: ${parte}`);
    }
  });
});

test('o caminho entre capítulos não dá saltos', () => {
  let antes = misturar(lista, 0);
  for (let p = 0.005; p <= lista.length - 1; p += 0.005) {
    const agora = misturar(lista, p);
    assert.ok(Math.abs(agora.az - antes.az) < 0.1, `az em ${p}`);
    assert.ok(Math.abs(agora.zoom - antes.zoom) < 0.05, `zoom em ${p}`);
    antes = agora;
  }
});

test('fora dos limites a cena trava nas pontas', () => {
  assert.equal(misturar(lista, -3).zoom, lista[0].pose.zoom);
  assert.equal(misturar(lista, 99).claro, 1);
});

test('toda parte tem nome e distância de abertura', () => {
  for (const parte of PARTES) {
    assert.ok(NOMES[parte]);
    assert.equal(typeof EXPLOSAO[parte], 'number');
  }
});

test('o endereço guarda as escolhas e ignora lixo', () => {
  const e = { mostrador: 'verde', caixa: 'ouro', pulseira: 'preta' } as const;
  assert.deepEqual(doEndereco(paraEndereco(e)), e);
  assert.deepEqual(doEndereco('#constructor/toString/x'), PADRAO);
  assert.deepEqual(doEndereco(''), PADRAO);
});
