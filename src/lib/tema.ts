/**
 * Temas do Atlas Contábil. As cores ficam em styles.css ([data-tema][data-modo]);
 * aqui ficam a lista, as cores de prévia das bolinhas e a lógica de aplicar/salvar.
 * O index.html aplica o tema salvo antes da primeira pintura (sem "piscar").
 */
export type TemaId = 'tita' | 'oceano' | 'floresta' | 'ametista' | 'grafite' | 'brasa'
export type Modo = 'claro' | 'escuro' | 'sistema'

export const TEMAS: { id: TemaId; nome: string; claro: [string, string]; escuro: [string, string] }[] = [
  { id: 'tita', nome: 'Titã (padrão)', claro: ['#F4F0E8', '#9A5F1E'], escuro: ['#0A0E1A', '#E0A458'] },
  { id: 'oceano', nome: 'Oceano', claro: ['#F1F6F8', '#0E7C8C'], escuro: ['#071A22', '#3CC3D3'] },
  { id: 'floresta', nome: 'Floresta', claro: ['#F2F5EF', '#2F7A4A'], escuro: ['#0C140E', '#5BC98F'] },
  { id: 'ametista', nome: 'Ametista', claro: ['#F5F3FA', '#6D3FD0'], escuro: ['#110C1F', '#A98BFA'] },
  { id: 'brasa', nome: 'Brasa', claro: ['#FAF3F0', '#B4401F'], escuro: ['#1A0D0A', '#F08A5D'] },
  { id: 'grafite', nome: 'Grafite', claro: ['#F4F4F5', '#27272A'], escuro: ['#0E0E10', '#E4E4E7'] },
]
export const MODOS: { id: Modo; nome: string; icone: string }[] = [
  { id: 'claro', nome: 'Claro', icone: '☀' }, { id: 'escuro', nome: 'Escuro', icone: '☾' }, { id: 'sistema', nome: 'Sistema', icone: '◐' },
]

const KEY = 'altus-contabil:tema:v1'
export interface Preferencia { tema: TemaId; modo: Modo }
export const PADRAO: Preferencia = { tema: 'tita', modo: 'sistema' }

export function lerPreferencia(): Preferencia {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Preferencia> | null
    return {
      tema: TEMAS.some((t) => t.id === p?.tema) ? (p!.tema as TemaId) : PADRAO.tema,
      modo: MODOS.some((m) => m.id === p?.modo) ? (p!.modo as Modo) : PADRAO.modo,
    }
  } catch { return PADRAO }
}

const escuroDoSistema = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export function aplicar(p: Preferencia) {
  const escuro = p.modo === 'escuro' || (p.modo === 'sistema' && escuroDoSistema())
  const el = document.documentElement
  el.dataset.tema = p.tema
  el.dataset.modo = escuro ? 'escuro' : 'claro'
  el.style.colorScheme = escuro ? 'dark' : 'light'
  const t = TEMAS.find((x) => x.id === p.tema)!
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', (escuro ? t.escuro : t.claro)[0])
}

export function salvar(p: Preferencia) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* ignora */ }
  aplicar(p)
}
