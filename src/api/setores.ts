import { apiClient } from '@/api/client'
import type { InativarPayload, Setor, SetorPayload } from '@/types/Setor'

export interface SetoresFiltro {
  ativo?: boolean
}

export async function buscarSetores(filtro?: SetoresFiltro): Promise<Setor[]> {
  const { data } = await apiClient.get<Setor[]>('/setores', { params: filtro })
  return data
}

export async function criarSetor(payload: SetorPayload): Promise<Setor> {
  const { data } = await apiClient.post<Setor>('/setores', payload)
  return data
}

export async function atualizarSetor(id: number, payload: SetorPayload): Promise<Setor> {
  const { data } = await apiClient.put<Setor>(`/setores/${id}`, payload)
  return data
}

export async function inativarSetor(id: number, payload: InativarPayload): Promise<Setor> {
  const { data } = await apiClient.patch<Setor>(`/setores/${id}/inativar`, payload)
  return data
}

export async function reativarSetor(id: number): Promise<Setor> {
  const { data } = await apiClient.patch<Setor>(`/setores/${id}/reativar`)
  return data
}
