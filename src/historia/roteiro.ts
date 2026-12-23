// O roteiro da rolagem, em dados: onde a câmera fica e o que aparece em cada capítulo.

export const PARTES = [
  'caixa', 'pulseira', 'fundo', 'vidro', 'mostrador', 'ponteiros', 'platina', 'tambor', 'centro', 'terceira',
  'quarta', 'escape', 'ancora', 'balanco', 'pontes', 'rotor',
] as const;
export type Parte = (typeof PARTES)[number];

export const NOMES: Record<Parte, string> = {
  caixa: 'Caixa', pulseira: 'Pulseira de couro', fundo: 'Fundo de safira', vidro: 'Cristal de safira',
  mostrador: 'Mostrador', ponteiros: 'Ponteiros', platina: 'Platina', tambor: 'Tambor da mola',
  centro: 'Roda de centro', terceira: 'Terceira roda', quarta: 'Roda dos segundos', escape: 'Roda de escape',
  ancora: 'Âncora', balanco: 'Balanço', pontes: 'Pontes', rotor: 'Rotor automático',
};

/** Quanto cada parte anda no eixo do relógio quando ele se abre. */
export const EXPLOSAO: Record<Parte, number> = {
  vidro: 3.5, ponteiros: 2.75, mostrador: 2.0, platina: 0.95, caixa: 0.4, pulseira: 0,
  tambor: 0, centro: 0, terceira: 0, quarta: 0, escape: 0, ancora: -0.45, balanco: -0.55,
  pontes: -1.3, rotor: -2.25, fundo: -3.1,
};

export type Pose = {
  az: number; // giro da câmera em volta (0 = de frente, PI = por trás)
  el: number; // altura da câmera
  zoom: number; // 1 = o relógio inteiro cabe na tela
  alvo: [number, number, number];
  abrir: number; // 0 montado, 1 desmontado
  velocidade: number; // do tempo dentro do relógio
  encaixe: number; // 1 = o relógio inteiro cabe no espaço que o texto deixa livre
  claro: number; // fundo claro
  rotulos: number;
  foco: Parte[] | null; // o resto fica apagado
  esconder: Parte[];
  fantasma?: Parte[]; // quase transparentes, para não tampar o que importa
};

export type Capitulo = { id: string; titulo: string; texto: string; pose: Pose };

const base: Pose = {
  az: 0, el: 0, zoom: 1, alvo: [0, 0, 0], abrir: 0, velocidade: 1, encaixe: 0, claro: 0, rotulos: 0, foco: null, esconder: [],
};
const PI = Math.PI;
const PELAS_COSTAS: Parte[] = ['pulseira', 'fundo', 'rotor', 'pontes'];

