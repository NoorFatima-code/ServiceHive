import { CheckCircle2 } from 'lucide-react'

export function Toast({ message, onClose }) {
  if (!message) return null
  return <div className="toast"><CheckCircle2 size={18} /><span>{message}</span><button onClick={onClose}>×</button></div>
}
