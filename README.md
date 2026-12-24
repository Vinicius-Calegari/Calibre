# Calibre

Um relógio mecânico em 3D que se desmonta enquanto você rola a página.

**Ver no ar:** https://vinicius-calegari.github.io/Calibre/

![Calibre](public/og.jpg)

## Um teste com IA

Fiz esta animação para testar até onde a inteligência artificial ajuda a construir uma experiência 3D interativa. Os conceitos envolvidos:

- **IA generativa e LLM (modelo de linguagem de grande porte):** um modelo que gera código a partir de instruções em linguagem natural.
- **Engenharia de prompt:** descrever o resultado esperado com clareza, com objetivo, restrições e critério de pronto (por exemplo, "nenhum modelo 3D, imagem ou áudio baixado").
- **Contexto:** dar ao modelo o que ele precisa saber do projeto, como a estrutura das pastas e a matemática das engrenagens.
- **Human-in-the-loop:** a IA propõe e uma pessoa avalia, corrige e decide o que fica.
- **Alucinação:** o modelo pode afirmar ou gerar algo errado com segurança, por isso o resultado precisa ser conferido. Aqui, `npm test` verifica a matemática das engrenagens e o roteiro.

A IA entra no processo de criação. A animação em si roda no navegador com Three.js e GSAP, sem chamar nenhum modelo.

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

Feito com React, TypeScript, Three.js, GSAP e Vite.
