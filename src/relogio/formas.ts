// Pequenas peças que se repetem: formas extrudadas, parafusos, pedras e engrenagens.
import {
  BufferGeometry, BufferAttribute, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Path, Shape, SphereGeometry,
  TorusGeometry, type Material,
} from 'three';
import { contornoDaEngrenagem, TAU, type Ponto } from './engrenagens.ts';
import type { Materiais } from './materiais.ts';

export function forma(pontos: Ponto[]) {
  const s = new Shape();
  pontos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

export function furoRedondo(x: number, y: number, r: number) {
  const p = new Path();
  p.absarc(x, y, r, 0, TAU, true);
  return p;
}

/** Extruda com chanfro, centrado em z. */
export function extrudar(s: Shape, espessura: number, chanfro = 0.006) {
  const g = new ExtrudeGeometry(s, {
    depth: espessura - chanfro * 2,
    bevelEnabled: chanfro > 0,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelOffset: -chanfro,
    bevelSegments: 2,
    curveSegments: 40,
  });
  g.translate(0, 0, -(espessura - chanfro * 2) / 2);
  return g;
}

export const peca = (g: BufferGeometry, m: Material, sombra = true) => {
  const malha = new Mesh(g, m);
  malha.castShadow = malha.receiveShadow = sombra;
  return malha;
};

export function cilindro(raio: number, altura: number, m: Material, lados = 32) {
  const g = new CylinderGeometry(raio, raio, altura, lados);
  g.rotateX(Math.PI / 2);
  return peca(g, m);
}

/** Roda dentada com raios vazados. */
export function roda(dentes: number, raio: number, espessura: number, bracos: number, m: Material) {
  const s = forma(contornoDaEngrenagem(dentes, raio));
  const dentro = raio * 0.22;
  const fora = raio * 0.8;
  const vao = TAU / bracos;
  const meio = Math.min(0.045, raio * 0.09);
  for (let i = 0; i < bracos; i++) {
    const a = i * vao;
    const de = a + Math.asin(meio / fora);
    const ate = a + vao - Math.asin(meio / fora);
    const de2 = a + Math.asin(meio / dentro);
    const ate2 = a + vao - Math.asin(meio / dentro);
    const h = new Path();
    h.absarc(0, 0, fora, de, ate, false);
    h.absarc(0, 0, dentro, ate2, de2, true);
    h.closePath();
    s.holes.push(h);
  }
  return peca(extrudar(s, espessura), m);
}

/** Parafuso azulado com fenda. */
export function parafuso(mats: Materiais, raio = 0.065) {
  const g = new Group();
  const cabeca = cilindro(raio, 0.035, mats.azulado);
  const fenda = cilindro(raio * 0.99, 0.012, mats.acoEscuro);
  fenda.scale.set(1, 0.16, 1);
  fenda.position.z = -0.019;
  g.add(cabeca, fenda);
  return g;
}

/** Rubi engastado num aro de latão. */
export function pedra(mats: Materiais, raio = 0.05) {
  const g = new Group();
  const aro = peca(new TorusGeometry(raio * 1.25, raio * 0.34, 12, 32), mats.lataoPolido);
  const bola = peca(new SphereGeometry(raio, 24, 12), mats.rubi);
  bola.scale.z = 0.5;
  g.add(aro, bola);
  return g;
}

/** Fita fina que acompanha uma curva no plano; os pontos podem ser refeitos a cada quadro. */
export function fita(amostras: number, altura: number) {
  const g = new BufferGeometry();
  const posicoes = new Float32Array(amostras * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < amostras - 1; i++) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new BufferAttribute(posicoes, 3));
  g.setIndex(indices);
  return {
    geometria: g,
    desenhar(curva: (s: number) => Ponto) {
      for (let i = 0; i < amostras; i++) {
        const [x, y] = curva(i / (amostras - 1));
        posicoes.set([x, y, -altura / 2, x, y, altura / 2], i * 6);
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}
