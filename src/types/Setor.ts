export interface Setor {
	id: number
	nome: string
	ativo: boolean
	motivoInativacao: string | null
}

export interface SetorPayload {
	nome: string
}

export interface SetorFormValues {
	nome: string
}

export interface InativarPayload {
	motivo: string
}
