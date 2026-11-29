export interface AbaNavegacao {
  label: string
  path: string
}

export interface GrupoNavegacao {
  abas: AbaNavegacao[]
}

export const GRUPO_ESTOQUE: GrupoNavegacao = {
  abas: [
    { label: 'Peças', path: '/pecas' },
    { label: 'Movimentações', path: '/estoque' },
  ],
}

export const GRUPO_CADASTROS: GrupoNavegacao = {
  abas: [
    { label: 'Máquinas', path: '/maquinas' },
    { label: 'Setores', path: '/setores' },
    { label: 'Técnicos', path: '/tecnicos' },
  ],
}

export const GRUPO_RELATORIOS: GrupoNavegacao = {
  abas: [
    { label: 'Relatórios', path: '/relatorios' },
    { label: 'Orçamentos', path: '/orcamentos' },
  ],
}
