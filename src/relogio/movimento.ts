// O mecanismo: platina, trem de rodas, escape, balanço, pontes e rotor.
import { Group, Shape, TorusGeometry, CircleGeometry, LatheGeometry, Vector2 } from 'three';
import {
  TREM, ORDEM, POSICAO, BALANCO, ANCORA, TAU, DENTES_ESCAPE, faseDeEncaixe, voltasPorSegundo, anguloDoEixo,
  anguloDoBalanco, anguloDaAncora, contornoDaEngrenagem, envoltoria, girar, type Eixo, type Ponto,
} from './engrenagens.ts';
import { forma, furoRedondo, extrudar, peca, cilindro, roda, parafuso, pedra, fita } from './formas.ts';
import type { Materiais } from './materiais.ts';

// Altura de cada roda. O pinhão fica na altura da roda que o move.
export const ALTURA: Record<Eixo, number> = { tambor: -0.1, centro: -0.165, terceira: -0.23, quarta: -0.295, escape: -0.21 };

const Z_BALANCO = -0.3;
const Z_PONTE = -0.39;

const polar = (graus: number, raio: number): Ponto =>
  girar([raio * Math.cos((graus * Math.PI) / 180), raio * Math.sin((graus * Math.PI) / 180)]);

export function criarPlatina(mats: Materiais) {
  const g = new Group();
  const s = new Shape();
  s.absarc(0, 0, 1.76, 0, TAU, false);
  for (const eixo of ORDEM) s.holes.push(furoRedondo(...POSICAO[eixo], 0.022));
  g.add(peca(extrudar(s, 0.08, 0.012), mats.platina));
  for (const graus of [40, 140, 250, 320]) {
    const p = parafuso(mats);
    p.position.set(...polar(graus, 1.6), -0.055);
    p.rotation.z = graus;
    g.add(p);
  }
  return g;
}

export function criarTrem(mats: Materiais) {
  const eixos = {} as Record<Eixo, Group>;
  const giros = {} as Record<Eixo, Group>;

  // Fase inicial de cada roda, para os dentes caírem nos vãos.
  const faseRoda: Record<string, number> = { tambor: 0 };
  const fasePinhao: Record<string, number> = {};
  for (let i = 1; i < ORDEM.length; i++) {
    const [motor, movido] = [ORDEM[i - 1], ORDEM[i]];
    const [a, b] = [POSICAO[motor], POSICAO[movido]];
    const direcao = Math.atan2(b[1] - a[1], b[0] - a[0]);
    fasePinhao[movido] = faseDeEncaixe(faseRoda[motor], TREM[motor].roda, TREM[movido].pinhao, direcao);
    faseRoda[movido] = 0;
  }

  let mola: ReturnType<typeof fita> | null = null;
  for (const eixo of ORDEM) {
    const { roda: dentes, raio, pinhao, raioPinhao } = TREM[eixo];
    const g = new Group();
    const giro = new Group();
    g.position.set(...POSICAO[eixo], 0);

    if (eixo === 'tambor') {
      const aro = roda(dentes, raio, 0.035, 6, mats.lataoPolido);
      const parede = peca(new TorusGeometry(raio * 0.78, 0.028, 16, 96), mats.latao);
      parede.position.z = -0.045;
      const fundo = peca(new CircleGeometry(raio * 0.78, 64), mats.acoEscuro);
      fundo.position.z = 0.004;
      fundo.rotation.y = Math.PI;
      mola = fita(520, 0.06);
      const molaMalha = peca(mola.geometria, mats.mola);
      molaMalha.position.z = -0.045;
      aro.position.z = ALTURA.tambor;
      parede.position.z += ALTURA.tambor;
      fundo.position.z += ALTURA.tambor;
      molaMalha.position.z += ALTURA.tambor;
      const miolo = cilindro(0.12, 0.09, mats.aco);
      miolo.position.z = ALTURA.tambor - 0.04;
      giro.add(aro, parede, fundo, molaMalha, miolo);
    } else if (eixo === 'escape') {
      const pontos: Ponto[] = [];
      for (let i = 0; i < DENTES_ESCAPE; i++) {
        const a = (i / DENTES_ESCAPE) * TAU;
        const passo = TAU / DENTES_ESCAPE;
        for (const [f, r] of [[0, raio * 0.72], [0.22, raio * 0.76], [0.62, raio * 1.04], [0.72, raio], [0.6, raio * 0.72]]) {
          pontos.push([r * Math.cos(a + f * passo), r * Math.sin(a + f * passo)]);
        }
      }
      const s = forma(pontos);
      for (let i = 0; i < 4; i++) {
        const h = new Shape();
        const de = (i / 4) * TAU + 0.2;
        h.absarc(0, 0, raio * 0.56, de, de + TAU / 4 - 0.4, false);
        h.absarc(0, 0, raio * 0.24, de + TAU / 4 - 0.55, de + 0.15, true);
        s.holes.push(h);
      }
      const r = peca(extrudar(s, 0.026, 0.004), mats.acoClaro);
      r.position.z = ALTURA.escape;
      giro.add(r);
    } else {
      const r = roda(dentes, raio, 0.03, eixo === 'quarta' ? 4 : 5, mats.latao);
      r.position.z = ALTURA[eixo];
      r.rotation.z = faseRoda[eixo];
      giro.add(r);
    }

    if (pinhao) {
      const zPinhao = ALTURA[ORDEM[ORDEM.indexOf(eixo) - 1]];
      const s = forma(contornoDaEngrenagem(pinhao, raioPinhao));
      const p = peca(extrudar(s, 0.07, 0.004), mats.aco);
      p.position.z = zPinhao;
      p.rotation.z = fasePinhao[eixo];
      giro.add(p);
    }
    const eixoFino = cilindro(0.022, 0.42, mats.aco, 16);
    eixoFino.position.z = -0.21;
    const colar = cilindro(Math.min(0.07, raio * 0.3), 0.05, mats.aco);
    colar.position.z = ALTURA[eixo];
    giro.add(eixoFino, colar);
    g.add(giro);
    eixos[eixo] = g;
    giros[eixo] = giro;
  }

  return {
    eixos,
    /** `corda` vai de 0 (mola solta) a 1 (toda enrolada). */
    atualizar(t: number, corda: number) {
      for (const eixo of ORDEM) giros[eixo].rotation.z = anguloDoEixo(eixo, t);
      const raio = TREM.tambor.raio * 0.74;
      mola!.desenhar((s) => {
        // enrolada: as voltas se juntam no miolo; solta: encostam na parede
        const forma = Math.pow(s, 1 + corda * 2.4);
        const r = 0.13 + (raio - 0.13) * forma;
        const a = s * TAU * 8.5;
        return [r * Math.cos(a), r * Math.sin(a)];
      });
    },
    sentido: (eixo: Eixo) => Math.sign(voltasPorSegundo(eixo)),
  };
}

