import { useState } from 'react'
import axios from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { registrarSaldoInicial } from '@/api/pecas'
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
import { Textarea } from '@/components/ui/textarea'
import { mensagemDeErro } from '@/lib/erros'
import type { Peca, SaldoInicialPayload } from '@/types/Peca'
import { UNIDADE_MEDIDA_LABELS } from '@/types/UnidadeMedida'

const LIMITE_JUSTIFICATIVA = 255
const ERRO_PADRAO = 'Não foi possível registrar o saldo inicial. Tente novamente.'

interface SaldoInicialDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  peca: Peca | null
}

interface SaldoInicialFormValues {
  quantidade: string
  custoUnitario: string
  justificativa: string
}

type FieldErrors = Partial<Record<keyof SaldoInicialFormValues, string>>

function mensagemDeSaldoInicial(error: unknown): string {
  const mensagem = mensagemDeErro(error, ERRO_PADRAO)
  if (axios.isAxiosError(error) && error.response?.status === 409 && mensagem === ERRO_PADRAO) {
    return 'Não foi possível lançar o saldo inicial: a implantação já foi encerrada ou a peça já tem movimentação.'
  }
  return mensagem
}

interface SaldoInicialFormProps {
  peca: Peca
  onOpenChange: (open: boolean) => void
}

// Montado só enquanto o diálogo está aberto: os campos recomeçam vazios a cada abertura.
function SaldoInicialForm({ peca, onOpenChange }: SaldoInicialFormProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<SaldoInicialFormValues>({ quantidade: '', custoUnitario: '', justificativa: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const mutation = useMutation({
    mutationFn: async (formValues: SaldoInicialFormValues) => {
      const payload: SaldoInicialPayload = {
        quantidade: Number(formValues.quantidade),
        custoUnitario: Number(formValues.custoUnitario),
        justificativa: formValues.justificativa.trim(),
      }

      return registrarSaldoInicial(peca.id, payload)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['pecas'] }),
        queryClient.invalidateQueries({ queryKey: ['movimentacoes'] }),
        queryClient.invalidateQueries({ queryKey: ['relatorios'] }),
      ])
      onOpenChange(false)
    },
    onError: (error) => {
      // 409 pode indicar implantação encerrada em outra aba: reconsulta o estado.
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['implantacao'] })
      }
    },
  })

  function handleChange<Field extends keyof SaldoInicialFormValues>(field: Field, value: SaldoInicialFormValues[Field]) {
    setValues((currentValues) => ({ ...currentValues, [field]: value }))
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}
    const quantidade = Number(values.quantidade)
    const custo = Number(values.custoUnitario)

    if (values.quantidade === '' || !Number.isInteger(quantidade) || quantidade < 1) {
      errors.quantidade = 'Informe uma quantidade inteira de 1 ou mais.'
    }
    if (values.custoUnitario === '' || !Number.isFinite(custo) || custo <= 0) {
      errors.custoUnitario = 'Informe um custo unitário maior que 0.'
    }
    if (!values.justificativa.trim()) errors.justificativa = 'Informe a justificativa.'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate(values)
  }

  return (
    <>
      {mutation.isError && (
        <p className="text-sm text-destructive" role="alert">
          {mensagemDeSaldoInicial(mutation.error)}
        </p>
      )}

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="saldo-quantidade">Quantidade</Label>
          <Input
            id="saldo-quantidade"
            type="number"
            min="1"
            step="1"
            value={values.quantidade}
            onChange={(event) => handleChange('quantidade', event.target.value)}
            aria-invalid={Boolean(fieldErrors.quantidade)}
          />
          {fieldErrors.quantidade && <p className="text-sm text-destructive">{fieldErrors.quantidade}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="saldo-custo">Custo unitário (R$)</Label>
          <Input
            id="saldo-custo"
            type="number"
            min="0"
            step="0.01"
            value={values.custoUnitario}
            onChange={(event) => handleChange('custoUnitario', event.target.value)}
            aria-invalid={Boolean(fieldErrors.custoUnitario)}
          />
          {fieldErrors.custoUnitario && <p className="text-sm text-destructive">{fieldErrors.custoUnitario}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="saldo-justificativa">Justificativa</Label>
          <Textarea
            id="saldo-justificativa"
            value={values.justificativa}
            maxLength={LIMITE_JUSTIFICATIVA}
            onChange={(event) => handleChange('justificativa', event.target.value)}
            aria-invalid={Boolean(fieldErrors.justificativa)}
          />
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-destructive">{fieldErrors.justificativa}</p>
            <p className="shrink-0 text-xs text-muted-foreground">
              {values.justificativa.length}/{LIMITE_JUSTIFICATIVA}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Registrando...' : 'Registrar saldo'}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function SaldoInicialDialog({ open, onOpenChange, peca }: SaldoInicialDialogProps) {
  const unidade = peca ? (UNIDADE_MEDIDA_LABELS[peca.unidadeMedida] ?? peca.unidadeMedida) : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Saldo inicial</DialogTitle>
          <DialogDescription>
            {peca ? `${peca.codigo} — ${peca.nome}. Saldo atual: ${peca.quantidadeAtual} ${unidade}.` : ''}
          </DialogDescription>
        </DialogHeader>

        {peca && <SaldoInicialForm key={peca.id} peca={peca} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  )
}
