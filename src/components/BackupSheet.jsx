import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Download, Upload, Share2 } from 'lucide-react'
import { buildBackup, getBackupFileName, parseBackup, restoreBackup } from '../utils/data.js'

// Bottom sheet with backup actions. Render it inside <AnimatePresence>.
// onRestored() is called after a successful restore so the parent can reload its data.

export default function BackupSheet({ onClose, onRestored }) {
  const fileRef = useRef(null)
  const [pending, setPending] = useState(null)   // parsed backup awaiting confirmation
  const [status, setStatus]   = useState(null)   // { type: 'ok' | 'error', text }

  const makeFile = () => {
    const json = JSON.stringify(buildBackup(), null, 2)
    return new File([json], getBackupFileName(), { type: 'application/json' })
  }

  const handleDownload = () => {
    try {
      const file = makeFile()
      const url  = URL.createObjectURL(file)
      const a    = document.createElement('a')
      a.href = url
      a.download = file.name
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus({ type: 'ok', text: 'Backup baixado.' })
    } catch {
      setStatus({ type: 'error', text: 'Não foi possível gerar o backup.' })
    }
  }

  const handleShare = async () => {
    try {
      const file = makeFile()
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Backup AutônomoApp' })
        setStatus({ type: 'ok', text: 'Backup compartilhado.' })
      } else {
        handleDownload()
      }
    } catch (e) {
      if (e?.name !== 'AbortError') setStatus({ type: 'error', text: 'Falha ao compartilhar.' })
    }
  }

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = parseBackup(await file.text())
      setPending(parsed)
      setStatus(null)
    } catch (err) {
      setPending(null)
      setStatus({ type: 'error', text: err.message })
    }
  }

  const handleConfirmRestore = () => {
    const counts = restoreBackup(pending)
    setPending(null)
    setStatus({
      type: 'ok',
      text: `Restaurado: ${counts.clients} cliente(s), ${counts.payments} pagamento(s), ${counts.occasions} visita(s) avulsa(s).`,
    })
    onRestored?.()
  }

  const canShare = typeof navigator !== 'undefined' && !!navigator.share

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={S.overlay} onClick={onClose}
      />
      <div style={S.sheetWrapper}>
        <motion.div
          initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
          style={S.sheet}
        >
          <div style={S.header}>
            <div>
              <p style={S.title}>Backup dos dados</p>
              <p style={S.sub}>Clientes, pagamentos, agenda e observações</p>
            </div>
            <button style={S.close} onClick={onClose}><X size={18} /></button>
          </div>

          {pending ? (
            <>
              <p style={S.warn}>
                Restaurar vai <strong>substituir</strong> todos os dados atuais por{' '}
                {pending.data.clients.length} cliente(s) e {pending.data.payments.length} pagamento(s)
                {pending.exportedAt ? ` do backup de ${new Date(pending.exportedAt).toLocaleDateString('pt-BR')}` : ''}.
                Essa ação não pode ser desfeita.
              </p>
              <div style={S.row}>
                <button style={S.btnGhost} onClick={() => setPending(null)}>Cancelar</button>
                <button style={S.btnDanger} onClick={handleConfirmRestore}>Restaurar</button>
              </div>
            </>
          ) : (
            <div style={S.actions}>
              <button style={S.btnPrimary} onClick={handleDownload}>
                <Download size={16} />Baixar backup
              </button>
              {canShare && (
                <button style={S.btnGhost} onClick={handleShare}>
                  <Share2 size={16} />Compartilhar / salvar no Drive
                </button>
              )}
              <button style={S.btnGhost} onClick={() => fileRef.current?.click()}>
                <Upload size={16} />Restaurar de arquivo
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleFile} style={{ display: 'none' }} />
            </div>
          )}

          {status && (
            <p style={{ ...S.status, color: status.type === 'ok' ? 'var(--accent)' : 'var(--danger)' }}>
              {status.text}
            </p>
          )}
        </motion.div>
      </div>
    </>
  )
}

const S = {
  overlay:      { position: 'fixed', inset: 0, background: 'var(--overlay)', zIndex: 200 },
  sheetWrapper: { position: 'fixed', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 201, pointerEvents: 'none' },
  sheet:        { width: '100%', maxWidth: 480, background: 'var(--bg-2)', border: '1px solid var(--border-strong)', borderRadius: '24px 24px 0 0', padding: '20px 20px calc(var(--nav-height) + 16px)', pointerEvents: 'auto' },
  header:       { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title:        { fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, color: 'var(--text)' },
  sub:          { fontSize: 13, color: 'var(--text-2)', marginTop: 3 },
  close:        { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', display: 'flex', flexShrink: 0 },
  actions:      { display: 'flex', flexDirection: 'column', gap: 10 },
  row:          { display: 'flex', gap: 10, marginTop: 16 },
  warn:         { fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6 },
  btnPrimary:   { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px', borderRadius: 'var(--r-md)', background: 'var(--accent)', border: 'none', color: 'var(--bg)', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  btnGhost:     { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px', borderRadius: 'var(--r-md)', background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text)', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  btnDanger:    { flex: 1, padding: '14px', borderRadius: 'var(--r-md)', background: 'var(--danger)', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  status:       { fontSize: 13, marginTop: 14, lineHeight: 1.5, fontWeight: 600 },
}
