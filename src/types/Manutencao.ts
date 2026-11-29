import type { UnidadeMedida } from '@/types/UnidadeMedida'

export type TipoManutencao = 'PREVENTIVA' | 'CORRETIVA'

export type StatusManutencao = 'ABERTA' | 'CONCLUIDA' | 'CANCELADA'

export interface Manutencao {
	id: number
	maquinaId: number
	maquinaCodigo: string
	problemaDescricao: string
	tipo: TipoManutencao
	descricaoServico: string | null
	status: StatusManutencao
	maquinaLiberadaParaUso: boolean | null
	condicoesSeguranca: string | null
	dataAbertura: string
	dataInicio: string | null
	dataConclusao: string | null
	dataParada: string | null
	motivoCancelamento: string | null
}

export interface ManutencaoPayload {
	maquinaId: number
	problemaDescricao: string
	tipo: TipoManutencao
}

export interface ManutencaoFormValues {
	maquinaId: string
	problemaDescricao: string
	tipo: TipoManutencao
}

export interface ManutencaoConcluirPayload {
	descricaoServico: string
	maquinaLiberadaParaUso: boolean
	condicoesSeguranca: string
	dataInicio: string
	dataConclusao: string
	dataParada: string | null
}

export interface ManutencaoCancelarPayload {
	motivo: string
}

export interface PecaUsada {
	pecaId: number
	pecaCodigo: string
	pecaNome: string
	unidadeMedida: UnidadeMedida
	quantidadeUsada: number
	custoTotal: number
}

export interface Apontamento {
	id: number
	manutencaoId: number
	tecnicoId: number | null
	tecnicoNome: string | null
	servicoTerceiroId: number | null
	data: string
	horas: number
	custoMaoDeObra: number | null
}

export interface ApontamentoPayload {
	tecnicoId?: number
	servicoTerceiroId?: number
	data: string
	horas: number
}

export interface ServicoTerceiro {
	id: number
	manutencaoId: number
	valor: number
	descricao: string
	fornecedor: string | null
	observacao: string | null
}

export interface ServicoTerceiroPayload {
	manutencaoId: number
	descricao: string
	fornecedor: string | null
	valor: number
}

export interface ServicoTerceiroAtualizacaoPayload {
	valor: number
	descricao: string
	fornecedor: string | null
	observacao: string | null
}

export const STATUS_MANUTENCAO_LABELS: Record<StatusManutencao, string> = {
	ABERTA: 'Aberta',
	CONCLUIDA: 'Concluída',
	CANCELADA: 'Cancelada',
}

export function manutencaoAceitaAlteracoes(status: StatusManutencao): boolean {
	return status === 'ABERTA'
}
