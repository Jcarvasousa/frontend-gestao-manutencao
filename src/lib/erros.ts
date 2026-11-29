import axios from 'axios'

function textoDeValidacao(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  const mensagens = Object.values(data).filter(
    (valor): valor is string => typeof valor === 'string' && valor.trim() !== '',
  )
  return mensagens.length > 0 ? mensagens.join(' ') : null
}

export function mensagemDeErro(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ mensagem?: unknown }>(error)) {
    const data = error.response?.data
    const mensagem = data?.mensagem
    if (typeof mensagem === 'string' && mensagem.trim() !== '') return mensagem
    if (error.response?.status === 400) {
      const validacao = textoDeValidacao(data)
      if (validacao) return validacao
    }
  }
  return fallback
}
