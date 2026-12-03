/**
 * Tabelas e cálculos tributários (vigência 2026).
 * Confira sempre com a fonte oficial antes de usar em folha ou guia real.
 * Para atualizar no ano seguinte, troque só as constantes deste arquivo.
 */

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const pct = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`

/* ---------------- DP: INSS, IRRF, FGTS ---------------- */

export const SALARIO_MINIMO_2026 = 1621
/** INSS empregado 2026 (progressivo por faixa). Teto R$ 8.475,55. */
export const INSS_2026 = [
  { ate: 1621.0, aliq: 0.075 },
  { ate: 2902.84, aliq: 0.09 },
  { ate: 4354.27, aliq: 0.12 },
  { ate: 8475.55, aliq: 0.14 },
]

export function inssEmpregado(base: number): number {
  let total = 0
  let piso = 0
  for (const f of INSS_2026) {
    if (base <= piso) break
    total += (Math.min(base, f.ate) - piso) * f.aliq
    piso = f.ate
  }
  return round2(total)
}

/** IRRF mensal 2026: tabela progressiva + redução da Lei 15.270/2025. */
export const IRRF_2026 = [
  { ate: 2428.8, aliq: 0, deduz: 0 },
  { ate: 2826.65, aliq: 0.075, deduz: 182.16 },
  { ate: 3751.05, aliq: 0.15, deduz: 394.16 },
  { ate: 4664.68, aliq: 0.225, deduz: 675.49 },
  { ate: Infinity, aliq: 0.275, deduz: 908.73 },
]
export const DEDUCAO_DEPENDENTE = 189.59

/** Redução mensal (Lei 15.270/2025): zera até R$ 5.000; decrescente até R$ 7.350. */
export function reducaoIrrf(rendimentoTributavel: number, impostoTabela: number): number {
  if (rendimentoTributavel <= 5000) return impostoTabela
  if (rendimentoTributavel <= 7350) return Math.min(impostoTabela, Math.max(0, 978.62 - 0.133145 * rendimentoTributavel))
  return 0
}

export function irrf(rendimentoTributavel: number, inss: number, dependentes = 0) {
  const base = Math.max(0, rendimentoTributavel - inss - dependentes * DEDUCAO_DEPENDENTE)
  const faixa = IRRF_2026.find((f) => base <= f.ate)!
  const tabela = Math.max(0, base * faixa.aliq - faixa.deduz)
  const reducao = reducaoIrrf(rendimentoTributavel, tabela)
  return { base: round2(base), aliquota: faixa.aliq, tabela: round2(tabela), reducao: round2(reducao), valor: round2(Math.max(0, tabela - reducao)) }
}

export type Regime = 'simples' | 'presumido' | 'real'
export const REGIME_LABEL: Record<Regime, string> = { simples: 'Simples Nacional', presumido: 'Lucro Presumido', real: 'Lucro Real' }

/** Encargos patronais (exemplo: 20% INSS + 2% RAT + 5,8% terceiros). No Simples (anexos I a III), 0. */
export const PATRONAL = { inss: 0.2, rat: 0.02, terceiros: 0.058 }
export const FGTS = 0.08

export interface HoleriteInput { salario: number; extras: number; outrosProventos: number; outrosDescontos: number; dependentes: number }

export function holerite(i: HoleriteInput, regime: Regime) {
  const bruto = round2(i.salario + i.extras + i.outrosProventos)
  const inss = inssEmpregado(bruto)
  const ir = irrf(bruto, inss, i.dependentes)
  const descontos = round2(inss + ir.valor + i.outrosDescontos)
  const fgts = round2(bruto * FGTS)
  const patronal = regime === 'simples' ? 0 : round2(bruto * (PATRONAL.inss + PATRONAL.rat + PATRONAL.terceiros))
  return { bruto, inss, irrf: ir, outrosDescontos: i.outrosDescontos, descontos, liquido: round2(bruto - descontos), fgts, patronal, custoEmpresa: round2(bruto + fgts + patronal) }
}

/* ---------------- Fiscal: ICMS ---------------- */

export const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'] as const
export type UF = (typeof UFS)[number]

/** Alíquota interna padrão (modal) por UF. Pode mudar por lei estadual: confira e ajuste. */
export const ICMS_INTERNO: Record<UF, number> = {
  AC: 19, AL: 20.5, AM: 20, AP: 18, BA: 20.5, CE: 20, DF: 20, ES: 17, GO: 19, MA: 23, MG: 18, MS: 17, MT: 17,
  PA: 19, PB: 20, PE: 20.5, PI: 22.5, PR: 19.5, RJ: 22, RN: 20, RO: 19.5, RR: 20, RS: 17, SC: 17, SE: 20, SP: 18, TO: 20,
}

const SUL_SUDESTE_SEM_ES: UF[] = ['MG', 'PR', 'RJ', 'RS', 'SC', 'SP']

/** Alíquota interestadual: 4% importado; 7% de S/SE (exceto ES) para N/NE/CO/ES; 12% nos demais casos. */
export function aliqInterestadual(origem: UF, destino: UF, importado = false): number {
  if (origem === destino) return ICMS_INTERNO[origem]
  if (importado) return 4
  return SUL_SUDESTE_SEM_ES.includes(origem) && !SUL_SUDESTE_SEM_ES.includes(destino) ? 7 : 12
}

export interface IcmsInput {
  valor: number; frete: number; seguro: number; outras: number; desconto: number; ipi: number
  origem: UF; destino: UF; importado: boolean
  consumidorFinal: boolean; contribuinte: boolean
  reducaoBase: number; fcp: number
  st: boolean; mva: number
}

/** Cálculo completo: ICMS próprio, DIFAL (consumidor final) e ST (com MVA ajustada no interestadual). */
export function calcIcms(i: IcmsInput) {
  const interno = ICMS_INTERNO[i.destino]
  const aliq = aliqInterestadual(i.origem, i.destino, i.importado)
  const operacao = round2(i.valor + i.frete + i.seguro + i.outras - i.desconto)
  // IPI entra na base do ICMS quando o destinatário é consumidor final (uso/consumo).
  const baseBruta = operacao + (i.consumidorFinal ? i.ipi : 0)
  const base = round2(baseBruta * (1 - i.reducaoBase / 100))
  const proprio = round2(base * aliq / 100)

  let difal = 0
  let fcpValor = 0
  if (i.consumidorFinal && i.origem !== i.destino) {
    // Base dupla ("por dentro"), usada pela maioria das UFs para DIFAL.
    const baseDifal = round2((base - proprio) / (1 - interno / 100))
    difal = round2(Math.max(0, baseDifal * interno / 100 - proprio))
    fcpValor = round2(baseDifal * i.fcp / 100)
  } else if (i.fcp > 0) {
    fcpValor = round2(base * i.fcp / 100)
  }

  let st = { mvaAjustada: 0, base: 0, valor: 0 }
  if (i.st && !i.consumidorFinal) {
    const mvaAj = i.origem === i.destino ? i.mva
      : ((1 + i.mva / 100) * (1 - aliq / 100) / (1 - interno / 100) - 1) * 100
    const baseSt = round2((operacao + i.ipi) * (1 + mvaAj / 100) * (1 - i.reducaoBase / 100))
    st = { mvaAjustada: round2(mvaAj), base: baseSt, valor: round2(Math.max(0, baseSt * interno / 100 - proprio)) }
  }

  return {
    operacao, aliqOperacao: aliq, aliqInterna: interno, base, proprio, difal, fcp: fcpValor, st,
    totalNota: round2(operacao + i.ipi + st.valor),
    cargaTotal: round2(proprio + difal + fcpValor + st.valor),
  }
}

/* ---------------- Reforma: IBS e CBS ---------------- */

/** 2026 é ano-teste: CBS 0,9% e IBS 0,1%, destacados na nota e compensáveis com PIS/COFINS. */
export const REFORMA_2026 = { cbs: 0.9, ibs: 0.1 }
/** Referência estimada para o regime cheio (ajuste conforme as alíquotas publicadas). */
export const REFORMA_REFERENCIA = { cbs: 8.8, ibs: 17.7 }

/** Cronograma de transição (resumo da EC 132/2023 e LC 214/2025). */
export const CRONOGRAMA = [
  { ano: '2026', texto: 'Teste: CBS 0,9% e IBS 0,1% destacados na nota, compensáveis com PIS/COFINS.' },
  { ano: '2027', texto: 'CBS integral; PIS e COFINS extintos. IS (seletivo) começa. IPI zerado na maioria dos produtos.' },
  { ano: '2028', texto: 'IBS ainda em teste (0,1% estadual + municipal).' },
  { ano: '2029–2032', texto: 'IBS sobe e ICMS/ISS caem: 10%, 20%, 30% e 40% da transição por ano.' },
  { ano: '2033', texto: 'Fim do ICMS e do ISS. IBS e CBS integrais.' },
]

/** IBS/CBS calculados "por fora" sobre o valor da operação (sem ICMS/PIS/COFINS na base a partir de 2027). */
export function calcIbsCbs(valor: number, aliq: { cbs: number; ibs: number }, reducao = 0) {
  const base = round2(valor * (1 - reducao / 100))
  const cbs = round2(base * aliq.cbs / 100)
  const ibs = round2(base * aliq.ibs / 100)
  return { base, cbs, ibs, total: round2(cbs + ibs) }
}
