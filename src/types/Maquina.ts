export type StatusMaquina = 'ATIVA' | 'PARADA' | 'EM_MANUTENCAO' | 'INATIVA'

export interface Maquina {
	id: number
	codigo: string
	descricao: string
	setorId: number | null
	setorNome: string | null
	status: StatusMaquina
	criadaEm: string
	atualizadaEm: string
	motivoInativacao: string | null
}

export interface MaquinaPayload {
	codigo: string
	descricao: string
	setorId: number | null
}

export interface MaquinaStatusPayload {
	status: StatusMaquina
	motivo?: string
}

export interface MaquinaFormValues {
	codigo: string
	descricao: string
	setorId: number | null
}
