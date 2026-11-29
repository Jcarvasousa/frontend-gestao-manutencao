import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const LIMITE = 255

interface MotivoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  titulo: string
  descricao: string
  rotuloCampo?: string
  rotuloConfirmar: string
  rotuloPendente: string
  rotuloVoltar?: string
  destrutivo?: boolean
  pendente: boolean
  erro: string | null
  onConfirmar: (motivo: string) => void
}

type MotivoFormProps = Omit<MotivoDialogProps, 'open' | 'titulo' | 'descricao' | 'erro'>

// Montado só com o diálogo aberto: o texto recomeça vazio a cada abertura.
function MotivoForm({
  onOpenChange,
  rotuloCampo = 'Motivo',
  rotuloConfirmar,
  rotuloPendente,
  rotuloVoltar = 'Voltar',
  destrutivo = true,
  pendente,
  onConfirmar,
}: MotivoFormProps) {
  const [texto, setTexto] = useState('')
  const [erroCampo, setErroCampo] = useState<string | null>(null)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const valor = texto.trim()
    if (!valor) {
      setErroCampo(`Informe ${rotuloCampo === 'Justificativa' ? 'a justificativa' : 'o motivo'}.`)
      return
    }
    onConfirmar(valor)
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="motivo-texto">{rotuloCampo}</Label>
        <Textarea
          id="motivo-texto"
          value={texto}
          maxLength={LIMITE}
          onChange={(event) => {
            setTexto(event.target.value)
            setErroCampo(null)
          }}
          aria-invalid={Boolean(erroCampo)}
        />
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-destructive">{erroCampo}</p>
          <p className="shrink-0 text-xs text-muted-foreground">
            {texto.length}/{LIMITE}
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pendente}>
          {rotuloVoltar}
        </Button>
        <Button type="submit" variant={destrutivo ? 'destructive' : 'default'} disabled={pendente}>
          {pendente ? rotuloPendente : rotuloConfirmar}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function MotivoDialog({ open, onOpenChange, titulo, descricao, erro, ...formProps }: MotivoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>

        {erro && (
          <p className="text-sm text-destructive" role="alert">
            {erro}
          </p>
        )}

        <MotivoForm onOpenChange={onOpenChange} {...formProps} />
      </DialogContent>
    </Dialog>
  )
}
