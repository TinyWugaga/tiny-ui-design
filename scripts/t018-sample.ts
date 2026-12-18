import { groupSiblings, type ComponentNode, type Node, type Project } from '../src/model'
import { createArtboard, createProject } from '../src/store/factory'

let seq = 0
const c = (component: ComponentNode['component'], name: string, x: number, y: number, width: number, height: number, props: ComponentNode['props'] = {}): ComponentNode => ({
  id: `n${++seq}`, name, kind: 'component', component, x, y, width, height, props, overrides: {},
})

const features = [
  ['每月新豆', '每月寄送兩款當季單品豆，附風味卡。'],
  ['彈性暫停', '出國或喝不完時，隨時暫停下個月的配送。'],
  ['免運到府', '台灣本島免運，週三烘焙、週四出貨。'],
] as const

/** T-018 sample: a landing page drawn as a 1440 desktop and a 390 mobile artboard with matching element names. */
export function t018Project(): Project {
  const p = createProject('Bean Club')
  const page = p.pages[0]!
  page.name = 'Landing'
  const d = page.artboards[0]!
  d.name = 'Desktop'
  d.nodes.push(
    c('Avatar', 'Logo', 24, 20, 40, 40, { initials: 'BC' }),
    c('Tabs', 'Nav', 480, 20, 480, 40, { items: '方案, 產地, 常見問題' }),
    c('Button', 'CTA', 1296, 20, 120, 40, { text: '立即訂閱' }),
    c('Card', 'Hero', 24, 100, 1392, 280, { title: '手沖咖啡訂閱', description: '精品咖啡豆每月寄到家，從產地到杯子不超過 14 天。' }),
    ...features.map(([title, description], i) => c('Card', `Feature ${i + 1}`, 24 + i * 472, 412, 448, 200, { title, description, variant: 'outlined' })),
    c('Input', 'Email', 24, 644, 400, 64, { label: 'Email', placeholder: 'you@example.com' }),
    c('Button', 'Subscribe', 440, 668, 160, 40, { text: '訂閱電子報' }),
    c('Alert', 'Notice', 24, 740, 1392, 80, { title: '假期公告', description: '1/27～2/2 暫停出貨，2/3 起依序寄出。', variant: 'warning' }),
  )
  groupSiblings(d.nodes, [0, 1, 2], 'Header').layout = { direction: 'row', gap: 24, align: 'center', narrow: 'same', note: 'Logo 靠左、CTA 靠右；窄螢幕隱藏 Nav' }
  groupSiblings(d.nodes, [2, 3, 4], 'Features').layout = { direction: 'row', gap: 24, align: 'stretch', narrow: 'stack' }
  groupSiblings(d.nodes, [3, 4], 'Signup').layout = { direction: 'row', gap: 16, align: 'end', narrow: 'stack' }

  const m = createArtboard('mobile', 1600, 0)
  m.name = 'Mobile'
  m.height = 1260
  m.nodes.push(
    c('Avatar', 'Logo', 16, 16, 40, 40, { initials: 'BC' }),
    c('Button', 'CTA', 254, 16, 120, 40, { text: '立即訂閱' }),
    c('Card', 'Hero', 16, 80, 358, 240, { title: '手沖咖啡訂閱', description: '精品咖啡豆每月寄到家，從產地到杯子不超過 14 天。' }),
    ...features.map(([title, description], i) => c('Card', `Feature ${i + 1}`, 16, 344 + i * 196, 358, 172, { title, description, variant: 'outlined' })),
    c('Input', 'Email', 16, 932, 358, 64, { label: 'Email', placeholder: 'you@example.com' }),
    c('Button', 'Subscribe', 16, 1008, 358, 44, { text: '訂閱電子報' }),
    c('Alert', 'Notice', 16, 1076, 358, 112, { title: '假期公告', description: '1/27～2/2 暫停出貨，2/3 起依序寄出。', variant: 'warning' }),
  )
  groupSiblings(m.nodes, [0, 1], 'Header').layout = { direction: 'row', gap: 16, align: 'center' }
  groupSiblings(m.nodes, [2, 3, 4], 'Features').layout = { direction: 'column', gap: 24 }
  groupSiblings(m.nodes, [3, 4], 'Signup').layout = { direction: 'column', gap: 12 }
  page.artboards.push(m)
  return p
}

export const flatten = (nodes: readonly Node[]): Node[] => nodes.flatMap((n) => (n.kind === 'group' ? [n, ...flatten(n.children)] : [n]))
