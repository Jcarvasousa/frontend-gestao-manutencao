import { apiClient } from '@/api/client'
import type { ImplantacaoStatus } from '@/types/Implantacao'

export async function buscarImplantacao(): Promise<ImplantacaoStatus> {
  const { data } = await apiClient.get<ImplantacaoStatus>('/implantacao')
  return data
}

export async function encerrarImplantacao(): Promise<ImplantacaoStatus> {
  const { data } = await apiClient.patch<ImplantacaoStatus>('/implantacao/encerrar')
  return data
}

export async function reabrirImplantacao(justificativa: string): Promise<ImplantacaoStatus> {
  const { data } = await apiClient.patch<ImplantacaoStatus>('/implantacao/reabrir', { justificativa })
  return data
}
