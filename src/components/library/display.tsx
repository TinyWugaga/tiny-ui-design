import { overridesToVars } from '../style'
import { resolveProps, type ComponentDef, type PropDef } from '../types'

export const splitList = (s: unknown) => String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean)

const cardProps = [
  { key: 'title', label: '標題', kind: 'text', default: 'Card title' },
  { key: 'description', label: '內容', kind: 'text', default: 'A short description that explains what this card is about.' },
  { key: 'variant', label: '樣式', kind: 'select', options: ['default', 'outlined', 'elevated', 'window'], default: 'default' },
  { key: 'showControls', label: '視窗控制鈕', kind: 'boolean', default: true },
  { key: 'actions', label: '按鈕（逗號分隔）', kind: 'text', default: '' },
] as const satisfies readonly PropDef[]
export const CardDef: ComponentDef = {
  type: 'Card',
  label: '卡片',
  category: 'containment',
  defaultSize: { width: 320, height: 180 },
  props: cardProps,
  Render({ props, overrides }) {
    const p = resolveProps(cardProps, props)
    const isWindow = p.variant === 'window'
    const actions = splitList(p.actions)
    const title = p.title !== '' && <div className="tui-card__title tui-truncate">{String(p.title)}</div>
    const description = p.description !== '' && <div className="tui-card__description">{String(p.description)}</div>
    const actionRow = actions.length > 0 && (
      <div className="tui-card__actions">
        {actions.map((a, i) => (
          <button key={i} type="button" tabIndex={-1} className={`tui-c tui-surface tui-button tui-button--${i === actions.length - 1 ? 'primary' : 'outline'} tui-button--sm`}>
            <span className="tui-truncate">{a}</span>
          </button>
        ))}
      </div>
    )
    return (
      <div className={`tui-c tui-surface tui-card tui-card--${p.variant}`} style={overridesToVars(overrides)}>
        {isWindow ? (
          <>
            <div className="tui-card__chrome">
              {title}
              {p.showControls === true && (
                <span className="tui-card__controls" aria-hidden="true">
                  <span className="tui-card__control">_</span>
                  <span className="tui-card__control">×</span>
                </span>
              )}
            </div>
            <div className="tui-card__body">
              {description}
              {actionRow}
            </div>
          </>
        ) : (
          <>
            {title}
            {description}
            {actionRow}
          </>
        )}
      </div>
    )
  },
}

const badgeProps = [
  { key: 'text', label: '文字', kind: 'text', default: 'Badge' },
  { key: 'variant', label: '樣式', kind: 'select', options: ['default', 'secondary', 'outline', 'success', 'warning', 'danger'], default: 'default' },
] as const satisfies readonly PropDef[]
export const BadgeDef: ComponentDef = {
  type: 'Badge',
  label: '徽章',
  category: 'display',
  defaultSize: { width: 72, height: 24 },
  props: badgeProps,
  Render({ props, overrides }) {
    const p = resolveProps(badgeProps, props)
    return (
      <span className={`tui-c tui-surface tui-badge tui-badge--${p.variant}`} style={overridesToVars(overrides)}>
        <span className="tui-truncate">{String(p.text)}</span>
      </span>
    )
  },
}

const avatarProps = [
  { key: 'initials', label: '縮寫', kind: 'text', default: 'TW' },
  { key: 'size', label: '尺寸', kind: 'select', options: ['sm', 'md', 'lg'], default: 'md' },
  { key: 'shape', label: '形狀', kind: 'select', options: ['circle', 'rounded'], default: 'circle' },
] as const satisfies readonly PropDef[]
export const AvatarDef: ComponentDef = {
  type: 'Avatar',
  label: '頭像',
  category: 'display',
  defaultSize: { width: 40, height: 40 },
  props: avatarProps,
  Render({ props, overrides }) {
    const p = resolveProps(avatarProps, props)
    return (
      <span className={`tui-c tui-surface tui-avatar tui-avatar--${p.size} tui-avatar--${p.shape}`} style={overridesToVars(overrides)}>
        <span className="tui-truncate">{String(p.initials).slice(0, 3)}</span>
      </span>
    )
  },
}

const tabsProps = [
  { key: 'items', label: '分頁（逗號分隔）', kind: 'text', default: 'Overview, Activity, Settings' },
  { key: 'activeIndex', label: '目前分頁', kind: 'number', default: 0, min: 0 },
  { key: 'variant', label: '樣式', kind: 'select', options: ['underline', 'pills'], default: 'underline' },
] as const satisfies readonly PropDef[]
export const TabsDef: ComponentDef = {
  type: 'Tabs',
  label: '分頁',
  category: 'navigation',
  defaultSize: { width: 320, height: 40 },
  props: tabsProps,
  Render({ props, overrides }) {
    const p = resolveProps(tabsProps, props)
    const items = String(p.items).split(',').map((s) => s.trim()).filter(Boolean)
    return (
      <div className={`tui-c tui-surface tui-tabs tui-tabs--${p.variant}`} style={overridesToVars(overrides)}>
        {items.map((item, i) => (
          <span key={i} className="tui-tabs__tab" data-active={String(i === Number(p.activeIndex))}>
            <span className="tui-truncate">{item}</span>
          </span>
        ))}
      </div>
    )
  },
}

