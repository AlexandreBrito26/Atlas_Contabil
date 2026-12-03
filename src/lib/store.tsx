import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { idbGet, idbSet, pedirPersistencia } from './idb'
import { PLANOS, type Limites, type PlanoId } from './plano'
import { holerite, round2, type Regime, type UF } from './tax'

/* ---------------- Tipos ---------------- */

export interface Empresa { razao: string; cnpj: string; regime: Regime; uf: UF }
export interface Funcionario { id: string; nome: string; cargo: string; admissao: string; salario: number; dependentes: number; ativo: boolean }
/** Lançamento de folha de um funcionário numa competência (AAAA-MM). */
export interface Folha { id: string; competencia: string; funcionarioId: string; extras: number; outrosProventos: number; outrosDescontos: number }
export interface Nota {
  id: string; tipo: 'entrada' | 'saida'; numero: string; data: string; parceiro: string; cfop: string
  valor: number; aliqIcms: number; aliqPis: number; aliqCofins: number
}
export interface Lancamento { id: string; data: string; historico: string; debito: string; credito: string; valor: number }

export interface Dados { versao: 1; empresa: Empresa; funcionarios: Funcionario[]; folhas: Folha[]; notas: Nota[]; lancamentos: Lancamento[] }

/* ---------------- Plano de contas ---------------- */

export type Grupo = 'Ativo' | 'Passivo' | 'Patrimônio' | 'Receita' | 'Despesa'
export const CONTAS: { cod: string; nome: string; grupo: Grupo }[] = [
  { cod: '1.1.01', nome: 'Caixa e bancos', grupo: 'Ativo' },
  { cod: '1.1.02', nome: 'Clientes', grupo: 'Ativo' },
  { cod: '1.1.03', nome: 'Estoque', grupo: 'Ativo' },
  { cod: '1.1.04', nome: 'ICMS a recuperar', grupo: 'Ativo' },
  { cod: '1.1.05', nome: 'PIS/COFINS a recuperar', grupo: 'Ativo' },
  { cod: '1.1.06', nome: 'Adiantamentos a empregados', grupo: 'Ativo' },
  { cod: '2.1.01', nome: 'Fornecedores', grupo: 'Passivo' },
  { cod: '2.1.02', nome: 'Salários a pagar', grupo: 'Passivo' },
  { cod: '2.1.03', nome: 'INSS a recolher', grupo: 'Passivo' },
  { cod: '2.1.04', nome: 'FGTS a recolher', grupo: 'Passivo' },
  { cod: '2.1.05', nome: 'IRRF a recolher', grupo: 'Passivo' },
  { cod: '2.1.06', nome: 'ICMS a recolher', grupo: 'Passivo' },
  { cod: '2.1.07', nome: 'PIS/COFINS a recolher', grupo: 'Passivo' },
  { cod: '3.1.01', nome: 'Capital social', grupo: 'Patrimônio' },
  { cod: '4.1.01', nome: 'Receita de vendas', grupo: 'Receita' },
  { cod: '4.2.01', nome: '(-) ICMS sobre vendas', grupo: 'Receita' },
  { cod: '4.2.02', nome: '(-) PIS/COFINS sobre vendas', grupo: 'Receita' },
  { cod: '5.1.01', nome: 'Salários e ordenados', grupo: 'Despesa' },
  { cod: '5.1.02', nome: 'INSS patronal', grupo: 'Despesa' },
  { cod: '5.1.03', nome: 'FGTS', grupo: 'Despesa' },
  { cod: '5.2.01', nome: 'Despesas gerais', grupo: 'Despesa' },
]
export const contaNome = (cod: string) => CONTAS.find((c) => c.cod === cod)?.nome ?? cod
export const contaGrupo = (cod: string) => CONTAS.find((c) => c.cod === cod)?.grupo

/* ---------------- Dados iniciais ---------------- */

