export const COMPONENT_CATEGORIES = [
  { key: 'actions', label: '基礎互動' },
  { key: 'forms', label: '表單控制' },
  { key: 'containment', label: '視窗容器' },
  { key: 'navigation', label: '導覽' },
  { key: 'feedback', label: '狀態回饋' },
  { key: 'display', label: '資料顯示' },
] as const

export type ComponentCategory = (typeof COMPONENT_CATEGORIES)[number]['key']

export const categoryLabel = (key: ComponentCategory) => COMPONENT_CATEGORIES.find((c) => c.key === key)!.label
