# Calibre

Um relógio mecânico em 3D que se desmonta enquanto você rola a página.

**Ver no ar:** https://vinicius-calegari.github.io/Calibre/

![Calibre](public/og.jpg)

## O que tem

- Oito capítulos ligados à rolagem: o relógio abre em camadas e a câmera vai até a mola, as rodas, o escape, o balanço e o rotor.
- Os ponteiros marcam a hora de quem está vendo, e são movidos pelas mesmas rodas que aparecem por dentro.
- Trem de engrenagens com contagem de dentes real: uma volta por hora no eixo do centro, uma por minuto no dos segundos.
- Rotor que obedece à gravidade quando o relógio gira, e enrola a mola.
- No fim, dá para trocar cores, girar, tocar nas peças, ouvir o tique-taque e salvar uma foto. As cores vão no endereço da página.

Tudo é desenhado pelo código: não há modelo 3D, imagem ou áudio baixado.

## Como o código se divide

| Pasta | O que tem |
| --- | --- |
| `src/relogio/engrenagens.ts` | A matemática: dentes, velocidades e encaixe. Sem nada de 3D. |
| `src/relogio/` | As peças, os materiais, as texturas, o estúdio de luz e a cena. |
| `src/historia/roteiro.ts` | Onde a câmera fica e o que aparece em cada capítulo, em forma de dados. |
| `src/App.tsx` | A página, as animações de texto e os controles. |

## Rodar no computador

```bash
npm install
npm run dev
```

`npm test` confere a matemática das engrenagens e o roteiro.

Feito com React, TypeScript, Three.js, GSAP e Vite, com ajuda do Claude Code.