const hoje = new Date()
export const competenciaAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`

export const VAZIO: Dados = {
  versao: 1,
  empresa: { razao: 'Empresa Exemplo Ltda', cnpj: '00.000.000/0001-00', regime: 'presumido', uf: 'SP' },
  funcionarios: [], folhas: [], notas: [], lancamentos: [],
}

export const EXEMPLO: Dados = {
  ...VAZIO,
  funcionarios: [
    { id: 'f1', nome: 'Ana Souza', cargo: 'Auxiliar administrativo', admissao: '2025-03-10', salario: 2400, dependentes: 0, ativo: true },
    { id: 'f2', nome: 'Bruno Lima', cargo: 'Vendedor', admissao: '2024-08-01', salario: 3200, dependentes: 1, ativo: true },
    { id: 'f3', nome: 'Carla Mendes', cargo: 'Gerente', admissao: '2023-01-15', salario: 7800, dependentes: 2, ativo: true },
  ],
  folhas: [
    { id: 'h1', competencia: competenciaAtual, funcionarioId: 'f1', extras: 0, outrosProventos: 0, outrosDescontos: 0 },
    { id: 'h2', competencia: competenciaAtual, funcionarioId: 'f2', extras: 350, outrosProventos: 600, outrosDescontos: 150 },
    { id: 'h3', competencia: competenciaAtual, funcionarioId: 'f3', extras: 0, outrosProventos: 0, outrosDescontos: 0 },
  ],
  notas: [
    { id: 'n1', tipo: 'saida', numero: '1001', data: `${competenciaAtual}-05`, parceiro: 'Cliente A', cfop: '5102', valor: 18000, aliqIcms: 18, aliqPis: 0.65, aliqCofins: 3 },
    { id: 'n2', tipo: 'saida', numero: '1002', data: `${competenciaAtual}-12`, parceiro: 'Cliente B (RJ)', cfop: '6102', valor: 9500, aliqIcms: 12, aliqPis: 0.65, aliqCofins: 3 },
    { id: 'n3', tipo: 'entrada', numero: '5541', data: `${competenciaAtual}-03`, parceiro: 'Fornecedor X', cfop: '1102', valor: 12000, aliqIcms: 18, aliqPis: 0, aliqCofins: 0 },
  ],
  lancamentos: [
    { id: 'l1', data: `${competenciaAtual}-01`, historico: 'Integralização de capital', debito: '1.1.01', credito: '3.1.01', valor: 50000 },
    { id: 'l2', data: `${competenciaAtual}-20`, historico: 'Aluguel do mês', debito: '5.2.01', credito: '1.1.01', valor: 2500 },
  ],
}

/* ---------------- Integração: DP e Fiscal viram lançamentos contábeis ---------------- */

export type Origem = 'Manual' | 'DP' | 'Fiscal'
export interface LancamentoView extends Lancamento { origem: Origem }

export function holeriteDe(d: Dados, f: Folha) {
  const func = d.funcionarios.find((x) => x.id === f.funcionarioId)
  if (!func) return null
  return { func, h: holerite({ salario: func.salario, extras: f.extras, outrosProventos: f.outrosProventos, outrosDescontos: f.outrosDescontos, dependentes: func.dependentes }, d.empresa.regime) }
}

export const naCompetencia = (data: string, comp: string) => data.startsWith(comp)

/** Todos os lançamentos (manuais + gerados pela folha e pelas notas). Sempre derivado: mudou no DP/Fiscal, muda no Contábil. */
export function razao(d: Dados): LancamentoView[] {
  const out: LancamentoView[] = d.lancamentos.map((l) => ({ ...l, origem: 'Manual' }))
  const add = (id: string, data: string, historico: string, debito: string, credito: string, valor: number, origem: Origem) => {
    if (valor > 0) out.push({ id, data, historico, debito, credito, valor: round2(valor), origem })
  }

  // Folha: agrupada por competência.
  const comps = [...new Set(d.folhas.map((f) => f.competencia))]
  for (const c of comps) {
    let bruto = 0, inss = 0, ir = 0, outros = 0, fgts = 0, patronal = 0
    for (const f of d.folhas.filter((x) => x.competencia === c)) {
      const r = holeriteDe(d, f)
      if (!r) continue
      bruto += r.h.bruto; inss += r.h.inss; ir += r.h.irrf.valor; outros += r.h.outrosDescontos; fgts += r.h.fgts; patronal += r.h.patronal
    }
    const data = `${c}-28`
    add(`dp-${c}-sal`, data, `Folha ${c}: salários`, '5.1.01', '2.1.02', bruto, 'DP')
    add(`dp-${c}-inss`, data, `Folha ${c}: INSS retido`, '2.1.02', '2.1.03', inss, 'DP')
    add(`dp-${c}-irrf`, data, `Folha ${c}: IRRF retido`, '2.1.02', '2.1.05', ir, 'DP')
    add(`dp-${c}-desc`, data, `Folha ${c}: outros descontos`, '2.1.02', '1.1.06', outros, 'DP')
    add(`dp-${c}-fgts`, data, `Folha ${c}: FGTS`, '5.1.03', '2.1.04', fgts, 'DP')
    add(`dp-${c}-pat`, data, `Folha ${c}: INSS patronal + RAT + terceiros`, '5.1.02', '2.1.03', patronal, 'DP')
  }

  // Notas fiscais.
  const creditaPisCofins = d.empresa.regime === 'real'
  for (const n of d.notas) {
    const icms = n.valor * n.aliqIcms / 100
    const pisCofins = n.valor * (n.aliqPis + n.aliqCofins) / 100
    const h = `NF ${n.numero} ${n.parceiro}`
    if (n.tipo === 'saida') {
      add(`nf-${n.id}-v`, n.data, `${h}: venda`, '1.1.02', '4.1.01', n.valor, 'Fiscal')
      add(`nf-${n.id}-i`, n.data, `${h}: ICMS`, '4.2.01', '2.1.06', icms, 'Fiscal')
      add(`nf-${n.id}-p`, n.data, `${h}: PIS/COFINS`, '4.2.02', '2.1.07', pisCofins, 'Fiscal')
    } else {
      add(`nf-${n.id}-c`, n.data, `${h}: compra`, '1.1.03', '2.1.01', n.valor, 'Fiscal')
      add(`nf-${n.id}-i`, n.data, `${h}: crédito de ICMS`, '1.1.04', '1.1.03', icms, 'Fiscal')
      if (creditaPisCofins) add(`nf-${n.id}-p`, n.data, `${h}: crédito PIS/COFINS`, '1.1.05', '1.1.03', pisCofins, 'Fiscal')
    }
  }
  return out.sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id))
}

/** Saldo por conta (natureza devedora para Ativo/Despesa; credora para o resto). */
export function balancete(ls: LancamentoView[]) {
  const m = new Map<string, { debito: number; credito: number }>()
  for (const l of ls) {
    const d = m.get(l.debito) ?? { debito: 0, credito: 0 }; d.debito += l.valor; m.set(l.debito, d)
    const c = m.get(l.credito) ?? { debito: 0, credito: 0 }; c.credito += l.valor; m.set(l.credito, c)
  }
  return CONTAS.filter((c) => m.has(c.cod)).map((c) => {
    const v = m.get(c.cod)!
    const devedora = c.grupo === 'Ativo' || c.grupo === 'Despesa'
    return { ...c, debito: round2(v.debito), credito: round2(v.credito), saldo: round2(devedora ? v.debito - v.credito : v.credito - v.debito) }
  })
}

/** Resumo fiscal de uma competência: apuração de ICMS e PIS/COFINS + guias da folha (vem do DP). */
export function apuracao(d: Dados, comp: string) {
  const notas = d.notas.filter((n) => naCompetencia(n.data, comp))
  const s = (tipo: Nota['tipo'], f: (n: Nota) => number) => round2(notas.filter((n) => n.tipo === tipo).reduce((a, n) => a + f(n), 0))
  const icmsDebito = s('saida', (n) => n.valor * n.aliqIcms / 100)
  const icmsCredito = s('entrada', (n) => n.valor * n.aliqIcms / 100)
  const pcDebito = s('saida', (n) => n.valor * (n.aliqPis + n.aliqCofins) / 100)
  const pcCredito = d.empresa.regime === 'real' ? s('entrada', (n) => n.valor * (n.aliqPis + n.aliqCofins) / 100) : 0

  let inss = 0, fgts = 0, ir = 0, liquido = 0, bruto = 0
  for (const f of d.folhas.filter((x) => x.competencia === comp)) {
    const r = holeriteDe(d, f)
    if (!r) continue
    inss += r.h.inss + r.h.patronal; fgts += r.h.fgts; ir += r.h.irrf.valor; liquido += r.h.liquido; bruto += r.h.bruto
  }
  return {
    faturamento: s('saida', (n) => n.valor), compras: s('entrada', (n) => n.valor),
    icmsDebito, icmsCredito, icmsRecolher: round2(Math.max(0, icmsDebito - icmsCredito)), icmsSaldoCredor: round2(Math.max(0, icmsCredito - icmsDebito)),
    pcDebito, pcCredito, pcRecolher: round2(Math.max(0, pcDebito - pcCredito)),
    folha: { bruto: round2(bruto), liquido: round2(liquido), inss: round2(inss), fgts: round2(fgts), irrf: round2(ir) },
  }
}

/* ---------------- Perfil ---------------- */

export interface Perfil {
  nome: string; email: string; cargo: string; crc: string; telefone: string
  /** Foto em data URL (redimensionada para 160px) ou vazio para usar as iniciais. */
  foto: string
  cor: string
  /** Endereço do hub Altus para voltar ao catálogo de serviços. */
  hubUrl: string
}
export const PERFIL_PADRAO: Perfil = {
  nome: '', email: '', cargo: '', crc: '', telefone: '', foto: '', cor: '#0E8C9C', hubUrl: 'https://project-altus.vercel.app',
}
export const iniciais = (nome: string) =>
  nome.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?'

/* ---------------- Persistência (IndexedDB) e sincronização entre abas ---------------- */

const K_DADOS = 'dados'
const K_PLANO = 'plano'
const K_PERFIL = 'perfil'
/** Chaves antigas (v0.1/v0.2 usavam localStorage). Migradas na primeira abertura. */
const LEGADO_DADOS = 'altus-contabil:dados:v1'
const LEGADO_PLANO = 'altus-contabil:plano:v1'
const PING = 'altus-contabil:ping'

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `x${Date.now()}${Math.random().toString(36).slice(2)}`)
export const novoId = uid

export function valido(x: unknown): x is Dados {
  const d = x as Dados
  return !!d && d.versao === 1 && !!d.empresa && [d.funcionarios, d.folhas, d.notas, d.lancamentos].every(Array.isArray)
}
const planoValido = (x: unknown): PlanoId => (x === 'pro' ? 'pro' : 'gratis')
const perfilValido = (x: unknown): Perfil => (x && typeof x === 'object' ? { ...PERFIL_PADRAO, ...(x as Partial<Perfil>) } : PERFIL_PADRAO)

async function migrarLegado() {
  try {
    const raw = localStorage.getItem(LEGADO_DADOS)
    if (raw) {
      const d: unknown = JSON.parse(raw)
      if (valido(d) && !(await idbGet(K_DADOS))) await idbSet(K_DADOS, d)
      localStorage.removeItem(LEGADO_DADOS)
    }
    const pl = localStorage.getItem(LEGADO_PLANO)
    if (pl) { if (!(await idbGet(K_PLANO))) await idbSet(K_PLANO, planoValido(pl)); localStorage.removeItem(LEGADO_PLANO) }
  } catch { /* sem localStorage: nada a migrar */ }
}

async function carregarTudo() {
  const [d, pl, pf] = await Promise.all([idbGet<unknown>(K_DADOS), idbGet<unknown>(K_PLANO), idbGet<unknown>(K_PERFIL)])
  return { dados: valido(d) ? d : EXEMPLO, plano: planoValido(pl), perfil: perfilValido(pf) }
}

interface Ctx {
  dados: Dados
  competencia: string
  setCompetencia: (c: string) => void
  atualizar: (fn: (d: Dados) => Dados) => void
  substituir: (d: Dados) => boolean
  plano: PlanoId
  limites: Limites
  setPlano: (p: PlanoId) => void
  perfil: Perfil
  setPerfil: (p: Perfil) => void
  salvando: boolean
}
const StoreCtx = createContext<Ctx | null>(null)

/**
 * Uma fonte de dados só para DP, Contábil e Fiscal, guardada no IndexedDB.
 * Salvou numa aba do sistema → aparece nas outras na hora.
 * Abriu em outra aba do navegador → sincroniza também (BroadcastChannel, com "ping" no localStorage de reserva).
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(false)
  const [dados, setDados] = useState<Dados>(EXEMPLO)
  const [plano, setPlanoState] = useState<PlanoId>('gratis')
  const [perfil, setPerfilState] = useState<Perfil>(PERFIL_PADRAO)
  const [competencia, setCompetencia] = useState(competenciaAtual)
  const [salvando, setSalvando] = useState(false)
  const canal = useRef<BroadcastChannel | null>(null)
  const pendentes = useRef(0)

  const recarregar = useCallback(async () => {
    const t = await carregarTudo()
    setDados(t.dados); setPlanoState(t.plano); setPerfilState(t.perfil)
  }, [])

  useEffect(() => {
    let vivo = true
    void (async () => {
      await migrarLegado()
      const t = await carregarTudo()
      if (!vivo) return
      setDados(t.dados); setPlanoState(t.plano); setPerfilState(t.perfil); setPronto(true)
      void pedirPersistencia()
    })()
    const onStorage = (e: StorageEvent) => { if (e.key === PING) void recarregar() }
    window.addEventListener('storage', onStorage)
    try {
      canal.current = new BroadcastChannel('altus-contabil')
      canal.current.onmessage = () => { void recarregar() }
    } catch { /* sem BroadcastChannel: o ping no localStorage cobre */ }
    return () => { vivo = false; window.removeEventListener('storage', onStorage); canal.current?.close() }
  }, [recarregar])

  const gravar = useCallback(async (key: string, value: unknown) => {
    pendentes.current++; setSalvando(true)
    try { await idbSet(key, value) } finally {
      pendentes.current--; if (pendentes.current === 0) setSalvando(false)
    }
    try { canal.current?.postMessage(key) } catch { /* ignora */ }
    try { localStorage.setItem(PING, String(Date.now())) } catch { /* ignora */ }
  }, [])

  // Grava fora do setState (StrictMode chama o updater duas vezes).
  const ultimo = useRef(dados)
  ultimo.current = dados
  const atualizar = useCallback((fn: (d: Dados) => Dados) => {
    const next = fn(ultimo.current)
    ultimo.current = next
    setDados(next)
    void gravar(K_DADOS, next)
  }, [gravar])

  const substituir = useCallback((d: Dados) => {
    if (!valido(d)) return false
    ultimo.current = d; setDados(d); void gravar(K_DADOS, d); return true
  }, [gravar])

  const setPlano = useCallback((p: PlanoId) => { setPlanoState(p); void gravar(K_PLANO, p) }, [gravar])
  const setPerfil = useCallback((p: Perfil) => { setPerfilState(p); void gravar(K_PERFIL, p) }, [gravar])

  const value = useMemo(() => ({
    dados, competencia, setCompetencia, atualizar, substituir, plano, limites: PLANOS[plano].limites, setPlano, perfil, setPerfil, salvando,
  }), [dados, competencia, atualizar, substituir, plano, setPlano, perfil, setPerfil, salvando])

  if (!pronto) return <div className="loading">Carregando dados…</div>
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('useStore fora do StoreProvider')
  return c
}
