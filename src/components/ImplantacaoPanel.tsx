import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { encerrarImplantacao, reabrirImplantacao } from '@/api/implantacao'
import { ConfirmarDialog } from '@/components/ConfirmarDialog'
import { MotivoDialog } from '@/components/MotivoDialog'
import { Button } from '@/components/ui/button'
import { mensagemDeErro } from '@/lib/erros'

interface ImplantacaoPanelProps {
  ativa: boolean
}

export function ImplantacaoPanel({ ativa }: ImplantacaoPanelProps) {
  const queryClient = useQueryClient()
  const [encerrando, setEncerrando] = useState(false)
  const [reabrindo, setReabrindo] = useState(false)

  const encerramento = useMutation({
    mutationFn: () => encerrarImplantacao(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['implantacao'] })
      setEncerrando(false)
    },
  })

  const reabertura = useMutation({
    mutationFn: (justificativa: string) => reabrirImplantacao(justificativa),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['implantacao'] })
      setReabrindo(false)
    },
  })

  const { reset: resetEncerramento } = encerramento
  const { reset: resetReabertura } = reabertura

  useEffect(() => {
    if (encerrando) resetEncerramento()
  }, [encerrando, resetEncerramento])

  useEffect(() => {
    if (reabrindo) resetReabertura()
  }, [reabrindo, resetReabertura])

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm">
        <p className="font-medium">{ativa ? 'Implantação em andamento' : 'Implantação encerrada'}</p>
        <p className="mt-1 text-muted-foreground">
          {ativa
            ? 'Use "Saldo inicial" em cada peça para lançar o estoque que já existe hoje. Ao terminar, encerre a implantação: depois disso o saldo só muda por compras recebidas e uso em manutenções.'
            : 'O saldo inicial não pode mais ser lançado. O estoque muda apenas por compras recebidas e uso em manutenções.'}
        </p>
      </div>
      {ativa ? (
        <Button variant="outline" className="shrink-0" onClick={() => setEncerrando(true)}>
          Encerrar implantação
        </Button>
      ) : (
        <Button variant="outline" className="shrink-0" onClick={() => setReabrindo(true)}>
          Reabrir implantação
        </Button>
      )}

      <ConfirmarDialog
        open={encerrando}
        onOpenChange={setEncerrando}
        titulo="Encerrar implantação"
        descricao="Encerrar a implantação? Depois disso não será mais possível lançar saldo inicial nas peças, a menos que a implantação seja reaberta com uma justificativa."
        rotuloConfirmar="Encerrar implantação"
        rotuloPendente="Encerrando..."
        pendente={encerramento.isPending}
        erro={
          encerramento.isError
            ? mensagemDeErro(encerramento.error, 'Não foi possível encerrar a implantação. Tente novamente.')
            : null
        }
        onConfirmar={() => encerramento.mutate()}
      />

      <MotivoDialog
        open={reabrindo}
        onOpenChange={setReabrindo}
        titulo="Reabrir implantação"
        descricao="Reabrir a implantação é uma exceção: libera novamente o lançamento de saldo inicial e fica registrado com a justificativa."
        rotuloCampo="Justificativa"
        rotuloConfirmar="Reabrir implantação"
        rotuloPendente="Reabrindo..."
        destrutivo={false}
        pendente={reabertura.isPending}
        erro={
          reabertura.isError
            ? mensagemDeErro(reabertura.error, 'Não foi possível reabrir a implantação. Tente novamente.')
            : null
        }
        onConfirmar={(justificativa) => reabertura.mutate(justificativa)}
      />
    </div>
  )
}