export function criarEscape(mats: Materiais) {

  // Âncora: a peça em forma de forquilha entre a roda de escape e o balanço.
  const ancora = new Group();
  ancora.position.set(...ANCORA, ALTURA.escape);
  const paraEscape = Math.atan2(POSICAO.escape[1] - ANCORA[1], POSICAO.escape[0] - ANCORA[0]);
  const corpo = forma([
    [0.09, 0.14], [0.13, 0.13], [0.05, 0.035], [0.03, 0.03], [-0.25, 0.022], [-0.32, 0.055], [-0.33, 0.035],
    [-0.28, 0], [-0.33, -0.035], [-0.32, -0.055], [-0.25, -0.022], [0.03, -0.03], [0.05, -0.035], [0.13, -0.13],
    [0.09, -0.14], [-0.01, -0.05], [-0.04, 0], [-0.01, 0.05],
  ]);
  const braco = peca(extrudar(corpo, 0.024, 0.004), mats.lataoPolido);
  ancora.add(braco, cilindro(0.028, 0.06, mats.aco, 16));
  for (const lado of [1, -1]) {
    const dente = peca(extrudar(forma([[-0.014, -0.035], [0.014, -0.035], [0.014, 0.035], [-0.014, 0.035]]), 0.03), mats.rubi);
    dente.position.set(0.11, lado * 0.135, 0);
    dente.rotation.z = lado * -0.5;
    ancora.add(dente);
  }

  // Balanço e espiral.
  const balanco = new Group();
  balanco.position.set(...BALANCO, Z_BALANCO);
  const volante = new Group();
  const aro = peca(new TorusGeometry(0.5, 0.032, 16, 128), mats.lataoPolido);
  volante.add(aro);
  for (let i = 0; i < 3; i++) {
    const raio = peca(extrudar(forma([[0, -0.018], [0.5, -0.014], [0.5, 0.014], [0, 0.018]]), 0.022), mats.lataoPolido);
    raio.rotation.z = (i / 3) * TAU;
    volante.add(raio);
  }
  for (let i = 0; i < 12; i++) {
    const contrapeso = cilindro(0.022, 0.06, mats.azulado, 12);
    const a = (i / 12) * TAU + 0.26;
    contrapeso.position.set(0.545 * Math.cos(a), 0.545 * Math.sin(a), 0);
    contrapeso.rotation.set(Math.PI / 2, 0, a - Math.PI / 2);
    volante.add(contrapeso);
  }
  const impulso = cilindro(0.018, 0.1, mats.rubi, 12);
  impulso.position.set(0.11, 0, 0.06);
  volante.add(impulso, cilindro(0.11, 0.03, mats.aco), cilindro(0.028, 0.2, mats.aco, 16));

  const espiral = fita(640, 0.02);
  const espiralMalha = peca(espiral.geometria, mats.espiral, false);
  espiralMalha.position.z = -0.045;
  balanco.add(volante, espiralMalha);

  return {
    ancora,
    balanco,
    atualizar(t: number) {
      ancora.rotation.z = paraEscape + anguloDaAncora(t);
      const giro = anguloDoBalanco(t);
      volante.rotation.z = giro;
      // A ponta de dentro da espiral gira junto; a de fora fica presa.
      espiral.desenhar((s) => {
        const r = 0.075 + 0.31 * s;
        const a = s * TAU * 9 + giro * (1 - s);
        return [r * Math.cos(a), r * Math.sin(a)];
      });
    },
  };
}

