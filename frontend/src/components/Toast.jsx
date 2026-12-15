import { CheckCircle2 } from 'lucide-react'
import { t } from '../i18n'

export function Toast({ message, onClose }) {
  if (!message) return null
  return <div className="toast"><CheckCircle2 size={18} /><span>{t(message)}</span><button onClick={onClose}>×</button></div>
}
