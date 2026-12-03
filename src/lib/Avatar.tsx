import { iniciais, type Perfil } from './store'

export function Avatar({ perfil, size = 36 }: { perfil: Perfil; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.38, background: perfil.cor }
  return perfil.foto
    ? <img className="avatar" src={perfil.foto} alt={perfil.nome || 'Perfil'} style={style} />
    : <span className="avatar" style={style} aria-hidden="true">{iniciais(perfil.nome)}</span>
}
