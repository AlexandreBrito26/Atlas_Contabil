export type TipoMudanca = 'novo' | 'melhoria' | 'correcao'

export interface Versao { versao: string; data: string; titulo: string; mudancas: { tipo: TipoMudanca; texto: string }[] }

/** Changelog. Versão nova vai no TOPO. Use: novo, melhoria, correcao. */
export const CHANGELOG: Versao[] = [
  {
    versao: '0.2.0', data: '2026-12-03', titulo: 'Planos e novidades',
    mudancas: [
      { tipo: 'novo', texto: 'Planos Grátis e Pro, com página de comparação.' },
      { tipo: 'novo', texto: 'Plano Grátis: até 3 funcionários, 10 notas por mês e 20 lançamentos manuais.' },
      { tipo: 'novo', texto: 'Página de novidades (esta) com o histórico de versões.' },
      { tipo: 'melhoria', texto: 'Avisos claros quando um limite do plano é atingido.' },
    ],
  },
  {
    versao: '0.1.0', data: '2026-12-03', titulo: 'Primeira versão',
    mudancas: [
      { tipo: 'novo', texto: 'Abas de DP, Contábil, Fiscal e IBS/CBS no mesmo sistema, sem trocar de página.' },
      { tipo: 'novo', texto: 'Dados compartilhados: a folha e as notas geram lançamentos no Contábil automaticamente.' },
      { tipo: 'novo', texto: 'Folha com INSS e IRRF 2026 (isenção até R$ 5.000), FGTS e encargos.' },
      { tipo: 'novo', texto: 'Calculadora de ICMS: interestadual, DIFAL, FCP, redução de base e ST.' },
      { tipo: 'novo', texto: 'Apuração separada de IBS e CBS e simulação da reforma tributária.' },
      { tipo: 'novo', texto: 'Cada módulo abre em outra aba do navegador, sincronizando os dados.' },
    ],
  },
]

export const VERSAO_ATUAL = CHANGELOG[0].versao
