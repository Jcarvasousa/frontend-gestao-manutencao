import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { buscarSetores, inativarSetor, reativarSetor } from '@/api/setores'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MotivoDialog } from '@/components/MotivoDialog'
import { SetorFormDialog } from '@/components/SetorFormDialog'
import { SubNav } from '@/components/SubNav'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { GRUPO_CADASTROS } from '@/lib/navegacao'
import { mensagemDeErro } from '@/lib/erros'
import type { Setor } from '@/types/Setor'

type FiltroStatus = '' | 'ativos' | 'inativos'

export function Setores() {
  const queryClient = useQueryClient()
  const [nome, setNome] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<FiltroStatus>('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [setorEmEdicao, setSetorEmEdicao] = useState<Setor | null>(null)
  const [setorAInativar, setSetorAInativar] = useState<Setor | null>(null)

  const query = useQuery({
    queryKey: ['setores', 'todos'],
    queryFn: () => buscarSetores(),
  })

  const inativacao = useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => inativarSetor(id, { motivo }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['setores'] })
      setSetorAInativar(null)
    },
  })

  const reativacao = useMutation({
    mutationFn: (id: number) => reativarSetor(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['setores'] }),
  })

  const { reset: resetInativacao } = inativacao

  useEffect(() => {
    if (setorAInativar) resetInativacao()
  }, [setorAInativar, resetInativacao])

  const termo = nome.trim().toLowerCase()
  const setores = (query.data ?? []).filter((setor) => {
    if (termo && !setor.nome.toLowerCase().includes(termo)) return false
    if (statusFiltro === 'ativos' && !setor.ativo) return false
    if (statusFiltro === 'inativos' && setor.ativo) return false
    return true
  })

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <p className="text-sm font-medium text-muted-foreground">Módulo</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Setores</h2>

      <SubNav itens={GRUPO_CADASTROS.abas} rotulo="Cadastros" />

      <div className="mt-6 flex justify-end">
        <Button onClick={() => setIsCreateDialogOpen(true)}>Novo setor</Button>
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
        <div className="flex-1">
          <label className="mb-1.5 block text-sm font-medium" htmlFor="filtro-status">
            Status
          </label>
          <select
            id="filtro-status"
            value={statusFiltro}
            onChange={(event) => {
              const valor = event.target.value
              setStatusFiltro(valor === 'ativos' || valor === 'inativos' ? valor : '')
            }}
            className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          >
            <option value="">Todos</option>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
          </select>
        </div>
      </div>

      {reativacao.isError && (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {mensagemDeErro(reativacao.error, 'Não foi possível reativar o setor. Tente novamente.')}
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-lg border">
        {query.isPending ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando...</p>
        ) : query.isError ? (
          <p className="p-6 text-sm text-destructive">Não foi possível carregar os setores.</p>
        ) : setores.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Nenhum setor encontrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {setores.map((setor) => (
                <TableRow key={setor.id}>
                  <TableCell className="font-medium">{setor.nome}</TableCell>
                  <TableCell>
                    {setor.ativo ? (
                      <Badge>Ativo</Badge>
                    ) : (
                      <Badge variant="secondary" title={setor.motivoInativacao ?? undefined}>
                        Inativo
                      </Badge>
                    )}
                    {!setor.ativo && setor.motivoInativacao && (
                      <span className="mt-1 block max-w-xs text-xs text-muted-foreground">
                        {setor.motivoInativacao}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        aria-label={`Editar setor ${setor.nome}`}
                        title={`Editar setor ${setor.nome}`}
                        variant="ghost"
                        size="icon"
                        onClick={() => setSetorEmEdicao(setor)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      {setor.ativo ? (
                        <Button size="sm" variant="outline" onClick={() => setSetorAInativar(setor)}>
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reativacao.isPending && reativacao.variables === setor.id}
                          onClick={() => reativacao.mutate(setor.id)}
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

      <SetorFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
      <SetorFormDialog
        open={Boolean(setorEmEdicao)}
        onOpenChange={(open) => {
          if (!open) setSetorEmEdicao(null)
        }}
        setor={setorEmEdicao}
      />
      <MotivoDialog
        open={Boolean(setorAInativar)}
        onOpenChange={(open) => {
          if (!open) setSetorAInativar(null)
        }}
        titulo="Inativar setor"
        descricao={setorAInativar ? `Informe o motivo da inativação do setor "${setorAInativar.nome}".` : ''}
        rotuloConfirmar="Inativar"
        rotuloPendente="Inativando..."
        pendente={inativacao.isPending}
        erro={
          inativacao.isError
            ? mensagemDeErro(inativacao.error, 'Não foi possível inativar o setor. Tente novamente.')
            : null
        }
        onConfirmar={(motivo) => {
          if (setorAInativar) inativacao.mutate({ id: setorAInativar.id, motivo })
        }}
      />
    </section>
  )
}