export function criarPontes(mats: Materiais) {
  const g = new Group();
  const pontes: { circulos: { p: Ponto; r: number }[]; pinos: Ponto[]; parafusos: Ponto[] }[] = [
    {
      circulos: [
        { p: POSICAO.tambor, r: 0.24 }, { p: POSICAO.centro, r: 0.17 },
        { p: polar(152, 1.5), r: 0.19 }, { p: polar(72, 1.5), r: 0.19 },
      ],
      pinos: [POSICAO.tambor, POSICAO.centro],
      parafusos: [polar(152, 1.5), polar(72, 1.5)],
    },
    {
      circulos: [
        { p: POSICAO.terceira, r: 0.15 }, { p: POSICAO.quarta, r: 0.14 }, { p: POSICAO.escape, r: 0.11 },
        { p: polar(-28, 1.52), r: 0.19 }, { p: polar(-78, 1.5), r: 0.18 },
      ],
      pinos: [POSICAO.terceira, POSICAO.quarta, POSICAO.escape],
      parafusos: [polar(-28, 1.52), polar(-78, 1.5)],
    },
    {
      circulos: [{ p: BALANCO, r: 0.14 }, { p: polar(214, 1.56), r: 0.17 }],
      pinos: [BALANCO],
      parafusos: [polar(214, 1.56)],
    },
  ];
  for (const ponte of pontes) {
    const um = new Group();
    const s = forma(envoltoria(ponte.circulos));
    for (const [x, y] of ponte.parafusos) s.holes.push(furoRedondo(x, y, 0.04));
    const corpo = peca(extrudar(s, 0.07, 0.018), mats.rodio);
    corpo.position.z = Z_PONTE;
    um.add(corpo);
    for (const p of ponte.pinos) {
      const j = pedra(mats);
      j.position.set(...p, Z_PONTE - 0.04);
      um.add(j);
    }
    ponte.parafusos.forEach((p, i) => {
      const f = parafuso(mats, 0.075);
      f.position.set(...p, Z_PONTE - 0.04);
      f.rotation.z = 1.1 + i * 2.3;
      um.add(f);
    });
    g.add(um);
  }
  return g;
}

export function criarRotor(mats: Materiais) {
  const g = new Group();
  const meia = new Shape();
  meia.absarc(0, 0, 1.6, Math.PI, TAU, false);
  meia.absarc(0, 0, 0.22, TAU, Math.PI, true);
  for (const a of [1.2, 1.5, 1.8]) {
    const h = new Shape();
    h.absarc(0, 0, 1.05, a * Math.PI - 0.24, a * Math.PI + 0.24 - 0.1, false);
    h.absarc(0, 0, 0.46, a * Math.PI + 0.1, a * Math.PI - 0.16, true);
    meia.holes.push(h);
  }
  g.add(peca(extrudar(meia, 0.035, 0.008), mats.rodio));
  const peso = new Shape();
  peso.absarc(0, 0, 1.6, Math.PI + 0.02, TAU - 0.02, false);
  peso.absarc(0, 0, 1.3, TAU - 0.02, Math.PI + 0.02, true);
  const massa = peca(extrudar(peso, 0.08, 0.018), mats.lataoPolido);
  massa.position.z = -0.025;
  g.add(massa);
  const rolamento = new Group();
  const perfil = [[0.02, -0.05], [0.2, -0.05], [0.24, -0.02], [0.24, 0.02], [0.02, 0.02]].map(([x, y]) => new Vector2(x, y));
  const cubo = new LatheGeometry(perfil, 48);
  cubo.rotateX(Math.PI / 2);
  rolamento.add(peca(cubo, mats.aco));
  for (let i = 0; i < 5; i++) {
    const f = parafuso(mats, 0.03);
    f.position.set(0.15 * Math.cos((i / 5) * TAU), 0.15 * Math.sin((i / 5) * TAU), -0.065);
    f.rotation.z = i;
    rolamento.add(f);
  }
  const rubi = pedra(mats, 0.055);
  rubi.position.z = -0.06;
  rolamento.add(rubi);
  g.add(rolamento);
  g.position.z = -0.5;
  return g;
}
