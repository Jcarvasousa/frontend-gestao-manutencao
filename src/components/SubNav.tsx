import { NavLink } from 'react-router-dom'
import type { AbaNavegacao } from '@/lib/navegacao'

interface SubNavProps {
  itens: AbaNavegacao[]
  rotulo: string
}

export function SubNav({ itens, rotulo }: SubNavProps) {
  return (
    <nav aria-label={rotulo} className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {itens.map(({ label, path }) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            `-mb-px shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
