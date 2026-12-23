// A matemática do mecanismo, sem nada de 3D: quem gira quem, em que velocidade e onde os dentes se encaixam.

export type Ponto = [number, number];
export const TAU = Math.PI * 2;

export const BATIDAS_POR_SEGUNDO = 8; // balanço de 4 Hz (28.800 por hora)
export const DENTES_ESCAPE = 20;

export type Eixo = 'tambor' | 'centro' | 'terceira' | 'quarta' | 'escape';

/** Contagem de dentes de um calibre comum: roda grande de um eixo move o pinhão do seguinte. */
export const TREM: Record<Eixo, { roda: number; pinhao: number; raio: number; raioPinhao: number }> = {
  tambor: { roda: 72, pinhao: 0, raio: 0.62, raioPinhao: 0 },
  centro: { roda: 80, pinhao: 12, raio: 0.56, raioPinhao: 0.1033 },
  terceira: { roda: 75, pinhao: 10, raio: 0.48, raioPinhao: 0.07 },
  quarta: { roda: 96, pinhao: 10, raio: 0.46, raioPinhao: 0.064 },
  escape: { roda: DENTES_ESCAPE, pinhao: 8, raio: 0.2, raioPinhao: 0.0383 },
};

export const ORDEM: Eixo[] = ['tambor', 'centro', 'terceira', 'quarta', 'escape'];

/** Gira a planta toda para o eixo dos segundos cair na posição das 6 horas. */
export const GIRO_PLANTA = -29;
export const girar = ([x, y]: Ponto): Ponto => {
  const a = (GIRO_PLANTA * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

const de = (a: Ponto, distancia: number, graus: number): Ponto => [
  a[0] + distancia * Math.cos((graus * Math.PI) / 180),
  a[1] + distancia * Math.sin((graus * Math.PI) / 180),
];
const soma = (a: Eixo, b: Eixo) => TREM[a].raio + TREM[b].raioPinhao;

const centro: Ponto = [0, 0];
const tambor = de(centro, soma('tambor', 'centro'), 120);
const terceira = de(centro, soma('centro', 'terceira'), -10);
const quarta = de(terceira, soma('terceira', 'quarta'), -125);
const escape = de(quarta, soma('quarta', 'escape'), 190);

/** Onde fica cada eixo. A distância entre dois que se engrenam é a soma dos raios. */
export const POSICAO: Record<Eixo, Ponto> = {
  tambor: girar(tambor),
  centro,
  terceira: girar(terceira),
  quarta: girar(quarta),
  escape: girar(escape),
};
export const BALANCO: Ponto = girar(de(escape, 0.62, 170));
export const ANCORA: Ponto = girar(de(escape, 0.27, 170));

/** Quantas voltas o eixo dá por segundo (o sinal é o sentido). */
export function voltasPorSegundo(eixo: Eixo): number {
  let v = BATIDAS_POR_SEGUNDO / (DENTES_ESCAPE * 2); // cada batida avança meio dente
  for (let i = ORDEM.length - 1; ORDEM[i] !== eixo; i--) {
    const movido = TREM[ORDEM[i]];
    const motor = TREM[ORDEM[i - 1]];
    v *= -movido.pinhao / motor.roda;
  }
  return v;
}

const suave = (x: number) => x * x * (3 - 2 * x);

/** O relógio não anda liso: avança um passo a cada batida e espera. */
export function tempoDoEscape(t: number): number {
  const batida = t * BATIDAS_POR_SEGUNDO;
  const inteira = Math.floor(batida);
  return (inteira + suave(Math.min(1, (batida - inteira) / 0.28))) / BATIDAS_POR_SEGUNDO;
}

export const anguloDoEixo = (eixo: Eixo, t: number) => voltasPorSegundo(eixo) * TAU * tempoDoEscape(t);

export const anguloDoBalanco = (t: number) => 4.4 * Math.sin(TAU * (BATIDAS_POR_SEGUNDO / 2) * t);

/** A âncora troca de lado a cada batida. */
export function anguloDaAncora(t: number): number {
  const batida = t * BATIDAS_POR_SEGUNDO;
  const inteira = Math.floor(batida);
  const lado = inteira % 2 === 0 ? 1 : -1;
  return 0.13 * lado * (2 * suave(Math.min(1, (batida - inteira) / 0.2)) - 1);
}

/**
 * Giro inicial da roda movida para o dente dela cair no vão da outra.
 * `direcao` é o ângulo da roda motora até a movida.
 */
export function faseDeEncaixe(faseMotora: number, dentesMotora: number, dentesMovida: number, direcao: number): number {
  const u = ((direcao - faseMotora) * dentesMotora) / TAU;
  return direcao + Math.PI - ((0.5 - u) * TAU) / dentesMovida;
}

/** Contorno de uma engrenagem, com o dente 0 no ângulo 0. */
export function contornoDaEngrenagem(dentes: number, raio: number): Ponto[] {
  const modulo = (2 * raio) / dentes;
  const passo = TAU / dentes;
  const fora = raio + modulo * 0.9;
  const fundo = raio - modulo * 1.15;
  const perfil: [number, number][] = [
    [-0.36, fundo],
    [-0.23, raio],
    [-0.13, fora],
    [0.13, fora],
    [0.23, raio],
    [0.36, fundo],
  ];
  const pontos: Ponto[] = [];
  for (let i = 0; i < dentes; i++) {
    for (const [fracao, r] of perfil) {
      const a = (i + fracao) * passo;
      pontos.push([r * Math.cos(a), r * Math.sin(a)]);
    }
  }
  return pontos;
}

/** Envoltória de vários círculos: o formato de uma ponte que cobre alguns eixos. */
export function envoltoria(circulos: { p: Ponto; r: number }[]): Ponto[] {
  const pontos: Ponto[] = [];
  for (const { p, r } of circulos) {
    for (let i = 0; i < 40; i++) pontos.push([p[0] + r * Math.cos((i / 40) * TAU), p[1] + r * Math.sin((i / 40) * TAU)]);
  }
  pontos.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cruz = (o: Ponto, a: Ponto, b: Ponto) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const metade = (lista: Ponto[]) => {
    const casco: Ponto[] = [];
    for (const p of lista) {
      while (casco.length > 1 && cruz(casco[casco.length - 2], casco[casco.length - 1], p) <= 0) casco.pop();
      casco.push(p);
    }
    casco.pop();
    return casco;
  };
  return [...metade(pontos), ...metade([...pontos].reverse())];
}
