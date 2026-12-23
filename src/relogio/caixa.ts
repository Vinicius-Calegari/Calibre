// Tudo que se vê por fora: caixa, coroa, pulseira, vidro, mostrador e ponteiros.
import {
  BoxGeometry, CircleGeometry, Group, LatheGeometry, Matrix4, SphereGeometry, TorusGeometry, Vector2, Vector3, type Material,
} from 'three';
import { TAU, POSICAO, contornoDaEngrenagem, type Ponto } from './engrenagens.ts';
import { forma, extrudar, peca, cilindro, parafuso } from './formas.ts';
import type { Materiais } from './materiais.ts';

/** Peça torneada em volta do eixo z. Ponto repetido no perfil vira aresta viva. */
function torno(perfil: Ponto[], m: Material) {
  const pontos: Vector2[] = [];
  for (const [r, z] of perfil) pontos.push(new Vector2(r, z), new Vector2(r, z));
  const g = new LatheGeometry(pontos, 160);
  g.rotateX(Math.PI / 2);
  return peca(g, m);
}

export function criarCaixa(mats: Materiais) {
  const g = new Group();
  g.add(torno([[1.8, -0.62], [2.05, -0.62], [2.16, -0.46], [2.17, 0.18], [2.1, 0.28], [1.8, 0.28], [1.8, -0.62]], mats.caixa));
  g.add(torno([[1.82, 0.28], [2.09, 0.28], [2.05, 0.37], [1.95, 0.445], [1.87, 0.43], [1.82, 0.36], [1.82, 0.28]], mats.polido));

  const perfil: Ponto[] = [
    [1.72, 0.18], [2.18, 0.13], [2.48, -0.05], [2.66, -0.34], [2.58, -0.47], [2.43, -0.44], [2.28, -0.27],
    [2.0, -0.22], [1.72, -0.3],
  ];
  const deLado = new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0));
  for (const lado of [1, -1]) {
    for (const x of [-0.9, 0.9]) {
      const garra = extrudar(forma(perfil), 0.25, 0.045);
      garra.applyMatrix4(deLado);
      const malha = peca(garra, mats.caixa);
      malha.position.set(x * lado, 0, 0);
      malha.rotation.z = lado === 1 ? 0 : Math.PI;
      g.add(malha);
    }
  }

  const coroa = new Group();
  const serrilha = peca(extrudar(forma(contornoDaEngrenagem(34, 0.23)), 0.26, 0.03), mats.polido);
  serrilha.rotation.y = Math.PI / 2;
  serrilha.position.x = 0.17;
  const haste = cilindro(0.11, 0.2, mats.caixa);
  haste.rotation.y = Math.PI / 2;
  const botao = cilindro(0.13, 0.06, mats.caixa);
  botao.rotation.y = Math.PI / 2;
  botao.position.x = 0.32;
  coroa.add(haste, serrilha, botao);
  coroa.position.set(2.2, 0, -0.14);
  g.add(coroa);
  return g;
}

export function criarFundo(mats: Materiais) {
  const g = new Group();
  g.add(torno([[1.68, -0.72], [1.98, -0.68], [2.03, -0.62], [1.68, -0.62], [1.68, -0.72]], mats.caixa));
  for (let i = 0; i < 6; i++) {
    const p = parafuso(mats, 0.07);
    const a = (i / 6) * TAU + 0.5;
    p.position.set(1.83 * Math.cos(a), 1.83 * Math.sin(a), -0.715);
    p.rotation.z = i * 1.3;
    g.add(p);
  }
  const vidro = peca(new CircleGeometry(1.68, 96), mats.safira, false);
  vidro.rotation.y = Math.PI;
  vidro.position.z = -0.66;
  g.add(vidro);
  return g;
}

