// Junta o relógio, a câmera e as luzes, e desenha um quadro de cada vez a partir do roteiro.
import {
  Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene, Timer, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { BATIDAS_POR_SEGUNDO, POSICAO, BALANCO, ANCORA, TAU, anguloDoEixo } from './engrenagens.ts';
import { criarMateriais, controlarGrupo, type Controle } from './materiais.ts';
import { criarPlatina, criarTrem, criarEscape, criarPontes, criarRotor } from './movimento.ts';
import { criarCaixa, criarFundo, criarPulseira, criarVidro, criarMostrador, criarPonteiros } from './caixa.ts';
import { pintarMostrador, pintarCouro, sombraSuave } from './texturas.ts';
import { criarEstudio } from './estudio.ts';
import { criarSom } from './som.ts';
import { capitulos, misturar, suave, PARTES, EXPLOSAO, NOMES, type Estado, type Parte } from '../historia/roteiro.ts';
import { MOSTRADORES, CAIXAS, PULSEIRAS, type Escolha } from '../historia/opcoes.ts';

export const HISTORIA = capitulos({ tambor: POSICAO.tambor, escape: POSICAO.escape, ancora: ANCORA, balanco: BALANCO });

/** Onde cada rótulo se prende, no desmontado. */
export const ROTULOS: { parte: Parte; texto: string; em: [number, number, number] }[] = [
  { parte: 'vidro', texto: 'Cristal', em: [0, 1.86, 0.45] },
  { parte: 'ponteiros', texto: 'Ponteiros', em: [0, -1.1, 0.2] },
  { parte: 'mostrador', texto: 'Mostrador', em: [0, 1.82, 0.1] },
  { parte: 'platina', texto: 'Platina', em: [0, -1.76, 0] },
  { parte: 'centro', texto: 'Rodas', em: [0, 1.45, -0.2] },
  { parte: 'pontes', texto: 'Pontes', em: [0, -1.65, -0.4] },
  { parte: 'rotor', texto: 'Rotor', em: [0, -1.62, -0.5] },
  { parte: 'fundo', texto: 'Fundo', em: [0, 2.0, -0.66] },
];

export type Quadro = { estado: Estado; corda: number; capitulo: number };

export function criarCena(
  canvas: HTMLCanvasElement,
  { aoDesenhar, movimentoReduzido }: { aoDesenhar: (q: Quadro) => void; movimentoReduzido: boolean },
) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const toque = matchMedia('(pointer: coarse)').matches;
  let nitidez = Math.min(devicePixelRatio, toque ? 1.75 : 2);
  renderer.setPixelRatio(nitidez);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const cena = new Scene();
  cena.environment = criarEstudio(renderer);
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);

  const sol = new DirectionalLight('#fff4e6', 2.2);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(toque ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 22 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.015;
  cena.add(sol, sol.target);
  const contraluz = new DirectionalLight('#cfe0ff', 0.9);
  cena.add(contraluz);

  // O relógio
  const mats = criarMateriais();
  // com o mapa no próprio material, cada peça controla o quanto reflete
  for (const m of Object.values(mats)) m.envMap = cena.environment;
  const trem = criarTrem(mats);
  const escape = criarEscape(mats);
  const ponteiros = criarPonteiros(mats);
  const rotor = criarRotor(mats);
  const pecas: Record<Parte, Object3D> = {
    caixa: criarCaixa(mats),
    pulseira: criarPulseira(mats),
    fundo: criarFundo(mats),
    vidro: criarVidro(mats),
    mostrador: criarMostrador(mats),
    ponteiros: ponteiros.grupo,
    platina: criarPlatina(mats),
    tambor: trem.eixos.tambor,
    centro: trem.eixos.centro,
    terceira: trem.eixos.terceira,
    quarta: trem.eixos.quarta,
    escape: trem.eixos.escape,
    ancora: escape.ancora,
    balanco: escape.balanco,
    pontes: criarPontes(mats),
    rotor,
  };

  const relogio = new Group();
  const controles = {} as Record<Parte, Controle>;
  const casas = {} as Record<Parte, Group>; // cada parte anda dentro da sua casa quando o relógio abre
  for (const parte of PARTES) {
    const casa = new Group();
    casa.userData.parte = parte;
    casa.add(pecas[parte]);
    controles[parte] = controlarGrupo(casa);
    casas[parte] = casa;
    relogio.add(casa);
  }
  cena.add(relogio);

  const sombra = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({ map: sombraSuave(), transparent: true, depthWrite: false }));
  sombra.position.z = -3.6;
  cena.add(sombra);

  const som = criarSom();
  const timer = new Timer();
  timer.connect(document);

  // ---------- estado que vive entre os quadros ----------
  const agora = () => {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  };
  let alvoP = 0;
  let p = 0;
  let adiantado = 0; // quanto o relógio da cena está à frente (ou atrás) da hora real
  let velocidadeEscolhida = 1;
  let corda = 0.72;
  let ultimaBatida = 0;
  let intro = movimentoReduzido ? 0 : 1;
  let tempoIntro = 0;
  let fotosLentas = 0;
  let destaque: Parte | null = null;
  // quanto de tela o texto ocupa em cima e embaixo, em cada capítulo
  let margens: { topo: number; base: number; direita: number }[] = [];
  const ponteiro = new Vector2(0, 0); // posição do mouse, de -1 a 1
  const arrasto = { ativo: false, x: 0, y: 0, giro: 0, inclina: 0, vGiro: 0, vInclina: 0, andou: 0 };
  const rot = { a: 0, v: 0 };
  let virarPara: number | null = null;
  const apagarAtual = {} as Record<Parte, number>;
  for (const parte of PARTES) apagarAtual[parte] = 0;

  const alvo = new Vector3();
  const direcao = new Vector3();
  const lado = new Vector3();
  const gravidade = new Vector3();
  const giroInverso = new Quaternion();
  let largura = 1;
  let altura = 1;

  function medir() {
    largura = canvas.clientWidth || innerWidth;
    altura = canvas.clientHeight || innerHeight;
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
  }
  const observador = new ResizeObserver(medir);
  observador.observe(canvas);
  medir();

  function quadro() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    p += (alvoP - p) * (movimentoReduzido ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(alvoP - p) < 0.0004) p = alvoP;
    const estado = misturar(HISTORIA, p);
    const capitulo = Math.round(p);
    const livre = p > HISTORIA.length - 1.5;

    // Montagem na chegada: as peças vêm de longe.
    if (intro > 0) {
      tempoIntro += dt;
      // quem já começou a rolar não precisa esperar a montagem terminar
      intro = Math.min(Math.pow(1 - Math.min(1, tempoIntro / 3.2), 3), alvoP > 0.3 ? intro * Math.exp(-dt * 7) : 1);
    }

    // Tempo do mecanismo
    const velocidade = livre ? velocidadeEscolhida : estado.velocidade;
    adiantado += (velocidade - 1) * dt;
    if (Math.abs(velocidade - 1) < 0.01) adiantado *= Math.exp(-dt * 2.2);
    const real = agora();
    const t = real + adiantado;

    const batida = Math.floor(t * BATIDAS_POR_SEGUNDO);
    if (batida !== ultimaBatida && velocidade <= 1.01) som.bater(batida % 2 === 0);
    ultimaBatida = batida;

    // Corda: gasta devagar; no capítulo da mola ela respira para mostrar o que faz.
    corda = Math.max(0.04, corda - dt * 0.0016);
    const naMola = Math.max(0, 1 - Math.abs(p - 2) * 1.4);
    const cordaVisivel = corda * (1 - naMola) + (0.52 + 0.46 * Math.sin(timer.getElapsed() * 0.9)) * naMola;

    trem.atualizar(t, cordaVisivel);
    escape.atualizar(t);
    // os ponteiros são movidos pelas mesmas rodas
    ponteiros.minutos.rotation.z = anguloDoEixo('centro', t);
    ponteiros.horas.rotation.z = anguloDoEixo('centro', t) / 12;
    ponteiros.segundos.rotation.z = anguloDoEixo('quarta', t);

    // Giro do relógio: balanço leve com o mouse e, no fim, arrasto.
    if (!arrasto.ativo) {
      arrasto.giro += arrasto.vGiro * dt;
      arrasto.inclina += arrasto.vInclina * dt;
      arrasto.vGiro *= Math.exp(-dt * 2.6);
      arrasto.vInclina *= Math.exp(-dt * 2.6);
      arrasto.inclina *= Math.exp(-dt * 0.7);
      if (virarPara !== null) {
        arrasto.giro += (virarPara - arrasto.giro) * (1 - Math.exp(-dt * 5));
        if (Math.abs(virarPara - arrasto.giro) < 0.002) virarPara = null;
      }
    }
    if (!livre) {
      virarPara = null;
      const inteiro = Math.round(arrasto.giro / TAU) * TAU;
      arrasto.giro += (inteiro - arrasto.giro) * (1 - Math.exp(-dt * 6));
      arrasto.inclina *= Math.exp(-dt * 6);
      arrasto.vGiro = arrasto.vInclina = 0;
    }
    const parado = movimentoReduzido ? 0 : 1;
    relogio.rotation.set(
      arrasto.inclina + (ponteiro.y * 0.07 + Math.sin(timer.getElapsed() * 0.42) * 0.018) * parado,
      arrasto.giro + (ponteiro.x * 0.1 + Math.sin(timer.getElapsed() * 0.3) * 0.03) * parado,
      0,
      'YXZ',
    );

    // Abertura em camadas
    const abrir = estado.abrir;
    for (const parte of PARTES) {
      const chegada = intro * (EXPLOSAO[parte] * 1.8 + (PARTES.indexOf(parte) % 3 - 1) * 0.5);
      casas[parte].position.z = EXPLOSAO[parte] * abrir + chegada;
      casas[parte].rotation.z = intro * ((PARTES.indexOf(parte) % 2 ? 1 : -1) * 1.2);
      const querApagar = destaque && destaque !== parte ? Math.max(0.75, estado.apagar[parte]) : estado.apagar[parte];
      apagarAtual[parte] += (querApagar - apagarAtual[parte]) * (1 - Math.exp(-dt * 10));
      controles[parte].ajustar(apagarAtual[parte], estado.opacidade[parte]);
    }

    // Rotor: um pêndulo que obedece à gravidade.
    relogio.updateMatrixWorld();
    giroInverso.copy(relogio.quaternion).invert();
    gravidade.set(0, -1, 0).applyQuaternion(giroInverso);
    const forcaG = Math.hypot(gravidade.x, gravidade.y);
    const massa = rot.a - Math.PI / 2;
    const paraBaixo = Math.atan2(gravidade.y, gravidade.x);
    rot.v += Math.sin(paraBaixo - massa) * forcaG * 14 * dt;
    // no capítulo dele o rotor ganha um empurrão periódico, como um braço andando
    const noRotor = Math.max(0, 1 - Math.abs(p - 6) * 1.6);
    rot.v += Math.sin(timer.getElapsed() * 2.1) * 16 * noRotor * dt * parado;
    rot.v *= Math.exp(-dt * 1.1);
    rot.a += rot.v * dt;
    rotor.rotation.z = rot.a;
    corda = Math.min(1, corda + Math.abs(rot.v) * dt * 0.012);

    // Câmera
    const retrato = camera.aspect < 0.85;
    const meioFov = Math.tan(((camera.fov / 2) * Math.PI) / 180);
    const i = Math.min(Math.floor(p), HISTORIA.length - 2);
    const u = suave(Math.min(1, Math.max(0, (p - i - 0.14) / 0.72)));
    const entre = (campo: 'topo' | 'base' | 'direita') => (margens[i]?.[campo] ?? 0) * (1 - u) + (margens[i + 1]?.[campo] ?? 0) * u;
    const topo = entre('topo');
    const base = entre('base');
    const direita = entre('direita');
    const livreNaTela = Math.max(altura * 0.34, altura - topo - base);

    let distancia = Math.max(3.25 / meioFov, 2.55 / (meioFov * camera.aspect)) * estado.zoom;
    const cabendo = Math.max((2.52 / meioFov) * (altura / livreNaTela), (2.4 / (meioFov * camera.aspect)) * (largura / (largura - direita))) * estado.zoom;
    distancia += (cabendo - distancia) * estado.encaixe;
    // desmontado, as camadas ocupam bem mais espaço que o relógio
    const aberto = retrato ? 4.5 / meioFov : 4.6 / (meioFov * camera.aspect);
    distancia += Math.max(0, aberto - distancia) * abrir;
    alvo.set(...estado.alvo).applyMatrix4(relogio.matrixWorld);
    const az = estado.az - intro * 1.4;
    direcao.set(Math.sin(az) * Math.cos(estado.el), Math.sin(estado.el), Math.cos(az) * Math.cos(estado.el));
    camera.position.copy(alvo).addScaledVector(direcao, distancia);
    camera.up.set(0, 1, 0);
    camera.lookAt(alvo);
    if (retrato) camera.rotateZ((Math.PI / 2) * abrir * 0.92); // em pé, as camadas se abrem na vertical
    // o centro da imagem vai para o meio do espaço que sobrou
    // em pé e desmontado, sobra lugar à direita para os nomes das peças
    camera.setViewOffset(largura, altura, direita / 2 + (retrato ? abrir * largura * 0.11 : 0), (base - topo) / 2, largura, altura);

    lado.crossVectors(direcao, camera.up).normalize();
    sol.position.copy(alvo).addScaledVector(direcao, 7).addScaledVector(lado, -5).add(gravidade.set(0, 5, 0));
    sol.target.position.copy(alvo);
    contraluz.position.copy(direcao).multiplyScalar(-6).addScaledVector(lado, 6).add(gravidade.set(0, 3, 0));
    const sombraForca = (1 - abrir) * estado.claro;
    sombra.visible = sombraForca > 0.02;
    (sombra.material as MeshBasicMaterial).opacity = sombraForca;
    sombra.position.y = -0.5;

    // de perto, o mecanismo ganha um pouco mais de luz
    renderer.toneMappingExposure = 1 + Math.max(0, 0.6 - estado.zoom) * 1.1;
    renderer.render(cena, camera);
    aoDesenhar({ estado, corda, capitulo });

    // Se a máquina não dá conta, troca um pouco de nitidez por fluidez.
    fotosLentas = timer.getDelta() > 0.034 ? fotosLentas + 1 : Math.max(0, fotosLentas - 2);
    if (fotosLentas > 45 && nitidez > 1) {
      nitidez = Math.max(1, nitidez - 0.5);
      renderer.setPixelRatio(nitidez);
      medir();
      if (nitidez === 1) sol.castShadow = false;
      fotosLentas = 0;
    }
  }
  renderer.setAnimationLoop(quadro);

  // ---------- ponteiro do usuário ----------
  const raio = new Raycaster();
  const onde = new Vector2();
  function parteEm(x: number, y: number): Parte | null {
    const r = canvas.getBoundingClientRect();
    onde.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(onde, camera);
    for (const toqueEm of raio.intersectObject(relogio, true)) {
      let o: Object3D | null = toqueEm.object;
      let visivel = true;
      while (o && !o.userData.parte) {
        visivel &&= o.visible;
        o = o.parent;
      }
      const parte = o?.userData.parte as Parte | undefined;
      // o vidro é transparente: o toque passa por ele
      if (parte && visivel && o!.visible && parte !== 'vidro') return parte;
    }
    return null;
  }

  return {
    irPara(valor: number) {
      alvoP = valor;
      // quem recarrega a página no meio dela já encontra o relógio montado
      if (tempoIntro < 0.1 && valor > 0.5) {
        intro = 0;
        p = valor;
      }
    },
    apontar(x: number, y: number) {
      ponteiro.set((x / innerWidth) * 2 - 1, (y / innerHeight) * 2 - 1);
    },
    pegar(x: number, y: number) {
      Object.assign(arrasto, { ativo: true, x, y, andou: 0, vGiro: 0, vInclina: 0 });
      virarPara = null;
    },
    arrastar(x: number, y: number) {
      if (!arrasto.ativo) return;
      const dx = (x - arrasto.x) * 0.008;
      const dy = (y - arrasto.y) * 0.006;
      arrasto.andou += Math.abs(dx) + Math.abs(dy);
      arrasto.giro += dx;
      arrasto.inclina = Math.max(-1.1, Math.min(1.1, arrasto.inclina + dy));
      arrasto.vGiro = dx * 40;
      arrasto.vInclina = dy * 30;
      Object.assign(arrasto, { x, y });
    },
    /** Devolve `true` se foi um toque, sem arrastar. */
    soltar() {
      const toqueSimples = arrasto.ativo && arrasto.andou < 0.06;
      arrasto.ativo = false;
      return toqueSimples;
    },
    parteEm,
    destacar(parte: Parte | null) {
      destaque = parte;
    },
    nomeDe: (parte: Parte) => NOMES[parte],
    virar(costas: boolean) {
      const voltas = Math.round(arrasto.giro / TAU) * TAU;
      virarPara = voltas + (costas ? Math.PI : 0);
      arrasto.vGiro = 0;
    },
    reservar(novas: { topo: number; base: number; direita: number }[]) {
      margens = novas;
    },
    velocidade(v: number) {
      velocidadeEscolhida = v;
    },
    alternarSom: () => som.alternar(),
    /** Posição na tela (em pixels) de um ponto preso a uma parte. */
    projetar(parte: Parte, ponto: [number, number, number], saida: Vector3) {
      // em pé, todos os nomes ficam do mesmo lado
      saida.set(ponto[0], camera.aspect < 0.85 ? Math.abs(ponto[1]) : ponto[1], ponto[2]);
      casas[parte].localToWorld(saida).project(camera);
      saida.x = ((saida.x + 1) / 2) * largura;
      saida.y = ((1 - saida.y) / 2) * altura;
      return saida;
    },
    escolher(escolha: Escolha) {
      const m = MOSTRADORES[escolha.mostrador];
      const c = CAIXAS[escolha.caixa];
      const mapa = mats.mostrador.map!;
      pintarMostrador(mapa.image as HTMLCanvasElement, m.base, m.tinta);
      mapa.needsUpdate = true;
      const couro = mats.couro.map!;
      pintarCouro(couro.image as HTMLCanvasElement, PULSEIRAS[escolha.pulseira].cor);
      couro.needsUpdate = true;
      const escovado = new Color(c.escovado);
      const polido = new Color(c.polido);
      for (const controle of Object.values(controles)) {
        controle.recolorir(mats.caixa, escovado);
        controle.recolorir(mats.polido, polido);
        controle.recolorir(mats.ponteiro, polido);
      }
    },
    foto(fundo: string) {
      renderer.render(cena, camera);
      const tela = document.createElement('canvas');
      tela.width = canvas.width;
      tela.height = canvas.height;
      const g = tela.getContext('2d')!;
      g.fillStyle = fundo;
      g.fillRect(0, 0, tela.width, tela.height);
      g.drawImage(canvas, 0, 0);
      return tela.toDataURL('image/png');
    },
    fechar() {
      renderer.setAnimationLoop(null);
      observador.disconnect();
      timer.dispose();
      som.fechar();
      renderer.dispose();
    },
  };
}
export type Cena = ReturnType<typeof criarCena>;
