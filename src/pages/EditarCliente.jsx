import { useNavigate, useParams } from 'react-router-dom'
import ClientForm from '../components/ClientForm.jsx'
import { format } from 'date-fns'
import { getClients, updateClient, clientHasHistory } from '../utils/data.js'

export default function EditarCliente() {
  const { id } = useParams()
  const navigate = useNavigate()
  const client = getClients().find(c => c.id === id)

  if (!client) {
    navigate('/clientes')
    return null
  }

  const contractLocked  = clientHasHistory(id)
  const contractWarning = !contractLocked
    && client.service !== 'ocasional'
    && client.startDate
    && client.startDate < format(new Date(), 'yyyy-MM-dd')

  const handleSubmit = (form) => {
    updateClient(id, form)
    navigate('/clientes')
  }

  return (
    <ClientForm
      title="Editar Cliente"
      submitLabel="Salvar alterações"
      initialData={client}
      onSubmit={handleSubmit}
      contractLocked={contractLocked}
      contractWarning={contractWarning}
    />
  )
}
