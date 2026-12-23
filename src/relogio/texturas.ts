// Acabamentos de relojoaria desenhados em canvas, sem nenhuma imagem externa.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { TAU } from './engrenagens.ts';

function tela(lado: number, desenhar: (g: CanvasRenderingContext2D, lado: number) => void, cor = false) {
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  desenhar(c.getContext('2d')!, lado);
  const t = new CanvasTexture(c);
  t.anisotropy = 8;
  if (cor) t.colorSpace = SRGBColorSpace;
  return t;
}

// Sorteio fixo: a textura sai igual em toda visita.
function sorteio(semente: number) {
  return () => (semente = (semente * 16807) % 2147483647) / 2147483647;
}

/** Côtes de Genève: as faixas onduladas das pontes. */
export function faixas() {
  const t = tela(512, (g, n) => {
    const largura = n / 6;
    for (let i = -2; i < 8; i++) {
      const grad = g.createLinearGradient(i * largura, 0, (i + 1) * largura, 0);
      grad.addColorStop(0, '#f4f4f4');
      grad.addColorStop(0.55, '#8c8c8c');
      grad.addColorStop(1, '#d0d0d0');
      g.fillStyle = grad;
      g.fillRect(i * largura, 0, largura + 1, n);
    }
    const r = sorteio(7);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.14})`;
      g.fillRect(r() * n, r() * n, 1, 2 + r() * 14);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Perlage: círculos sobrepostos da platina. */
export function perlage() {
  const t = tela(1024, (g, n) => {
    g.fillStyle = '#b4b4b4';
    g.fillRect(0, 0, n, n);
    const passo = 44;
    for (let y = 0, linha = 0; y < n + passo; y += passo * 0.82, linha++) {
      for (let x = (linha % 2) * (passo / 2); x < n + passo; x += passo) {
        const grad = g.createRadialGradient(x, y, 1, x, y, passo * 0.72);
        grad.addColorStop(0, '#efefef');
        grad.addColorStop(0.6, '#9b9b9b');
        grad.addColorStop(1, '#d6d6d6');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x, y, passo * 0.68, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(70,70,70,0.35)';
        for (let r = 6; r < passo * 0.66; r += 5) {
          g.beginPath();
          g.arc(x, y, r, r, r + 4);
          g.stroke();
        }
      }
    }
  });
  return t;
}

/** Aço escovado. */
export function escovado() {
  const t = tela(512, (g, n) => {
    g.fillStyle = '#c4c4c4';
    g.fillRect(0, 0, n, n);
    const r = sorteio(11);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.3})` : `rgba(60,60,60,${r() * 0.25})`;
      g.fillRect(r() * n, r() * n, 20 + r() * 120, 1);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function pintarCouro(c: HTMLCanvasElement, cor: string) {
  const g = c.getContext('2d')!;
  const { width: w, height: h } = c;
  g.fillStyle = cor;
  g.fillRect(0, 0, w, h);
  const r = sorteio(3);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    g.beginPath();
    g.ellipse(r() * w, r() * h, 1 + r() * 3.2, 1 + r() * 2.2, r() * TAU, 0, TAU);
    g.fill();
  }
  // costura
  g.strokeStyle = 'rgba(245,235,215,0.85)';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.setLineDash([14, 12]);
  for (const x of [w * 0.09, w * 0.91]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
}

export function couro(cor: string) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  pintarCouro(c, cor);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** O mostrador. `base` é a cor do fundo e `tinta` a cor do que é impresso. */
export function pintarMostrador(c: HTMLCanvasElement, base: string, tinta: string) {
  const g = c.getContext('2d')!;
  const n = c.width;
  const m = n / 2;
  g.fillStyle = base;
  g.fillRect(0, 0, n, n);
  // acabamento "raio de sol"
  const r = sorteio(5);
  for (let i = 0; i < 900; i++) {
    const a = r() * TAU;
    g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.07})` : `rgba(0,0,0,${r() * 0.07})`;
    g.lineWidth = 1 + r() * 3;
    g.beginPath();
    g.moveTo(m, m);
    g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m);
    g.stroke();
  }
  g.strokeStyle = tinta;
  g.fillStyle = tinta;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    g.lineWidth = i % 5 === 0 ? n * 0.005 : n * 0.0022;
    g.beginPath();
    g.moveTo(m + Math.sin(a) * m * 0.92, m - Math.cos(a) * m * 0.92);
    g.lineTo(m + Math.sin(a) * m * 0.958, m - Math.cos(a) * m * 0.958);
    g.stroke();
  }
  // contador dos segundos, no lugar das 6 horas
  const cy = m + m * (0.635 / 1.8);
  const raio = m * (0.36 / 1.8);
  for (let r = raio * 0.16; r < raio * 0.82; r += n * 0.0045) {
    g.strokeStyle = 'rgba(128,128,128,0.16)';
    g.lineWidth = n * 0.0016;
    g.beginPath();
    g.arc(m, cy, r, 0, TAU);
    g.stroke();
  }
  g.strokeStyle = tinta;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    g.lineWidth = i % 15 === 0 ? n * 0.004 : n * 0.0016;
    g.beginPath();
    g.moveTo(m + Math.sin(a) * raio * (i % 5 === 0 ? 0.82 : 0.9), cy - Math.cos(a) * raio * (i % 5 === 0 ? 0.82 : 0.9));
    g.lineTo(m + Math.sin(a) * raio, cy - Math.cos(a) * raio);
    g.stroke();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `500 ${n * 0.082}px "Jost Variable", sans-serif`;
  for (const [texto, a] of [['12', 0], ['3', 0.25], ['9', 0.75]] as const) {
    g.fillText(texto, m + Math.sin(a * TAU) * m * 0.63, m - Math.cos(a * TAU) * m * 0.63);
  }
  g.font = `600 ${n * 0.046}px "Jost Variable", sans-serif`;
  g.letterSpacing = `${n * 0.012}px`;
  g.fillText('CALIBRE', m, m * 0.6);
  g.font = `400 ${n * 0.022}px "Jost Variable", sans-serif`;
  g.letterSpacing = `${n * 0.004}px`;
  g.fillText('AUTOMÁTICO', m, m * 0.69);
  g.letterSpacing = '0px';
}

export function sombraSuave() {
  return tela(256, (g, n) => {
    const grad = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0.42)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
  });
}