export function criarPulseira(mats: Materiais) {
  const g = new Group();
  const comprimento = 3.9;
  for (const lado of [1, -1]) {
    const tira = new BoxGeometry(1.52, comprimento, 0.15, 6, 80, 1);
    const pos = tira.attributes.position;
    const normal = tira.attributes.normal;
    const uv = tira.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(normal.getZ(i)) < 0.5) uv.setX(i, 0.5); // as laterais ficam sem costura
      const d = pos.getY(i) + comprimento / 2;
      const f = d / comprimento;
      const ponta = f > 0.9 ? Math.sqrt(Math.max(0, 1 - ((f - 0.9) / 0.1) ** 2 * 0.75)) : 1;
      const abaulado = Math.cos((pos.getX(i) / 1.52) * 2.2) * 0.04 * Math.sign(pos.getZ(i));
      pos.setXYZ(i, pos.getX(i) * (1 - 0.14 * f) * ponta, 2.34 + d, -0.33 - 0.14 * d * d + pos.getZ(i) + abaulado);
    }
    tira.computeVertexNormals();
    const malha = peca(tira, mats.couro);
    malha.rotation.z = lado === 1 ? 0 : Math.PI;
    g.add(malha);
    const pino = cilindro(0.055, 1.6, mats.aco, 16);
    pino.rotation.y = Math.PI / 2;
    pino.position.set(0, 2.42 * lado, -0.33);
    g.add(pino);
  }
  return g;
}

export function criarVidro(mats: Materiais) {
  const raioEsfera = 7;
  const abertura = Math.asin(1.85 / raioEsfera);
  const domo = new SphereGeometry(raioEsfera, 128, 24, 0, TAU, 0, abertura);
  domo.rotateX(Math.PI / 2);
  domo.translate(0, 0, -raioEsfera * Math.cos(abertura));
  const g = new Group();
  const malha = peca(domo, mats.safira, false);
  malha.position.z = 0.4;
  // o fio polido da borda é o que deixa o cristal visível quando ele sai do lugar
  const borda = peca(new TorusGeometry(1.842, 0.014, 8, 160), mats.polido, false);
  borda.position.z = 0.402;
  g.add(malha, borda);
  return g;
}

export function criarMostrador(mats: Materiais) {
  const g = new Group();
  const disco = peca(new CircleGeometry(1.8, 160), mats.mostrador);
  disco.position.z = 0.1;
  g.add(disco, torno([[1.76, 0.1], [1.82, 0.2], [1.79, 0.1]], mats.polido));
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * TAU;
    const duplo = h === 0 ? [-0.055, 0.055] : [0];
    for (const desvio of duplo) {
      const marca = new Group();
      const base = peca(new BoxGeometry(0.075, 0.23, 0.04), mats.polido);
      const luz = peca(new BoxGeometry(0.032, 0.17, 0.012), mats.lume, false);
      luz.position.z = 0.024;
      base.position.set(desvio, 1.49, 0);
      luz.position.set(desvio, 1.49, 0.024);
      marca.add(base, luz);
      marca.rotation.z = -a;
      marca.position.z = 0.122;
      g.add(marca);
    }
  }
  return g;
}

function ponteiro(comprimento: number, largura: number, m: Material) {
  const pontos: Ponto[] = [
    [0, -0.24], [largura * 0.55, -0.16], [largura, 0.06], [0.012, comprimento], [-0.012, comprimento],
    [-largura, 0.06], [-largura * 0.55, -0.16],
  ];
  return peca(extrudar(forma(pontos), 0.028, 0.009), m);
}

export function criarPonteiros(mats: Materiais) {
  const g = new Group();
  const horas = new Group();
  const minutos = new Group();
  const segundos = new Group();
  horas.add(ponteiro(1.02, 0.095, mats.ponteiro));
  minutos.add(ponteiro(1.55, 0.072, mats.ponteiro));
  for (const [grupo, z, inicio, fim] of [[horas, 0.19, 0.14, 0.82], [minutos, 0.24, 0.16, 1.28]] as const) {
    const luz = peca(new BoxGeometry(0.022, fim - inicio, 0.008), mats.lume, false);
    luz.position.set(0, (inicio + fim) / 2, 0.016);
    grupo.add(luz);
    grupo.position.z = z;
  }
  const agulha = peca(new BoxGeometry(0.016, 0.44, 0.012), mats.segundos);
  agulha.position.y = 0.11;
  const peso = cilindro(0.04, 0.012, mats.segundos);
  peso.position.y = -0.11;
  segundos.add(agulha, peso, cilindro(0.032, 0.035, mats.segundos));
  segundos.position.set(...POSICAO.quarta, 0.15);
  const tampa = cilindro(0.085, 0.12, mats.polido, 40);
  tampa.position.z = 0.22;
  g.add(horas, minutos, segundos, tampa);
  return { grupo: g, horas, minutos, segundos };
}
