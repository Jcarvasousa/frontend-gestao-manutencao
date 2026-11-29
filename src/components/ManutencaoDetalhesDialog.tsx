import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { buscarManutencao, cancelarManutencao } from '@/api/manutencoes'
import { ManutencaoConcluirDialog } from '@/components/ManutencaoConcluirDialog'
import { ManutencaoPecasSection } from '@/components/ManutencaoPecasSection'
import { ManutencaoApontamentosSection } from '@/components/ManutencaoApontamentosSection'
import { ManutencaoTerceirosSection } from '@/components/ManutencaoTerceirosSection'
import { MotivoDialog } from '@/components/MotivoDialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatarData } from '@/lib/datas'
import { mensagemDeErro } from '@/lib/erros'
import { invalidarDadosDeManutencao, manutencaoKeys } from '@/lib/manutencaoQueries'
import { manutencaoAceitaAlteracoes, STATUS_MANUTENCAO_LABELS } from '@/types/Manutencao'

interface ManutencaoDetalhesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  manutencaoId: number | null
}

export function ManutencaoDetalhesDialog({ open, onOpenChange, manutencaoId }: ManutencaoDetalhesDialogProps) {
  const queryClient = useQueryClient()
  const [isConcluirOpen, setIsConcluirOpen] = useState(false)
  const [isCancelarOpen, setIsCancelarOpen] = useState(false)

  const query = useQuery({
    queryKey: manutencaoKeys.detalhe(manutencaoId ?? 0),
    queryFn: () => buscarManutencao(manutencaoId ?? 0),
    enabled: open && manutencaoId != null,
  })

  const cancelar = useMutation({
    mutationFn: async ({ id, motivo }: { id: number; motivo: string }) => cancelarManutencao(id, motivo),
    onSuccess: async () => {
      await invalidarDadosDeManutencao(queryClient)
      setIsCancelarOpen(false)
    },
  })

  const { reset: resetCancelar } = cancelar

  useEffect(() => {
    if (open) {
      setIsConcluirOpen(false)
      setIsCancelarOpen(false)
      resetCancelar()
    }
  }, [open, manutencaoId, resetCancelar])

  useEffect(() => {
    if (isCancelarOpen) resetCancelar()
  }, [isCancelarOpen, resetCancelar])

  const manutencao = query.data
  const editavel = manutencao ? manutencaoAceitaAlteracoes(manutencao.status) : false

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Detalhes da manutenção</DialogTitle>
          <DialogDescription>
            {manutencao
              ? `Máquina ${manutencao.maquinaCodigo} — ${manutencao.problemaDescricao}`
              : 'Peças, apontamentos e serviços de terceiros desta manutenção.'}
          </DialogDescription>
        </DialogHeader>

        {query.isPending ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : query.isError ? (
          <p className="text-sm text-destructive" role="alert">
            {mensagemDeErro(query.error, 'Não foi possível carregar a manutenção.')}
          </p>
        ) : (
          <div className="grid gap-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">
                <span className="text-muted-foreground">Status: </span>
                <span className="font-medium">{STATUS_MANUTENCAO_LABELS[query.data.status]}</span>
              </p>

              {editavel && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={() => setIsConcluirOpen(true)}>
                    Concluir
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => setIsCancelarOpen(true)}>
                    Cancelar manutenção
                  </Button>
                </div>
              )}
            </div>

            {(query.data.dataInicio || query.data.dataConclusao || query.data.dataParada) && (
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Início</dt>
                  <dd className="font-medium">{formatarData(query.data.dataInicio)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Conclusão</dt>
                  <dd className="font-medium">{formatarData(query.data.dataConclusao)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Parada da máquina</dt>
                  <dd className="font-medium">{formatarData(query.data.dataParada)}</dd>
                </div>
              </dl>
            )}

            {query.data.status === 'CANCELADA' && (
              <div className="grid gap-1 text-sm">
                <p className="text-muted-foreground">Manutenção cancelada: os dados abaixo são somente leitura.</p>
                {query.data.motivoCancelamento && (
                  <p>
                    <span className="text-muted-foreground">Motivo do cancelamento: </span>
                    <span className="font-medium">{query.data.motivoCancelamento}</span>
                  </p>
                )}
              </div>
            )}
            {query.data.status === 'CONCLUIDA' && (
              <p className="text-sm text-muted-foreground">Manutenção concluída: os dados abaixo são somente leitura.</p>
            )}

            <ManutencaoPecasSection manutencaoId={query.data.id} editavel={editavel} />
            <ManutencaoApontamentosSection key={query.data.id} manutencaoId={query.data.id} editavel={editavel} />
            <ManutencaoTerceirosSection
              manutencaoId={query.data.id}
              editavel={editavel}
              edicaoValorPermitida={query.data.status === 'ABERTA'}
            />
          </div>
        )}

        <ManutencaoConcluirDialog
          open={isConcluirOpen}
          onOpenChange={setIsConcluirOpen}
          manutencao={query.data ?? null}
        />

        <MotivoDialog
          open={isCancelarOpen}
          onOpenChange={setIsCancelarOpen}
          titulo="Cancelar manutenção"
          descricao="Cancelar esta manutenção? As peças utilizadas serão devolvidas ao estoque e não será mais possível alterá-la. Esta ação não pode ser desfeita."
          rotuloCampo="Motivo do cancelamento"
          rotuloConfirmar="Cancelar manutenção"
          rotuloPendente="Cancelando..."
          rotuloVoltar="Voltar"
          pendente={cancelar.isPending}
          erro={cancelar.isError ? mensagemDeErro(cancelar.error, 'Não foi possível cancelar a manutenção. Tente novamente.') : null}
          onConfirmar={(motivo) => {
            if (manutencaoId != null) cancelar.mutate({ id: manutencaoId, motivo })
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
