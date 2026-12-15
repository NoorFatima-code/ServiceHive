import { createContext, Fragment, useContext, useEffect, useState } from 'react'
import { Languages } from 'lucide-react'
import { ur } from './locales/ur'

// Lightweight i18n: English text is the key, Urdu is looked up from locales/ur.js.
// Missing keys fall back to the original English text, so untranslated strings never break the UI.

const STORAGE_KEY = 'servicehive-language'
export const LANGUAGES = { en: { label: 'English', dir: 'ltr' }, ur: { label: 'اردو', dir: 'rtl' } }

const readStored = () => {
  try { return localStorage.getItem(STORAGE_KEY) === 'ur' ? 'ur' : 'en' } catch { return 'en' }
}

let current = readStored()
const lowerUr = new Map(Object.entries(ur).map(([key, value]) => [key.toLowerCase(), value]))

export const getLanguage = () => current
export const isUrdu = () => current === 'ur'
export const locale = () => (current === 'ur' ? 'ur-PK' : 'en-PK')

const interpolate = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (match, name) => (vars[name] ?? match)) : text)

export function t(text, vars) {
  if (typeof text !== 'string' || !text) return text
  if (current !== 'ur') return interpolate(text, vars)
  const trimmed = text.trim()
  const translated = ur[text] ?? ur[trimmed] ?? lowerUr.get(trimmed.toLowerCase()) ?? translateStatus(trimmed) ?? text
  return interpolate(translated, vars)
}

// Status-like API values such as "in_progress" or "pending_approval".
function translateStatus(value) {
  if (!/^[a-z]+(_[a-z]+)+$/.test(value)) return undefined
  return lowerUr.get(value.replace(/_/g, ' '))
}

const applyDocumentLanguage = (lang) => {
  const html = document.documentElement
  html.lang = lang
  html.dir = LANGUAGES[lang].dir
  html.classList.toggle('lang-ur', lang === 'ur')
  document.title = t('Service Hive — Trusted home services')
}

const LanguageContext = createContext({ language: current, setLanguage: () => {} })

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(current)

  useEffect(() => { applyDocumentLanguage(language) }, [language])

  const setLanguage = (next) => {
    if (!LANGUAGES[next] || next === current) return
    current = next
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* storage unavailable */ }
    applyDocumentLanguage(next)
    setLanguageState(next)
  }

  // Keyed fragment re-renders every screen with the new language.
  return <LanguageContext.Provider value={{ language, setLanguage }}>
    <Fragment key={language}>{children}</Fragment>
  </LanguageContext.Provider>
}

export const useLanguage = () => useContext(LanguageContext)

export function LanguageSwitch({ className = '', dark = false }) {
  const { language, setLanguage } = useLanguage()
  const next = language === 'ur' ? 'en' : 'ur'
  return <button
    type="button"
    className={`lang-toggle ${dark ? 'lang-toggle-dark' : ''} ${className}`}
    onClick={() => setLanguage(next)}
    aria-label={language === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
    title={language === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
    lang={next}
  >
    <Languages size={15} />
    <span>{LANGUAGES[next].label}</span>
  </button>
}
