export type PlanoId = 'gratis' | 'pro'

export interface Limites {
  funcionarios: number | null
  notasPorMes: number | null
  lancamentosManuais: number | null
  icmsAvancado: boolean // DIFAL, FCP, ST, redução de base
  reforma: boolean // aba IBS/CBS
  backup: boolean // exportar/importar
  dre: boolean
}

export interface Plano { id: PlanoId; nome: string; preco: string; nota: string; limites: Limites; itens: string[] }

export const PLANOS: Record<PlanoId, Plano> = {
  gratis: {
    id: 'gratis', nome: 'Grátis', preco: 'R$ 0', nota: 'para sempre',
    limites: { funcionarios: 3, notasPorMes: 10, lancamentosManuais: 20, icmsAvancado: false, reforma: false, backup: false, dre: false },
    itens: ['Até 3 funcionários', 'Até 10 notas por mês', 'Até 20 lançamentos manuais', 'Calculadora de ICMS básica', 'Sem IBS/CBS, DRE e backup'],
  },
  pro: {
    id: 'pro', nome: 'Pro', preco: 'R$ 49,90', nota: 'por mês (valor de exemplo)',
    limites: { funcionarios: null, notasPorMes: null, lancamentosManuais: null, icmsAvancado: true, reforma: true, backup: true, dre: true },
    itens: ['Funcionários ilimitados', 'Notas ilimitadas', 'Lançamentos ilimitados', 'ICMS completo: DIFAL, FCP, ST e redução de base', 'Aba IBS/CBS com simulação', 'DRE e backup'],
  },
}

/** null = sem limite. Retorna mensagem de bloqueio ou null se pode. */
export function checaLimite(limite: number | null, usados: number, oque: string): string | null {
  if (limite === null || usados < limite) return null
  return `O plano Grátis permite até ${limite} ${oque}. Assine o Pro para liberar.`
}
