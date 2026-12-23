// As escolhas do "monte o seu" e como elas vão para o endereço da página.

export const MOSTRADORES = {
  marinho: { nome: 'Azul-marinho', base: '#15305c', tinta: '#eef2fa' },
  preto: { nome: 'Preto', base: '#121316', tinta: '#ecece8' },
  verde: { nome: 'Verde', base: '#12402f', tinta: '#edf3ec' },
  salmao: { nome: 'Salmão', base: '#dc9f7f', tinta: '#35190d' },
  prata: { nome: 'Prata', base: '#dcdfe2', tinta: '#15171b' },
} as const;

export const CAIXAS = {
  aco: { nome: 'Aço', escovado: '#d9dde2', polido: '#e9ecf0' },
  ouro: { nome: 'Ouro', escovado: '#e0b96c', polido: '#f2d28c' },
  rose: { nome: 'Ouro rosé', escovado: '#d79c84', polido: '#eab7a0' },
  grafite: { nome: 'Grafite', escovado: '#74777d', polido: '#969aa2' },
} as const;

export const PULSEIRAS = {
  marrom: { nome: 'Marrom', cor: '#5a3826' },
  preta: { nome: 'Preta', cor: '#19181c' },
  azul: { nome: 'Azul', cor: '#1e325a' },
  verde: { nome: 'Verde', cor: '#213f32' },
} as const;

export type Escolha = {
  mostrador: keyof typeof MOSTRADORES;
  caixa: keyof typeof CAIXAS;
  pulseira: keyof typeof PULSEIRAS;
};

export const PADRAO: Escolha = { mostrador: 'marinho', caixa: 'aco', pulseira: 'marrom' };

export const paraEndereco = (e: Escolha) => `#${e.mostrador}/${e.caixa}/${e.pulseira}`;

export function doEndereco(hash: string): Escolha {
  const [m, c, p] = hash.replace(/^#/, '').split('/');
  const de = <T extends object>(tabela: T, chave: string | undefined, padrao: keyof T) =>
    chave && Object.hasOwn(tabela, chave) ? (chave as keyof T) : padrao;
  return {
    mostrador: de(MOSTRADORES, m, PADRAO.mostrador),
    caixa: de(CAIXAS, c, PADRAO.caixa),
    pulseira: de(PULSEIRAS, p, PADRAO.pulseira),
  };
}
