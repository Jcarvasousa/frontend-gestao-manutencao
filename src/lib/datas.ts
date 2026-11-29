const PADRAO_DATA = /^(\d{4})-(\d{2})-(\d{2})/

export function hojeLocalISO(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

// Usa só a parte yyyy-MM-dd (aceita "2026-11-26" e "2026-11-26T00:00:00") sem passar por Date,
// evitando o deslocamento de fuso.
export function formatarData(valor: string | null | undefined): string {
  if (!valor) return '—'
  const partes = PADRAO_DATA.exec(valor)
  if (!partes) return '—'
  return `${partes[3]}/${partes[2]}/${partes[1]}`
}

export function paraDataISO(valor: string | null | undefined): string {
  if (!valor) return ''
  const partes = PADRAO_DATA.exec(valor)
  return partes ? `${partes[1]}-${partes[2]}-${partes[3]}` : ''
}
