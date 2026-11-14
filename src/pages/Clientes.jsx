import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, ChevronRight, Trash2, Phone, AlertCircle, PauseCircle, DatabaseBackup } from 'lucide-react'
import {
  getClients, deleteClient, SERVICE_TYPES,
  getNextVisit, formatShortDate, getClientBalance,
  getCurrentCycleInfo, formatCurrency, isClientPaused,
  getOccasionsForClient,
} from '../utils/data.js'
import { SkeletonCard } from '../components/Skeleton.jsx'
import BackupSheet from '../components/BackupSheet.jsx'

export default function Clientes() {
  const navigate = useNavigate()
  const [clients, setClients] = useState(getClients)
  const [confirmDel, setConfirmDel] = useState(null)
  const [showBackup, setShowBackup] = useState(false)

  const handleDelete = (id) => {
    deleteClient(id)
    setClients(getClients())
    setConfirmDel(null)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Clientes</h1>
          <p style={S.subtitle}>{clients.length} cadastrado{clients.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <motion.button style={S.backupBtn} onClick={() => setShowBackup(true)} whileTap={{ scale: 0.9 }} title="Backup dos dados">
            <DatabaseBackup size={18} />
          </motion.button>
          <motion.button style={S.addBtn} onClick={() => navigate('/clientes/novo')} whileTap={{ scale: 0.9 }}>
            <Plus size={20} strokeWidth={2.5} />
          </motion.button>
        </div>
      </div>

      <div style={S.content}>
        {clients.length === 0 ? (
          <EmptyClientes onAdd={() => navigate('/clientes/novo')} />
        ) : (
          <motion.div
            initial="hidden" animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {clients.map(client => (
              <motion.div
                key={client.id}
                variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: 0.26 } } }}
              >
                <ClientCard
                  client={client}
                  onEdit={() => navigate(`/clientes/${client.id}/editar`)}
                  onFinance={() => navigate(`/clientes/${client.id}/financeiro`)}
                  onDelete={() => setConfirmDel(client.id)}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {showBackup && (
          <BackupSheet
            key="backup"
            onClose={() => setShowBackup(false)}
            onRestored={() => setClients(getClients())}
          />
        )}
        {confirmDel && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={S.overlay} onClick={() => setConfirmDel(null)} />
            <div style={S.sheetWrapper}>
              <motion.div
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                style={S.sheet}
              >
                <p style={S.modalTitle}>Remover cliente?</p>
                <p style={S.modalText}>Pagamentos e visitas vinculados também serão apagados.</p>
                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button style={S.cancelBtn} onClick={() => setConfirmDel(null)}>Cancelar</button>
                  <button style={S.confirmBtn} onClick={() => handleDelete(confirmDel)}>Remover</button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function CycleChip({ client, color }) {
  const info = getCurrentCycleInfo(client)
  if (!info) return null

  if (client.service === 'ocasional') {
    const occasions = getOccasionsForClient(client.id)
    if (occasions.length === 0) return null
    const done = occasions.filter(o => o.done).length
    return (
      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color, padding: '2px 7px', background: `${color}18`, borderRadius: 4, border: `1px solid ${color}30` }}>
        {done}/{occasions.length} visitas
      </span>
    )
  }

  if (info.total === 0) return null
  return (
    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color, padding: '2px 7px', background: `${color}18`, borderRadius: 4, border: `1px solid ${color}30` }}>
      {info.done}/{info.total}
    </span>
  )
}

function ClientCard({ client, onEdit, onFinance, onDelete }) {
  const def    = SERVICE_TYPES[client.service]
  const next   = getNextVisit(client.id)
  const paused = isClientPaused(client)
  const { balance, overdue, totalCycles } = getClientBalance(client)

  const isOcasional = client.service === 'ocasional'
  const occasions   = isOcasional ? getOccasionsForClient(client.id) : []

  return (
    <div style={{
      ...S.card,
      borderColor: paused ? 'rgba(167,139,250,0.22)' : overdue ? 'rgba(255,107,107,0.22)' : 'var(--border)',
      opacity: paused ? 0.75 : 1,
    }}>
      <div style={S.cardLeft} onClick={onEdit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: def.color, flexShrink: 0, display: 'inline-block' }} />
          <span style={{ ...S.serviceLabel, color: def.color }}>{def.label}</span>
          {paused && (
            <span style={S.pausedBadge}>
              <PauseCircle size={10} />pausado
            </span>
          )}
          {!paused && overdue && (
            <span style={S.overdueBadge}>
              <AlertCircle size={10} />deve {formatCurrency(balance)}
            </span>
          )}
          {!paused && !overdue && totalCycles === 0 && !isOcasional && (
            <span style={S.pendingBadge}>aguardando</span>
          )}
        </div>
        <p style={S.clientName}>{client.name}</p>
        {client.phone && (
          <a href={`tel:${client.phone}`} style={S.phone} onClick={e => e.stopPropagation()}>
            <Phone size={11} />{client.phone}
          </a>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
          {!isOcasional && client.monthlyFee > 0 && (
            <span style={S.metaTag}>{formatCurrency(client.monthlyFee)}/mês</span>
          )}
          {isOcasional && occasions.length > 0 && (
            <span style={S.metaTag}>{occasions.length} visita{occasions.length !== 1 ? 's' : ''}</span>
          )}
          {next && <span style={S.metaTag}>Próx: {formatShortDate(next.date)}</span>}
          <CycleChip client={client} color={def.color} />
        </div>
      </div>
      <div style={S.cardActions}>
        <button style={S.actionBtn} onClick={onDelete}><Trash2 size={14} color="var(--danger)" /></button>
        <button style={{ ...S.actionBtn, borderTop: '1px solid var(--border)' }} onClick={onFinance}>
          <span style={{ fontSize: 12, fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>R$</span>
        </button>
        <button style={{ ...S.actionBtn, borderTop: '1px solid var(--border)' }} onClick={onEdit}>
          <ChevronRight size={16} color="var(--text-2)" />
        </button>
      </div>
    </div>
  )
}

function EmptyClientes({ onAdd }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} style={S.empty}>
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none" style={{ marginBottom: 8 }}>
        <circle cx="22" cy="18" r="9" stroke="var(--text-3)" strokeWidth="2" strokeDasharray="4 2.5"/>
        <path d="M6 48c0-8.8 7.2-16 16-16s16 7.2 16 16" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 2.5"/>
        <line x1="42" y1="32" x2="42" y2="42" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="37" y1="37" x2="47" y2="37" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
      <p style={S.emptyTitle}>Nenhum cliente ainda</p>
      <p style={S.emptyText}>Adicione seu primeiro cliente para começar a organizar a agenda.</p>
      <motion.button style={S.emptyBtn} onClick={onAdd} whileTap={{ scale: 0.95 }}>
        <Plus size={16} strokeWidth={2.5} />Adicionar cliente
      </motion.button>
    </motion.div>
  )
}

const S = {
  header:       { padding: '16px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title:        { fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1, color: 'var(--text)' },
  subtitle:     { fontSize: 13, color: 'var(--text-2)', marginTop: 4, fontWeight: 300 },
  addBtn:       { width: 44, height: 44, borderRadius: 'var(--r-md)', background: 'var(--accent)', color: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none', flexShrink: 0 },
  backupBtn:    { width: 44, height: 44, borderRadius: 'var(--r-md)', background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 },
  content:      { padding: '20px' },
  card:         { background: 'var(--bg-2)', border: '1px solid', borderRadius: 'var(--r-md)', display: 'flex', overflow: 'hidden', transition: 'border-color 200ms, opacity 200ms' },
  cardLeft:     { flex: 1, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 5, cursor: 'pointer' },
  serviceLabel: { fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  overdueBadge: { display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--danger)', background: 'var(--danger-dim)', border: '1px solid var(--danger-border)', borderRadius: 4, padding: '1px 6px' },
  pausedBadge:  { display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-display)', color: '#A78BFA', background: 'rgba(167,139,250,0.10)', border: '1px solid rgba(167,139,250,0.25)', borderRadius: 4, padding: '1px 6px' },
  pendingBadge: { display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-3)', background: 'var(--bg-4)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 6px' },
  clientName:   { fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text)' },
  phone:        { fontSize: 12, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 5 },
  metaTag:      { fontSize: 11, color: 'var(--text-3)', background: 'var(--bg-4)', borderRadius: 4, padding: '2px 7px' },
  cardActions:  { display: 'flex', flexDirection: 'column', borderLeft: '1px solid var(--border)' },
  actionBtn:    { flex: 1, minWidth: 44, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'none', border: 'none' },
  overlay:      { position: 'fixed', inset: 0, background: 'var(--overlay)', zIndex: 200 },
  sheetWrapper: { position: 'fixed', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 201, pointerEvents: 'none' },
  sheet:        { width: '100%', maxWidth: 480, background: 'var(--bg-2)', border: '1px solid var(--border-strong)', borderRadius: '24px 24px 0 0', padding: '24px 20px calc(var(--nav-height) + 16px)', pointerEvents: 'auto' },
  modalTitle:   { fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text)' },
  modalText:    { fontSize: 14, color: 'var(--text-2)', marginTop: 8 },
  cancelBtn:    { flex: 1, padding: '13px', borderRadius: 'var(--r-md)', background: 'var(--bg-4)', border: '1px solid var(--border)', color: 'var(--text-2)', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  confirmBtn:   { flex: 1, padding: '13px', borderRadius: 'var(--r-md)', background: 'var(--danger)', border: 'none', color: '#fff', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  empty:        { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 32px', gap: 12, textAlign: 'center' },
  emptyTitle:   { fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text)' },
  emptyText:    { fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6, fontWeight: 300 },
  emptyBtn:     { marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, padding: '12px 20px', background: 'var(--accent)', color: 'var(--bg)', borderRadius: 'var(--r-md)', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none' },
}
