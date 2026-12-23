import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { Vector3 } from 'three';
import { criarCena, HISTORIA, ROTULOS, type Cena, type Quadro } from './relogio/cena.ts';
import { MOSTRADORES, CAIXAS, PULSEIRAS, doEndereco, paraEndereco, type Escolha } from './historia/opcoes.ts';
import { BATIDAS_POR_SEGUNDO } from './relogio/engrenagens.ts';
import './App.css';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const ULTIMO = HISTORIA.length - 1;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEMPOS = [
  { nome: 'Câmera lenta', v: 0.1 },
  { nome: 'Normal', v: 1 },
  { nome: 'Acelerado', v: 30 },
];

export default function App() {
  const raiz = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const historia = useRef<HTMLElement>(null);
  const cena = useRef<Cena | null>(null);
  const rotulos = useRef<(HTMLDivElement | null)[]>([]);
  const dica = useRef<HTMLDivElement>(null);
  const medidorCorda = useRef<HTMLSpanElement>(null);
  const batidas = useRef<HTMLSpanElement>(null);

  const [capitulo, setCapitulo] = useState(0);
  const [escolha, setEscolha] = useState<Escolha>(() => doEndereco(location.hash));
  const [som, setSom] = useState(false);
  const [costas, setCostas] = useState(false);
  const [tempo, setTempo] = useState(1);
  const [falhou] = useState(() => !document.createElement('canvas').getContext('webgl2'));
  const [pronto, setPronto] = useState(false);
  const capituloAtual = useRef(0);

  // A cena 3D vive fora do React: aqui só se cria, se alimenta e se desliga.
  useEffect(() => {
    const chegada = performance.now();
    const ponto = new Vector3();
    let claroAntes = -1;

    function aoDesenhar({ estado, corda, capitulo }: Quadro) {
      if (capitulo !== capituloAtual.current) {
        capituloAtual.current = capitulo;
        setCapitulo(capitulo);
      }
      if (Math.abs(estado.claro - claroAntes) > 0.004) {
        claroAntes = estado.claro;
        raiz.current?.style.setProperty('--claro', estado.claro.toFixed(3));
        raiz.current?.classList.toggle('clara', estado.claro > 0.55);
      }
      const forte = Math.max(0, (estado.rotulos - 0.7) / 0.3);
      ROTULOS.forEach((r, i) => {
        const el = rotulos.current[i];
        if (!el) return;
        el.style.opacity = String(forte);
        if (!forte || !cena.current) return;
        cena.current.projetar(r.parte, r.em, ponto);
        el.style.transform = `translate(${ponto.x}px, ${ponto.y}px)`;
      });
      if (medidorCorda.current) medidorCorda.current.textContent = `${Math.round(corda * 100)}%`;
      if (batidas.current) {
        const n = Math.floor(((performance.now() - chegada) / 1000) * BATIDAS_POR_SEGUNDO);
        batidas.current.textContent = n.toLocaleString('pt-BR');
      }
    }

    if (falhou) return;
    cena.current = criarCena(tela.current!, { aoDesenhar, movimentoReduzido: semMovimento });
    let vivo = true;
    Promise.all([document.fonts.load('500 40px "Jost Variable"'), document.fonts.load('600 40px "Jost Variable"')])
      .catch(() => undefined)
      .then(() => {
        if (!vivo) return;
        cena.current?.escolher(doEndereco(location.hash));
        setPronto(true);
      });
    return () => {
      vivo = false;
      cena.current?.fechar();
      cena.current = null;
    };
  }, [falhou]);

  useEffect(() => {
    if (!pronto) return;
    cena.current?.escolher(escolha);
    if (location.hash || capituloAtual.current === ULTIMO) history.replaceState(null, '', paraEndereco(escolha));
  }, [escolha, pronto]);

  // O texto diz à cena quanto espaço ocupa, e o relógio se ajeita no que sobra.
  useEffect(() => {
    if (!pronto) return;
    const legendas = [...raiz.current!.querySelectorAll<HTMLElement>('.legenda')];
    const medir = () => {
      const h = raiz.current!.querySelector<HTMLElement>('.legendas')!.clientHeight;
      cena.current?.reservar(
        legendas.map((l) => {
          const titulo = l.querySelector<HTMLElement>('.titulo')!;
          if (l.classList.contains('inicio')) {
            const texto = l.querySelector<HTMLElement>('p')!;
            return { topo: titulo.offsetTop + titulo.offsetHeight, base: h - (l.offsetTop + texto.offsetTop), direita: 0 };
          }
          // em tela larga o painel final fica ao lado do relógio
          if (l.offsetWidth < innerWidth * 0.7) return { topo: 56, base: 0, direita: l.offsetWidth };
          return { topo: 56, base: h - (l.offsetTop + titulo.offsetTop) + 12, direita: 0 };
        }),
      );
    };
    const observador = new ResizeObserver(medir);
    observador.observe(raiz.current!.querySelector('.legendas')!);
    legendas.forEach((l) => observador.observe(l));
    medir();
    return () => observador.disconnect();
  }, [pronto]);

  // Rolagem: um único gatilho diz em que ponto da história estamos.
  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: historia.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => cena.current?.irPara(s.progress * ULTIMO),
        onRefresh: (s) => cena.current?.irPara(s.progress * ULTIMO),
      });
    },
    { scope: raiz },
  );

  // Cada legenda entra letra por letra quando o capítulo dela chega.
  const letrasAtuais = useRef<SplitText | null>(null);
  useGSAP(
    () => {
      letrasAtuais.current?.revert();
      letrasAtuais.current = null;
      gsap.utils.toArray<HTMLElement>('.legenda').forEach((legenda, i) => {
        const ativa = i === capitulo;
        legenda.classList.toggle('ativa', ativa);
        if (semMovimento) {
          gsap.set(legenda, { opacity: ativa ? 1 : 0 });
          return;
        }
        if (!ativa) {
          gsap.to(legenda, { opacity: 0, duration: 0.3, ease: 'power2.in', overwrite: true });
          return;
        }
        const letras = SplitText.create(legenda.querySelector('.titulo'), { type: 'words,chars', mask: 'chars' });
        letrasAtuais.current = letras;
        gsap.to(legenda, { opacity: 1, duration: 0.2, overwrite: true });
        gsap.fromTo(letras.chars, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.028, ease: 'expo.out', delay: 0.05 });
        gsap.fromTo(legenda.querySelectorAll('.entra'), { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, delay: 0.2, ease: 'power3.out', overwrite: true });
      });
    },
    { scope: raiz, dependencies: [capitulo] },
  );

  // Mouse e toque: girar, apontar e tocar nas peças.
  useEffect(() => {
    const nomear = (x: number, y: number, pode: boolean) => {
      const el = dica.current;
      if (!el || !cena.current) return;
      const parte = pode ? cena.current.parteEm(x, y) : null;
      cena.current.destacar(parte);
      el.textContent = parte ? cena.current.nomeDe(parte) : '';
      el.style.opacity = parte ? '1' : '0';
      el.style.transform = `translate(${Math.min(x, innerWidth - 90)}px, ${y}px)`;
      document.body.style.cursor = parte ? 'pointer' : '';
    };
    const interativo = () => capituloAtual.current === 1 || capituloAtual.current === ULTIMO;
    const noControle = (e: Event) => (e.target as Element).closest('button, a, input, .painel, .topo');

    const mover = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') cena.current?.apontar(e.clientX, e.clientY);
      cena.current?.arrastar(e.clientX, e.clientY);
      if (e.pointerType === 'mouse') nomear(e.clientX, e.clientY, interativo() && !noControle(e) && !e.buttons);
    };
    const descer = (e: PointerEvent) => {
      if (capituloAtual.current === ULTIMO && !noControle(e) && e.button === 0) cena.current?.pegar(e.clientX, e.clientY);
    };
    const subir = (e: PointerEvent) => {
      const toque = cena.current?.soltar();
      if (e.pointerType !== 'mouse' && interativo() && !noControle(e) && toque !== false) nomear(e.clientX, e.clientY, true);
    };
    const cancelar = () => void cena.current?.soltar();
    const rolou = () => {
      if (dica.current?.textContent) nomear(0, 0, false);
    };
    addEventListener('pointermove', mover);
    addEventListener('pointerdown', descer);
    addEventListener('pointerup', subir);
    addEventListener('pointercancel', cancelar);
    addEventListener('scroll', rolou, { passive: true });
    return () => {
      removeEventListener('pointermove', mover);
      removeEventListener('pointerdown', descer);
      removeEventListener('pointerup', subir);
      removeEventListener('pointercancel', cancelar);
      removeEventListener('scroll', rolou);
      document.body.style.cursor = '';
    };
  }, []);

  const irAo = useCallback((i: number) => {
    const el = historia.current!;
    const percurso = el.offsetHeight - innerHeight;
    scrollTo({ top: el.offsetTop + (percurso * i) / ULTIMO, behavior: semMovimento ? 'auto' : 'smooth' });
  }, []);

  const salvarFoto = () => {
    const fundo = getComputedStyle(raiz.current!.querySelector('.fundo')!).backgroundColor;
    const a = document.createElement('a');
    a.href = cena.current!.foto(fundo);
    a.download = `calibre-${escolha.mostrador}-${escolha.caixa}.png`;
    a.click();
  };

  const final = capitulo === ULTIMO;

  return (
    <div ref={raiz} className={`app${pronto ? ' pronto' : ''}`} style={{ '--claro': 0 } as CSSProperties}>
      <div className="fundo" />
      <canvas ref={tela} aria-label="Relógio mecânico em três dimensões" role="img" />
      {falhou && <p className="aviso">Este navegador não conseguiu abrir o 3D. Tente em outro navegador ou aparelho.</p>}

      <header className="topo">
        <button type="button" className="marca" onClick={() => irAo(0)}>Calibre</button>
        <div>
          <button type="button" aria-pressed={som} onClick={() => void cena.current?.alternarSom().then(setSom)}>
            {som ? 'Som ligado' : 'Ouvir'}
          </button>
          <button type="button" onClick={() => irAo(ULTIMO)} hidden={final}>Montar o meu</button>
        </div>
      </header>

      <nav className="pontos" aria-label="Capítulos">
        {HISTORIA.map((c, i) => (
          <button key={c.id} type="button" aria-label={c.titulo} aria-current={i === capitulo} onClick={() => irAo(i)} />
        ))}
      </nav>

      <div className="rotulos" aria-hidden="true">
        {ROTULOS.map((r, i) => (
          <div key={r.texto} ref={(el) => { rotulos.current[i] = el; }} className={i % 2 ? 'abaixo' : 'acima'}>
            <span>{r.texto}</span>
          </div>
        ))}
      </div>
      <div ref={dica} className="dica" role="status" />

      <div className="legendas">
        {HISTORIA.map((c, i) => (
          <article key={c.id} className={`legenda ${c.id}`}>
            {i === 0 ? <h1 className="titulo">{c.titulo}</h1> : <h2 className="titulo">{c.titulo}</h2>}
            {c.id !== 'seu' && <p className="entra">{c.texto}</p>}
            {c.id === 'inicio' && <p className="entra role">Role para desmontar</p>}
            {c.id === 'balanco' && (
              <p className="entra numero"><span ref={batidas}>0</span> batidas desde que você chegou</p>
            )}
            {c.id === 'rotor' && (
              <p className="entra numero">Corda em <span ref={medidorCorda}>72%</span></p>
            )}
            {c.id === 'seu' && (
              <div className="painel entra" inert={!final}>
                <p>{c.texto}</p>
                <Cores rotulo="Mostrador" opcoes={MOSTRADORES} cor={(o) => o.base} atual={escolha.mostrador}
                  escolher={(mostrador) => setEscolha({ ...escolha, mostrador })} />
                <Cores rotulo="Caixa" opcoes={CAIXAS} cor={(o) => o.polido} atual={escolha.caixa}
                  escolher={(caixa) => setEscolha({ ...escolha, caixa })} />
                <Cores rotulo="Pulseira" opcoes={PULSEIRAS} cor={(o) => o.cor} atual={escolha.pulseira}
                  escolher={(pulseira) => setEscolha({ ...escolha, pulseira })} />
                <div className="tempo" role="group" aria-label="Velocidade do tempo">
                  {TEMPOS.map((t) => (
                    <button key={t.nome} type="button" aria-pressed={tempo === t.v}
                      onClick={() => { setTempo(t.v); cena.current?.velocidade(t.v); }}>{t.nome}</button>
                  ))}
                </div>
                <div className="acoes">
                  <button type="button" aria-pressed={costas}
                    onClick={() => { setCostas(!costas); cena.current?.virar(!costas); }}>
                    {costas ? 'Ver a frente' : 'Ver o fundo'}
                  </button>
                  <button type="button" onClick={salvarFoto}>Salvar foto</button>
                </div>
                <small>
                  Projeto de Vinícius Calegari · <a href="https://github.com/Vinicius-Calegari/Calibre">Código</a>
                </small>
              </div>
            )}
          </article>
        ))}
      </div>

      <main ref={historia} className="historia">
        {HISTORIA.map((c) => <section key={c.id} id={c.id} />)}
      </main>
    </div>
  );
}

function Cores<T extends Record<string, { nome: string }>>({ rotulo, opcoes, cor, atual, escolher }: {
  rotulo: string;
  opcoes: T;
  cor: (o: T[keyof T]) => string;
  atual: keyof T;
  escolher: (chave: keyof T) => void;
}) {
  return (
    <div className="cores" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      {(Object.keys(opcoes) as (keyof T & string)[]).map((chave) => (
        <button key={chave} type="button" title={opcoes[chave].nome} aria-label={opcoes[chave].nome}
          aria-pressed={atual === chave} style={{ '--cor': cor(opcoes[chave] as T[keyof T]) } as CSSProperties}
          onClick={() => escolher(chave)} />
      ))}
    </div>
  );
}
