import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { buscarApontamentos, buscarServicosTerceiros, criarApontamento, excluirApontamento } from '@/api/manutencoes'
import { ConfirmarDialog } from '@/components/ConfirmarDialog'
import { TecnicoSelect } from '@/components/TecnicoSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatarData, hojeLocalISO } from '@/lib/datas'
import { mensagemDeErro } from '@/lib/erros'
import { currencyFormatter, horasFormatter } from '@/lib/formatadores'
import { invalidarDadosDeManutencao, manutencaoKeys } from '@/lib/manutencaoQueries'
import type { Apontamento, ApontamentoPayload } from '@/types/Manutencao'

interface ManutencaoApontamentosSectionProps {
  manutencaoId: number
  editavel: boolean
}

type Origem = 'tecnico' | 'terceiro'

interface ApontamentoFormValues {
  origem: Origem
  tecnicoId: string
  servicoTerceiroId: string
  data: string
  horas: string
}

type FieldErrors = Partial<Record<'tecnicoId' | 'servicoTerceiroId' | 'data' | 'horas', string>>

function valoresIniciais(): ApontamentoFormValues {
  return {
    origem: 'tecnico',
    tecnicoId: '',
    servicoTerceiroId: '',
    data: hojeLocalISO(),
    horas: '',
  }
}

