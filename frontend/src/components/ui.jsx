import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, CircleAlert, MapPin, Star } from 'lucide-react'
import * as Icons from 'lucide-react'
import { t } from '../i18n'

export function Icon({ name, size = 20, strokeWidth = 1.8, ...props }) {
  const IconComponent = Icons[name] || Icons.Circle
  return <IconComponent size={size} strokeWidth={strokeWidth} {...props} />
}

export function Logo({ dark = false, compact = false }) {
  return (
    <Link to="/marketplace" className={`brand-logo ${dark ? 'brand-logo-dark' : ''}`} aria-label={t("Service Hive home")}>
      <span className="brand-mark">SH</span>
      {!compact && <span className="brand-wordmark">{t('Service')} <b>{t('Hive')}</b></span>}
    </Link>
  )
}

export function Button({ children, to, variant = 'primary', size = 'md', className = '', onClick, type = 'button', disabled = false, ...props }) {
  const classes = `btn btn-${variant} btn-${size} ${className}`
  if (to) return <Link to={to} className={classes} {...props}>{children}</Link>
  return <button type={type} className={classes} onClick={onClick} disabled={disabled} {...props}>{children}</button>
}

export function Badge({ children, tone = 'default', dot = false }) {
  return <span className={`status-badge status-${tone}`}>{dot && <span className="status-dot" />}{t(children)}</span>
}

export function Avatar({ name = 'Service Hive', image, size = 'md', tone = 'navy' }) {
  const initials = name.split(' ').map((word) => word[0]).slice(0, 2).join('').toUpperCase()
  return image ? <img className={`avatar avatar-${size}`} src={image} alt={name} /> : <span className={`avatar avatar-${size} avatar-${tone}`}>{initials}</span>
}

export function Rating({ value, reviews, compact = false }) {
  return <span className={`rating ${compact ? 'rating-compact' : ''}`}><Star size={compact ? 14 : 15} fill="currentColor" /><b>{value}</b>{reviews !== undefined && <small>({reviews})</small>}</span>
}

export function Eyebrow({ children, light = false }) {
  return <p className={`eyebrow ${light ? 'eyebrow-light' : ''}`}>{t(children)}</p>
}

export function SectionHeading({ eyebrow, title, copy, action, light = false, align = 'left' }) {
  return <div className={`section-heading ${align === 'center' ? 'section-heading-center' : ''} ${light ? 'section-heading-light' : ''}`}>
    <div>
      {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
      <h2>{t(title)}</h2>
      {copy && <p>{t(copy)}</p>}
    </div>
    {action && <Link className="text-link" to={action.to}>{t(action.label)} <ArrowUpRight size={16} /></Link>}
  </div>
}

export function Field({ label, hint, error, ...props }) {
  return <label className="field">
    <span>{t(label)}</span>
    <input {...props} placeholder={t(props.placeholder)} />
    {hint && !error && <small>{t(hint)}</small>}
    {error && <small className="field-error"><CircleAlert size={13} /> {t(error)}</small>}
  </label>
}

export function SelectField({ label, options, ...props }) {
  return <label className="field"><span>{t(label)}</span><select {...props}>{options.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}</select></label>
}

export function EmptyState({ icon = 'Inbox', title, copy, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={24} /></span><h3>{t(title)}</h3><p>{t(copy)}</p>{action && <Button to={action.to} variant="secondary" size="sm">{t(action.label)}</Button>}</div>
}

export function Modal({ open, title, eyebrow, onClose, children, wide = false }) {
  if (!open) return null
  return <div className="modal-backdrop" role="dialog" aria-modal="true" onMouseDown={onClose}>
    <div className={`modal-card ${wide ? 'modal-wide' : ''}`} onMouseDown={(event) => event.stopPropagation()}>
      <button className="modal-close" onClick={onClose} aria-label={t("Close dialog")}>×</button>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2>{t(title)}</h2>
      {children}
    </div>
  </div>
}

export function Table({ headers, rows, empty }) {
  if (!rows.length) return <EmptyState icon="Rows3" title="Nothing here yet" copy={empty || 'There are no records to display.'} />
  return <div className="table-wrap"><table><thead><tr>{headers.map((header) => <th key={header}>{t(header)}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.id || index}>{row.cells.map((cell, cellIndex) => <td key={cellIndex}>{t(cell)}</td>)}</tr>)}</tbody></table></div>
}

export function StatCard({ label, value, change, icon, tone = 'navy' }) {
  return <div className="stat-card"><div className={`stat-icon stat-icon-${tone}`}><Icon name={icon} size={19} /></div><div><p>{t(label)}</p><strong>{value}</strong><small className={change?.startsWith('+') ? 'positive' : ''}>{t(change)}</small></div></div>
}

export function ProgressBar({ label, value, amount, tone = 'orange' }) {
  return <div className="progress-row"><div><span>{t(label)}</span><b>{amount}</b></div><div className="progress-track"><span className={`progress-fill progress-${tone}`} style={{ width: `${value}%` }} /></div></div>
}

export function CheckLine({ children }) {
  return <li><span className="check-line"><Check size={13} /></span>{t(children)}</li>
}

export function LocationLine({ children }) {
  return <span className="location-line"><MapPin size={14} />{t(children)}</span>
}
