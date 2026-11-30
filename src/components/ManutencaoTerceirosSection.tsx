import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { buscarServicosTerceiros, criarServicoTerceiro, removerServicoTerceiro } from '@/api/manutencoes'
import { ConfirmarDialog } from '@/components/ConfirmarDialog'
import { ServicoTerceiroEdicaoDialog } from '@/components/ServicoTerceiroEdicaoDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensagemDeErro } from '@/lib/erros'
import { currencyFormatter } from '@/lib/formatadores'
import { invalidarDadosDeManutencao, manutencaoKeys } from '@/lib/manutencaoQueries'
import type { ServicoTerceiro, ServicoTerceiroPayload } from '@/types/Manutencao'

interface ManutencaoTerceirosSectionProps {
  manutencaoId: number
  editavel: boolean
  // Edição e exclusão só valem com a manutenção ABERTA.
  edicaoValorPermitida: boolean
}

interface TerceiroFormValues {
  descricao: string
  fornecedor: string
  valor: string
}

type FieldErrors = Partial<Record<'descricao' | 'valor', string>>

function valoresIniciais(): TerceiroFormValues {
  return {
    descricao: '',
    fornecedor: '',
    valor: '',
  }
}

export function ManutencaoTerceirosSection({
  manutencaoId,
  editavel,
  edicaoValorPermitida,
}: ManutencaoTerceirosSectionProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<TerceiroFormValues>(() => valoresIniciais())
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [servicoARemover, setServicoARemover] = useState<ServicoTerceiro | null>(null)
  const [servicoEmEdicao, setServicoEmEdicao] = useState<ServicoTerceiro | null>(null)

  const query = useQuery({
    queryKey: manutencaoKeys.terceiros(manutencaoId),
    queryFn: () => buscarServicosTerceiros(manutencaoId),
  })

  const mutation = useMutation({
    mutationFn: async (formValues: TerceiroFormValues) => {
      const payload: ServicoTerceiroPayload = {
        manutencaoId,
        descricao: formValues.descricao.trim(),
        fornecedor: formValues.fornecedor.trim() || null,
        valor: Number(formValues.valor),
      }

      return criarServicoTerceiro(payload)
    },
    onSuccess: async () => {
      setValues(valoresIniciais())
      setFieldErrors({})
      await invalidarDadosDeManutencao(queryClient)
    },
  })

  const remocao = useMutation({
    mutationFn: async (servico: ServicoTerceiro) => removerServicoTerceiro(servico.id),
    onSuccess: async () => {
      await invalidarDadosDeManutencao(queryClient)
      setServicoARemover(null)
    },
  })

  const { reset: resetMutation } = mutation
  const { reset: resetRemocao } = remocao

  useEffect(() => {
    setValues(valoresIniciais())
    setFieldErrors({})
    resetMutation()
  }, [manutencaoId, resetMutation])

  useEffect(() => {
    if (servicoARemover) resetRemocao()
  }, [servicoARemover, resetRemocao])

  function handleChange<Field extends keyof TerceiroFormValues>(field: Field, value: TerceiroFormValues[Field]) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }))
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}

    if (!values.descricao.trim()) errors.descricao = 'Informe a descrição do serviço.'

    const valor = Number(values.valor)
    if (values.valor === '' || !Number.isFinite(valor) || valor <= 0) {
      errors.valor = 'Informe um valor maior que 0.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate(values)
  }

  const servicos = query.data ?? []
  const totalCusto = servicos.reduce((total, item) => total + item.valor, 0)

  return (
    <section className="grid gap-3" aria-labelledby="detalhes-terceiros-titulo">
      <h3 id="detalhes-terceiros-titulo" className="text-base font-semibold">
        Serviços de terceiros
      </h3>

      <div className="overflow-hidden rounded-lg border">
        {query.isPending ? (
          <p className="p-4 text-sm text-muted-foreground">Carregando...</p>
        ) : query.isError ? (
          <p className="p-4 text-sm text-destructive">
            {mensagemDeErro(query.error, 'Não foi possível carregar os serviços de terceiros.')}
          </p>
        ) : servicos.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Nenhum serviço de terceiro registrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serviço</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Observação</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {servicos.map((servico) => (
                <TableRow key={servico.id}>
                  <TableCell className="font-medium">{servico.descricao}</TableCell>
                  <TableCell>{servico.fornecedor ?? '—'}</TableCell>
                  <TableCell>{currencyFormatter.format(servico.valor)}</TableCell>
                  <TableCell>{servico.observacao ?? '—'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!edicaoValorPermitida}
                        onClick={() => setServicoEmEdicao(servico)}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!editavel}
                        onClick={() => setServicoARemover(servico)}
                      >
                        Remover
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={2} className="text-right font-medium">
                  Total de terceiros
                </TableCell>
                <TableCell className="font-semibold">{currencyFormatter.format(totalCusto)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableBody>
          </Table>
        )}
      </div>

      {editavel && (
        <form className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2" onSubmit={handleSubmit}>
          <p className="text-sm font-medium sm:col-span-2">Nova nota de serviço de terceiro</p>

          {mutation.isError && (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {mensagemDeErro(mutation.error, 'Não foi possível registrar o serviço de terceiro. Tente novamente.')}
            </p>
          )}

          <div className="grid gap-2">
            <Label htmlFor="terceiro-descricao">Descrição</Label>
            <Input
              id="terceiro-descricao"
              value={values.descricao}
              onChange={(event) => handleChange('descricao', event.target.value)}
              aria-invalid={Boolean(fieldErrors.descricao)}
            />
            {fieldErrors.descricao && <p className="text-sm text-destructive">{fieldErrors.descricao}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="terceiro-fornecedor">Fornecedor</Label>
            <Input
              id="terceiro-fornecedor"
              value={values.fornecedor}
              onChange={(event) => handleChange('fornecedor', event.target.value)}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="terceiro-valor">Valor (R$)</Label>
            <Input
              id="terceiro-valor"
              type="number"
              min="0"
              step="0.01"
              value={values.valor}
              onChange={(event) => handleChange('valor', event.target.value)}
              aria-invalid={Boolean(fieldErrors.valor)}
            />
            {fieldErrors.valor && <p className="text-sm text-destructive">{fieldErrors.valor}</p>}
          </div>

          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Registrando...' : 'Registrar terceiro'}
            </Button>
          </div>
        </form>
      )}

      <ServicoTerceiroEdicaoDialog
        open={Boolean(servicoEmEdicao)}
        onOpenChange={(open) => {
          if (!open) setServicoEmEdicao(null)
        }}
        servico={servicoEmEdicao}
      />

      <ConfirmarDialog
        open={Boolean(servicoARemover)}
        onOpenChange={(open) => {
          if (!open) setServicoARemover(null)
        }}
        titulo="Remover serviço de terceiro"
        descricao={
          servicoARemover
            ? `Remover o serviço "${servicoARemover.descricao}" desta manutenção? O valor deixará de compor o custo.`
            : ''
        }
        rotuloConfirmar="Remover"
        rotuloPendente="Removendo..."
        pendente={remocao.isPending}
        erro={
          remocao.isError
            ? mensagemDeErro(remocao.error, 'Não foi possível remover o serviço de terceiro. Tente novamente.')
            : null
        }
        onConfirmar={() => {
          if (servicoARemover) remocao.mutate(servicoARemover)
        }}
      />
    </section>
  )
}