const alertProps = [
  { key: 'title', label: '標題', kind: 'text', default: 'Heads up' },
  { key: 'description', label: '內容', kind: 'text', default: 'You can change these settings at any time.' },
  { key: 'variant', label: '樣式', kind: 'select', options: ['info', 'success', 'warning', 'danger'], default: 'info' },
] as const satisfies readonly PropDef[]
export const AlertDef: ComponentDef = {
  type: 'Alert',
  label: '提示訊息',
  category: 'feedback',
  defaultSize: { width: 360, height: 80 },
  props: alertProps,
  Render({ props, overrides }) {
    const p = resolveProps(alertProps, props)
    return (
      <div className={`tui-c tui-surface tui-alert tui-alert--${p.variant}`} role="note" style={overridesToVars(overrides)}>
        {p.title !== '' && <div className="tui-alert__title tui-truncate">{String(p.title)}</div>}
        {p.description !== '' && <div className="tui-alert__description">{String(p.description)}</div>}
      </div>
    )
  },
}

const progressProps = [
  { key: 'label', label: '標籤', kind: 'text', default: 'Progress' },
  { key: 'value', label: '進度（0–100）', kind: 'number', default: 60, min: 0, max: 100 },
  { key: 'showValue', label: '顯示百分比', kind: 'boolean', default: true },
  { key: 'variant', label: '樣式', kind: 'select', options: ['default', 'success', 'warning', 'danger'], default: 'default' },
] as const satisfies readonly PropDef[]
export const ProgressDef: ComponentDef = {
  type: 'Progress',
  label: '進度條',
  category: 'feedback',
  defaultSize: { width: 240, height: 40 },
  props: progressProps,
  Render({ props, overrides }) {
    const p = resolveProps(progressProps, props)
    const raw = Number(p.value)
    const value = Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : 0
    const pct = `${Math.round(value)}%`
    return (
      <div className={`tui-c tui-surface tui-progress tui-progress--${p.variant}`} style={overridesToVars(overrides)}>
        {p.label !== '' && (
          <div className="tui-progress__header">
            <span className="tui-progress__label tui-truncate">{String(p.label)}</span>
            {p.showValue === true && <span className="tui-progress__value">{pct}</span>}
          </div>
        )}
        <div className="tui-progress__track">
          <div className="tui-progress__fill" style={{ width: `${value}%` }} />
        </div>
      </div>
    )
  },
}

const navbarProps = [
  { key: 'brand', label: '品牌', kind: 'text', default: 'Brand' },
  { key: 'links', label: '連結（逗號分隔）', kind: 'text', default: 'Home, Work, About, Contact' },
  { key: 'activeIndex', label: '目前頁面', kind: 'number', default: 0, min: 0 },
  { key: 'cta', label: '行動按鈕（空白不顯示）', kind: 'text', default: 'Get started' },
  { key: 'variant', label: '樣式', kind: 'select', options: ['default', 'filled'], default: 'default' },
] as const satisfies readonly PropDef[]
export const NavbarDef: ComponentDef = {
  type: 'Navbar',
  label: '導覽列',
  category: 'navigation',
  defaultSize: { width: 640, height: 56 },
  props: navbarProps,
  Render({ props, overrides }) {
    const p = resolveProps(navbarProps, props)
    const links = splitList(p.links)
    const cta = String(p.cta).trim()
    return (
      <nav className={`tui-c tui-surface tui-navbar tui-navbar--${p.variant}`} style={overridesToVars(overrides)}>
        {p.brand !== '' && <span className="tui-navbar__brand tui-truncate">{String(p.brand)}</span>}
        <div className="tui-navbar__links">
          {links.map((link, i) => (
            <a key={i} className="tui-navbar__link" aria-current={i === Number(p.activeIndex) ? 'page' : undefined}>
              {link}
            </a>
          ))}
        </div>
        {cta !== '' && (
          <button type="button" tabIndex={-1} className={`tui-c tui-surface tui-button tui-button--${p.variant === 'filled' ? 'secondary' : 'primary'} tui-button--sm`}>
            <span className="tui-truncate">{cta}</span>
          </button>
        )}
      </nav>
    )
  },
}

const textProps = [
  { key: 'text', label: '文字', kind: 'text', default: 'Text' },
  { key: 'variant', label: '層級', kind: 'select', options: ['h1', 'h2', 'h3', 'body', 'small', 'label'], default: 'body' },
  { key: 'tone', label: '色調', kind: 'select', options: ['default', 'muted', 'primary'], default: 'default' },
  { key: 'align', label: '對齊', kind: 'select', options: ['left', 'center', 'right'], default: 'left' },
] as const satisfies readonly PropDef[]
const TEXT_TAGS: Record<string, 'h1' | 'h2' | 'h3'> = { h1: 'h1', h2: 'h2', h3: 'h3' }
export const TextDef: ComponentDef = {
  type: 'Text',
  label: '文字',
  category: 'display',
  defaultSize: { width: 240, height: 24 },
  props: textProps,
  Render({ props, overrides }) {
    const p = resolveProps(textProps, props)
    const Tag = TEXT_TAGS[String(p.variant)] ?? 'p'
    return (
      <Tag className={`tui-c tui-surface tui-text tui-text--${p.variant}`} data-tone={p.tone} data-align={p.align} style={overridesToVars(overrides)}>
        {String(p.text)}
      </Tag>
    )
  },
}