export function capitulos(posicoes: Record<'tambor' | 'escape' | 'ancora' | 'balanco', [number, number]>): Capitulo[] {
  const em = (p: [number, number], z = -0.2): [number, number, number] => [p[0], p[1], z];
  return [
    {
      id: 'inicio',
      titulo: 'Calibre',
      texto: 'Um relógio mecânico, peça por peça. Os ponteiros marcam a sua hora.',
      pose: { ...base, az: -0.3, el: 0.16, zoom: 1.02, encaixe: 1 },
    },
    {
      id: 'camadas',
      titulo: 'Aberto em camadas',
      texto: 'Sem pilha e sem circuito. Só metal, pedras e uma mola.',
      pose: {
        ...base, az: 1.12, el: 0.2, zoom: 1.1, abrir: 1, rotulos: 1,
        esconder: ['caixa', 'pulseira'],
      },
    },
    {
      id: 'corda',
      titulo: 'A corda',
      texto: 'Uma mola enrolada dentro deste tambor guarda energia para quase dois dias.',
      pose: {
        ...base, az: PI - 0.3, el: 0.12, zoom: 0.4, alvo: em(posicoes.tambor, -0.1),
        foco: ['tambor'], esconder: PELAS_COSTAS,
      },
    },
    {
      id: 'rodas',
      titulo: 'As rodas',
      texto: 'Cada par de dentes muda a velocidade: uma volta por hora, uma por minuto. Aqui o tempo está 20 vezes mais rápido.',
      pose: {
        ...base, az: PI + 0.3, el: -0.2, zoom: 0.66, alvo: [0.1, -0.1, -0.2], velocidade: 20,
        foco: ['tambor', 'centro', 'terceira', 'quarta', 'escape'], esconder: [...PELAS_COSTAS, 'ancora', 'balanco'],
      },
    },
    {
      id: 'escape',
      titulo: 'O tique-taque',
      texto: 'A âncora solta a roda um dente de cada vez. É ela que impede a mola de se gastar de uma vez.',
      pose: {
        ...base, az: PI + 0.22, el: 0.3, zoom: 0.24, alvo: em(posicoes.ancora), velocidade: 0.07,
        foco: ['escape', 'ancora', 'balanco'], esconder: PELAS_COSTAS, fantasma: ['balanco', 'quarta', 'terceira'],
      },
    },
    {
      id: 'balanco',
      titulo: 'O coração',
      texto: 'O balanço vai e volta quatro vezes por segundo. Essa regularidade é o que mede o tempo.',
      pose: {
        ...base, az: PI - 0.55, el: -0.32, zoom: 0.34, alvo: em(posicoes.balanco, -0.3), velocidade: 0.12,
        foco: ['balanco', 'ancora'], esconder: PELAS_COSTAS,
      },
    },
    {
      id: 'rotor',
      titulo: 'Corda pelo pulso',
      texto: 'Meia lua de metal que pende com a gravidade. Cada movimento do braço enrola a mola.',
      pose: { ...base, az: PI + 0.34, el: 0.26, zoom: 0.92, encaixe: 1, esconder: ['pulseira'] },
    },
    {
      id: 'seu',
      titulo: 'Agora é seu',
      texto: 'Arraste para girar, toque numa peça e escolha as cores.',
      pose: { ...base, az: -0.22, el: 0.1, zoom: 1, encaixe: 1, claro: 1 },
    },
  ];
}

export type Estado = Omit<Pose, 'foco' | 'esconder' | 'fantasma'> & {
  opacidade: Record<Parte, number>;
  apagar: Record<Parte, number>;
};

const prende = (x: number) => Math.min(1, Math.max(0, x));
export const suave = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const meio = (a: number, b: number, u: number) => a + (b - a) * u;

/** `p` é a posição na história: 0 é o primeiro capítulo, 1 o segundo, e assim por diante. */
export function misturar(lista: Capitulo[], p: number): Estado {
  const limite = lista.length - 1;
  const q = Math.min(limite, Math.max(0, p));
  const i = Math.min(Math.floor(q), limite - 1);
  // perto de cada capítulo a cena para um instante; o movimento acontece no meio do caminho
  const u = suave(prende((q - i - 0.14) / 0.72));
  const a = lista[i].pose;
  const b = lista[i + 1].pose;
  const visto = (pose: Pose, parte: Parte) => (pose.esconder.includes(parte) ? 0 : pose.fantasma?.includes(parte) ? 0.12 : 1);
  const opacidade = {} as Record<Parte, number>;
  const apagar = {} as Record<Parte, number>;
  for (const parte of PARTES) {
    opacidade[parte] = meio(visto(a, parte), visto(b, parte), u);
    apagar[parte] = meio(a.foco && !a.foco.includes(parte) ? 1 : 0, b.foco && !b.foco.includes(parte) ? 1 : 0, u);
  }
  return {
    az: meio(a.az, b.az, u),
    el: meio(a.el, b.el, u),
    zoom: meio(a.zoom, b.zoom, u),
    alvo: [meio(a.alvo[0], b.alvo[0], u), meio(a.alvo[1], b.alvo[1], u), meio(a.alvo[2], b.alvo[2], u)],
    abrir: meio(a.abrir, b.abrir, u),
    velocidade: meio(a.velocidade, b.velocidade, u),
    encaixe: meio(a.encaixe, b.encaixe, u),
    claro: meio(a.claro, b.claro, u),
    rotulos: meio(a.rotulos, b.rotulos, u),
    opacidade,
    apagar,
  };
}
