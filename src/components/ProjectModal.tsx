import React, { useState } from 'react'

interface ProjectModalProps {
  isOpen: boolean
  initialProject?: string
  onClose: () => void
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  initialProject = '',
  onClose,
}) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [interest, setInterest] = useState(initialProject || 'Vertex One — Jardins')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
  }

  const handleResetAndClose = () => {
    setSubmitted(false)
    setName('')
    setEmail('')
    setMessage('')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-[#0B0C0E]/90 md:backdrop-blur-lg overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[92svh] overflow-y-auto bg-[#121418] border border-[#F4F3EF]/15 p-6 sm:p-8 md:p-12 shadow-2xl my-auto">
        <button
          type="button"
          onClick={handleResetAndClose}
          className="absolute top-6 right-6 font-mono text-[11px] tracking-[0.22em] uppercase text-[#7B7E85] hover:text-[#F4F3EF] transition-colors"
        >
          Fechar [ESC]
        </button>

        {!submitted ? (
          <>
            <p className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#B89668] mb-3">
              Atendimento Privativo • Vertex Concierge
            </p>
            <h3 id="modal-title" className="font-display text-2xl md:text-3xl text-[#F4F3EF] mb-2">
              Iniciar um Projeto
            </h3>
            <p className="text-sm text-[#7B7E85] mb-8 max-w-lg">
              Agende uma apresentação confidencial em nosso showroom arquitetônico ou solicite o
              dossiê técnico completo.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#D5C8B8] mb-2">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full bg-[#0B0C0E] border border-[#F4F3EF]/15 px-4 py-3 text-sm text-[#F4F3EF] placeholder-[#7B7E85]/60 focus:outline-none focus:border-[#B89668]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#D5C8B8] mb-2">
                    E-mail Corporativo ou Pessoal
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@dominio.com.br"
                    className="w-full bg-[#0B0C0E] border border-[#F4F3EF]/15 px-4 py-3 text-sm text-[#F4F3EF] placeholder-[#7B7E85]/60 focus:outline-none focus:border-[#B89668]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#D5C8B8] mb-2">
                  Empreendimento ou Escopo de Interesse
                </label>
                <select
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full bg-[#0B0C0E] border border-[#F4F3EF]/15 px-4 py-3 text-sm text-[#F4F3EF] focus:outline-none focus:border-[#B89668]"
                >
                  <option value="Vertex One — Jardins">Vertex One — Jardins (SP)</option>
                  <option value="Horizon Residence — Jurerê">Horizon Residence — Jurerê (SC)</option>
                  <option value="Altitude Corporate — Faria Lima">Altitude Corporate — Faria Lima (SP)</option>
                  <option value="Projeto Sob Medida / Investimento">Projeto Sob Medida / Incorporação</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#D5C8B8] mb-2">
                  Observações
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Preferência de metragem, tipologia ou disponibilidade para reunião..."
                  className="w-full bg-[#0B0C0E] border border-[#F4F3EF]/15 px-4 py-3 text-sm text-[#F4F3EF] placeholder-[#7B7E85]/60 focus:outline-none focus:border-[#B89668]"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <span className="font-mono text-[10px] text-[#7B7E85] tracking-[0.14em] uppercase">
                  Resposta em até 4h úteis
                </span>
                <button
                  type="submit"
                  className="px-7 py-3.5 bg-[#B89668] text-[#0B0C0E] font-mono text-[11px] tracking-[0.26em] uppercase font-medium hover:bg-[#D4B483] transition-colors"
                >
                  Solicitar Dossiê →
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="py-10 text-center">
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-3">
              Solicitação Registrada
            </p>
            <h3 className="font-display text-3xl text-[#F4F3EF] mb-4">
              Obrigado, {name || 'Visitante'}.
            </h3>
            <p className="text-sm text-[#D5C8B8]/80 max-w-md mx-auto mb-8 leading-relaxed">
              Nossa diretoria de novos negócios recebeu seu interesse em{' '}
              <span className="text-[#F4F3EF]">{interest}</span> e enviará o dossiê arquitetônico
              para <span className="text-[#F4F3EF]">{email}</span>.
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="px-7 py-3 border border-[#B89668] font-mono text-[11px] tracking-[0.24em] uppercase text-[#F4F3EF] hover:bg-[#B89668] hover:text-[#0B0C0E] transition-colors"
            >
              Retornar à Experiência
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
