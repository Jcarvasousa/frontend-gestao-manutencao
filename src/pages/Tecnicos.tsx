import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { buscarTecnicos, inativarTecnico, reativarTecnico } from '@/api/tecnicos'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MotivoDialog } from '@/components/MotivoDialog'
import { TecnicoFormDialog } from '@/components/TecnicoFormDialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { mensagemDeErro } from '@/lib/erros'
import type { Tecnico } from '@/types/Tecnico'
import { SubNav } from '@/components/SubNav'
import { GRUPO_CADASTROS } from '@/lib/navegacao'

const PAGE_SIZE = 10

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function Tecnicos() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [nome, setNome] = useState('')
  const [debouncedNome, setDebouncedNome] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [tecnicoEmEdicao, setTecnicoEmEdicao] = useState<Tecnico | null>(null)
  const [tecnicoAInativar, setTecnicoAInativar] = useState<Tecnico | null>(null)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedNome(nome.trim())
      setPage(0)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [nome])

  const query = useQuery({
    queryKey: ['tecnicos', { page, size: PAGE_SIZE, nome: debouncedNome }],
    queryFn: () => buscarTecnicos({
      page,
      size: PAGE_SIZE,
      nome: debouncedNome || undefined,
    }),
  })

  const inativacao = useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => inativarTecnico(id, { motivo }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tecnicos'] })
      setTecnicoAInativar(null)
    },
  })

  const reativacao = useMutation({
    mutationFn: (id: number) => reativarTecnico(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tecnicos'] }),
  })

  const { reset: resetInativacao } = inativacao

  useEffect(() => {
    if (tecnicoAInativar) resetInativacao()
  }, [tecnicoAInativar, resetInativacao])

  const paginaAtual = (query.data?.number ?? page) + 1
  const totalPaginas = query.data?.totalPages ?? 0
  const tecnicos = query.data?.content ?? []

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <p className="text-sm font-medium text-muted-foreground">Módulo</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Técnicos</h2>

      <SubNav itens={GRUPO_CADASTROS.abas} rotulo="Cadastros" />

      <div className="mt-6 flex justify-end">
        <Button onClick={() => setIsCreateDialogOpen(true)}>Novo Técnico</Button>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label className="mb-1.5 block text-sm font-medium" htmlFor="filtro-nome">
            Nome
          </label>
          <Input
            id="filtro-nome"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Filtrar por nome"
          />
        </div>
      </div>

      {reativacao.isError && (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {mensagemDeErro(reativacao.error, 'Não foi possível reativar o técnico. Tente novamente.')}
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-lg border">
        {query.isPending ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando...</p>
        ) : query.isError ? (
          <p className="p-6 text-sm text-destructive">Não foi possível carregar os técnicos.</p>
        ) : tecnicos.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Nenhum técnico encontrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Salário mensal</TableHead>
                <TableHead>Carga horária diária</TableHead>
                <TableHead>Custo por hora</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tecnicos.map((tecnico) => (
                <TableRow key={tecnico.id}>
                  <TableCell className="font-medium">{tecnico.nome}</TableCell>
                  <TableCell>{currencyFormatter.format(tecnico.salarioMensal)}</TableCell>
                  <TableCell>{tecnico.cargaHorariaDiaria} h</TableCell>
                  <TableCell>{currencyFormatter.format(tecnico.custoPorHora)}</TableCell>
                  <TableCell>
                    {tecnico.ativo ? (
                      <Badge>Ativo</Badge>
                    ) : (
                      <Badge variant="secondary" title={tecnico.motivoInativacao ?? undefined}>
                        Inativo
                      </Badge>
                    )}
                    {!tecnico.ativo && tecnico.motivoInativacao && (
                      <span className="mt-1 block max-w-xs text-xs text-muted-foreground">
                        {tecnico.motivoInativacao}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        aria-label={`Editar técnico ${tecnico.nome}`}
                        title={`Editar técnico ${tecnico.nome}`}
                        variant="ghost"
                        size="icon"
                        onClick={() => setTecnicoEmEdicao(tecnico)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      {tecnico.ativo ? (
                        <Button size="sm" variant="outline" onClick={() => setTecnicoAInativar(tecnico)}>
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reativacao.isPending && reativacao.variables === tecnico.id}
                          onClick={() => reativacao.mutate(tecnico.id)}
                        >
                          Reativar
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {!query.isPending && !query.isError && query.data && (
        <div className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">{query.data.totalElements} registros</p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setPage((currentPage) => currentPage - 1)}
              disabled={query.data.first}
            >
              Anterior
            </Button>
            <span className="min-w-28 text-center">
              Página {paginaAtual} de {totalPaginas}
            </span>
            <Button
              variant="outline"
              onClick={() => setPage((currentPage) => currentPage + 1)}
              disabled={query.data.last}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}

      <TecnicoFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
      <TecnicoFormDialog
        open={Boolean(tecnicoEmEdicao)}
        onOpenChange={(open) => {
          if (!open) setTecnicoEmEdicao(null)
        }}
        tecnico={tecnicoEmEdicao}
      />
      <MotivoDialog
        open={Boolean(tecnicoAInativar)}
        onOpenChange={(open) => {
          if (!open) setTecnicoAInativar(null)
        }}
        titulo="Inativar técnico"
        descricao={tecnicoAInativar ? `Informe o motivo da inativação do técnico "${tecnicoAInativar.nome}".` : ''}
        rotuloConfirmar="Inativar"
        rotuloPendente="Inativando..."
        pendente={inativacao.isPending}
        erro={
          inativacao.isError
            ? mensagemDeErro(inativacao.error, 'Não foi possível inativar o técnico. Tente novamente.')
            : null
        }
        onConfirmar={(motivo) => {
          if (tecnicoAInativar) inativacao.mutate({ id: tecnicoAInativar.id, motivo })
        }}
      />
    </section>
  )
}
