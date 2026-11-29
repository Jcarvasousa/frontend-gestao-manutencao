import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { atualizarServicoTerceiro } from '@/api/manutencoes'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { mensagemDeErro } from '@/lib/erros'
import { invalidarDadosDeManutencao } from '@/lib/manutencaoQueries'
import type { ServicoTerceiro, ServicoTerceiroAtualizacaoPayload } from '@/types/Manutencao'

interface ServicoTerceiroEdicaoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  servico: ServicoTerceiro | null
}

interface EdicaoFormValues {
  valor: string
  descricao: string
  fornecedor: string
  observacao: string
}

type FieldErrors = Partial<Record<'valor' | 'descricao', string>>

function valoresIniciais(servico: ServicoTerceiro | null): EdicaoFormValues {
  return {
    valor: servico ? String(servico.valor) : '',
    descricao: servico?.descricao ?? '',
    fornecedor: servico?.fornecedor ?? '',
    observacao: servico?.observacao ?? '',
  }
}

export function ServicoTerceiroEdicaoDialog({ open, onOpenChange, servico }: ServicoTerceiroEdicaoDialogProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<EdicaoFormValues>(() => valoresIniciais(servico))
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const mutation = useMutation({
    mutationFn: async (formValues: EdicaoFormValues) => {
      if (!servico) return null

      const payload: ServicoTerceiroAtualizacaoPayload = {
        valor: Number(formValues.valor),
        descricao: formValues.descricao.trim(),
        fornecedor: formValues.fornecedor.trim() || null,
        observacao: formValues.observacao.trim() || null,
      }

      return atualizarServicoTerceiro(servico.id, payload)
    },
    onSuccess: async () => {
      await invalidarDadosDeManutencao(queryClient)
      onOpenChange(false)
    },
  })

  const { reset: resetMutation } = mutation

  useEffect(() => {
    if (open) {
      setValues(valoresIniciais(servico))
      setFieldErrors({})
      resetMutation()
    }
  }, [open, servico, resetMutation])

  function handleChange<Field extends keyof EdicaoFormValues>(field: Field, value: EdicaoFormValues[Field]) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }))
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}

    const valor = Number(values.valor)
    if (!values.descricao.trim()) errors.descricao = 'Informe a descrição do serviço.'
    if (values.valor === '' || !Number.isFinite(valor) || valor <= 0) errors.valor = 'Informe um valor maior que 0.'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate(values)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar serviço de terceiro</DialogTitle>
          <DialogDescription>{servico?.descricao ?? ''}</DialogDescription>
        </DialogHeader>

        {mutation.isError && (
          <p className="text-sm text-destructive" role="alert">
            {mensagemDeErro(mutation.error, 'Não foi possível salvar o serviço de terceiro. Tente novamente.')}
          </p>
        )}

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="terceiro-edicao-descricao">Descrição</Label>
            <Input
              id="terceiro-edicao-descricao"
              value={values.descricao}
              onChange={(event) => handleChange('descricao', event.target.value)}
              aria-invalid={Boolean(fieldErrors.descricao)}
            />
            {fieldErrors.descricao && <p className="text-sm text-destructive">{fieldErrors.descricao}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="terceiro-edicao-fornecedor">Fornecedor</Label>
            <Input
              id="terceiro-edicao-fornecedor"
              value={values.fornecedor}
              onChange={(event) => handleChange('fornecedor', event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="terceiro-valor-edicao">Valor (R$)</Label>
            <Input
              id="terceiro-valor-edicao"
              type="number"
              min="0"
              step="0.01"
              value={values.valor}
              onChange={(event) => handleChange('valor', event.target.value)}
              aria-invalid={Boolean(fieldErrors.valor)}
            />
            {fieldErrors.valor && <p className="text-sm text-destructive">{fieldErrors.valor}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="terceiro-observacao">Observação</Label>
            <Input
              id="terceiro-observacao"
              value={values.observacao}
              onChange={(event) => handleChange('observacao', event.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending || !servico}>
              {mutation.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