export function ManutencaoApontamentosSection({ manutencaoId, editavel }: ManutencaoApontamentosSectionProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ApontamentoFormValues>(() => valoresIniciais())
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [apontamentoAExcluir, setApontamentoAExcluir] = useState<Apontamento | null>(null)

  const query = useQuery({
    queryKey: manutencaoKeys.apontamentos(manutencaoId),
    queryFn: () => buscarApontamentos(manutencaoId),
  })

  const terceirosQuery = useQuery({
    queryKey: manutencaoKeys.terceiros(manutencaoId),
    queryFn: () => buscarServicosTerceiros(manutencaoId),
  })

  const mutation = useMutation({
    mutationFn: async (formValues: ApontamentoFormValues) => {
      const payload: ApontamentoPayload = {
        ...(formValues.origem === 'tecnico'
          ? { tecnicoId: Number(formValues.tecnicoId) }
          : { servicoTerceiroId: Number(formValues.servicoTerceiroId) }),
        data: formValues.data,
        horas: Number(formValues.horas),
      }

      return criarApontamento(manutencaoId, payload)
    },
    onSuccess: async () => {
      setValues(valoresIniciais())
      setFieldErrors({})
      await invalidarDadosDeManutencao(queryClient)
    },
  })

  const exclusao = useMutation({
    mutationFn: async (apontamento: Apontamento) => excluirApontamento(manutencaoId, apontamento.id),
    onSuccess: async () => {
      await invalidarDadosDeManutencao(queryClient)
      setApontamentoAExcluir(null)
    },
  })

  const { reset: resetExclusao } = exclusao

  useEffect(() => {
    if (apontamentoAExcluir) resetExclusao()
  }, [apontamentoAExcluir, resetExclusao])

  function handleChange<Field extends keyof ApontamentoFormValues>(field: Field, value: ApontamentoFormValues[Field]) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }))
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}
    const horas = Number(values.horas)

    if (values.origem === 'tecnico' && !values.tecnicoId) errors.tecnicoId = 'Selecione o técnico.'
    if (values.origem === 'terceiro' && !values.servicoTerceiroId) {
      errors.servicoTerceiroId = 'Selecione o serviço de terceiro.'
    }
    if (!values.data) {
      errors.data = 'Informe a data.'
    } else if (values.data > hojeLocalISO()) {
      errors.data = 'A data não pode ser futura.'
    }
    if (values.horas === '' || !Number.isFinite(horas) || horas <= 0 || horas > 24) {
      errors.horas = 'Informe as horas (maior que 0 e até 24).'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate(values)
  }

  const apontamentos = query.data ?? []
  const terceiros = terceirosQuery.data ?? []
  const totalCusto = apontamentos.reduce((total, item) => total + (item.custoMaoDeObra ?? 0), 0)

  function rotuloOrigem(apontamento: Apontamento): string {
    if (apontamento.tecnicoNome) return apontamento.tecnicoNome
    const servico = terceiros.find((item) => item.id === apontamento.servicoTerceiroId)
    return servico ? `Terceiro: ${servico.descricao}` : 'Serviço de terceiro'
  }

  return (
    <section className="grid gap-3" aria-labelledby="detalhes-apontamentos-titulo">
      <h3 id="detalhes-apontamentos-titulo" className="text-base font-semibold">
        Apontamentos de horas
      </h3>

      <div className="overflow-hidden rounded-lg border">
        {query.isPending ? (
          <p className="p-4 text-sm text-muted-foreground">Carregando...</p>
        ) : query.isError ? (
          <p className="p-4 text-sm text-destructive">
            {mensagemDeErro(query.error, 'Não foi possível carregar os apontamentos.')}
          </p>
        ) : apontamentos.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Nenhum apontamento registrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Técnico / Terceiro</TableHead>
                <TableHead>Horas</TableHead>
                <TableHead>Custo de mão de obra</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apontamentos.map((apontamento) => (
                <TableRow key={apontamento.id}>
                  <TableCell>{formatarData(apontamento.data)}</TableCell>
                  <TableCell className="font-medium">{rotuloOrigem(apontamento)}</TableCell>
                  <TableCell>{horasFormatter.format(apontamento.horas)} h</TableCell>
                  <TableCell>
                    {apontamento.custoMaoDeObra != null ? currencyFormatter.format(apontamento.custoMaoDeObra) : '—'}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!editavel}
                      onClick={() => setApontamentoAExcluir(apontamento)}
                    >
                      Excluir
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={3} className="text-right font-medium">
                  Total de mão de obra
                </TableCell>
                <TableCell className="font-semibold">{currencyFormatter.format(totalCusto)}</TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        )}
      </div>

      {editavel && (
        <form className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2" onSubmit={handleSubmit}>
          <p className="text-sm font-medium sm:col-span-2">Novo apontamento</p>

          {mutation.isError && (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {mensagemDeErro(mutation.error, 'Não foi possível registrar o apontamento. Tente novamente.')}
            </p>
          )}

          <div className="grid gap-2">
            <Label htmlFor="apontamento-origem">Origem</Label>
            <Select
              id="apontamento-origem"
              value={values.origem}
              onChange={(event) => {
                const origem: Origem = event.target.value === 'terceiro' ? 'terceiro' : 'tecnico'
                setValues((currentValues) => ({ ...currentValues, origem, tecnicoId: '', servicoTerceiroId: '' }))
                setFieldErrors((currentErrors) => ({
                  ...currentErrors,
                  tecnicoId: undefined,
                  servicoTerceiroId: undefined,
                }))
              }}
            >
              <option value="tecnico">Técnico</option>
              <option value="terceiro">Serviço de terceiro</option>
            </Select>
          </div>

          {values.origem === 'tecnico' ? (
            <div className="grid gap-2">
              <Label htmlFor="apontamento-tecnico">Técnico</Label>
              <TecnicoSelect
                id="apontamento-tecnico"
                value={values.tecnicoId}
                onChange={(tecnicoId) => handleChange('tecnicoId', tecnicoId)}
                invalid={Boolean(fieldErrors.tecnicoId)}
              />
              {fieldErrors.tecnicoId && <p className="text-sm text-destructive">{fieldErrors.tecnicoId}</p>}
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="apontamento-terceiro">Serviço de terceiro</Label>
              <Select
                id="apontamento-terceiro"
                placeholder={terceiros.length === 0 ? 'Nenhum serviço de terceiro nesta manutenção' : 'Selecione...'}
                value={values.servicoTerceiroId}
                onChange={(event) => handleChange('servicoTerceiroId', event.target.value)}
                aria-invalid={Boolean(fieldErrors.servicoTerceiroId)}
              >
                {terceiros.map((servico) => (
                  <option key={servico.id} value={servico.id}>
                    {servico.descricao}
                    {servico.fornecedor ? ` — ${servico.fornecedor}` : ''}
                  </option>
                ))}
              </Select>
              {fieldErrors.servicoTerceiroId && (
                <p className="text-sm text-destructive">{fieldErrors.servicoTerceiroId}</p>
              )}
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="apontamento-data">Data</Label>
            <Input
              id="apontamento-data"
              type="date"
              max={hojeLocalISO()}
              value={values.data}
              onChange={(event) => handleChange('data', event.target.value)}
              aria-invalid={Boolean(fieldErrors.data)}
            />
            {fieldErrors.data && <p className="text-sm text-destructive">{fieldErrors.data}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="apontamento-horas">Horas trabalhadas</Label>
            <Input
              id="apontamento-horas"
              type="number"
              min="0"
              max="24"
              step="0.25"
              value={values.horas}
              onChange={(event) => handleChange('horas', event.target.value)}
              aria-invalid={Boolean(fieldErrors.horas)}
            />
            {fieldErrors.horas && <p className="text-sm text-destructive">{fieldErrors.horas}</p>}
          </div>

          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Registrando...' : 'Registrar apontamento'}
            </Button>
          </div>
        </form>
      )}

      <ConfirmarDialog
        open={Boolean(apontamentoAExcluir)}
        onOpenChange={(open) => {
          if (!open) setApontamentoAExcluir(null)
        }}
        titulo="Excluir apontamento"
        descricao={
          apontamentoAExcluir
            ? `Excluir o apontamento de ${horasFormatter.format(apontamentoAExcluir.horas)} h de ${formatarData(apontamentoAExcluir.data)}? As horas deixarão de compor o custo de mão de obra.`
            : ''
        }
        rotuloConfirmar="Excluir"
        rotuloPendente="Excluindo..."
        pendente={exclusao.isPending}
        erro={exclusao.isError ? mensagemDeErro(exclusao.error, 'Não foi possível excluir o apontamento. Tente novamente.') : null}
        onConfirmar={() => {
          if (apontamentoAExcluir) exclusao.mutate(apontamentoAExcluir)
        }}
      />
    </section>
  )
}
