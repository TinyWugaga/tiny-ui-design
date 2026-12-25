import { z } from 'zod'
import { IdSchema, ThemeSchema, TokenPathSchema } from './theme'

export const COMPONENT_TYPES = [
  'Button', 'Input', 'Textarea', 'Select', 'Checkbox', 'Radio',
  'Switch', 'Card', 'Badge', 'Avatar', 'Tabs', 'Alert',
  'Progress', 'Navbar', 'Text',
] as const
export const ComponentTypeSchema = z.enum(COMPONENT_TYPES)
export type ComponentType = z.infer<typeof ComponentTypeSchema>

export const StyleValueSchema = z.union([
  z.strictObject({ token: TokenPathSchema }),
  z.strictObject({ raw: z.string() }),
])
export type StyleValue = z.infer<typeof StyleValueSchema>

export const StyleOverridesSchema = z.object({
  background: StyleValueSchema.optional(),
  textColor: StyleValueSchema.optional(),
  borderColor: StyleValueSchema.optional(),
  borderWidth: z.number().min(0).optional(),
  borderStyle: z.enum(['solid', 'dashed', 'none']).optional(),
  radius: StyleValueSchema.optional(),
  shadow: StyleValueSchema.optional(),
  paddingX: z.number().min(0).optional(),
  paddingY: z.number().min(0).optional(),
  fontSize: z.number().positive().optional(),
})
export type StyleOverrides = z.infer<typeof StyleOverridesSchema>

export const LayoutHintSchema = z.object({
  direction: z.enum(['row', 'column', 'free']),
  gap: z.number().min(0).optional(),
  align: z.enum(['start', 'center', 'end', 'stretch']).optional(),
  narrow: z.enum(['stack', 'wrap', 'hide', 'same']).optional(),
  note: z.string().optional(),
})
export type LayoutHint = z.infer<typeof LayoutHintSchema>

const BaseNodeSchema = z.object({
  id: IdSchema,
  name: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().min(0),
  height: z.number().min(0),
  hidden: z.boolean().optional(),
})

export const ComponentNodeSchema = BaseNodeSchema.extend({
  kind: z.literal('component'),
  component: ComponentTypeSchema,
  props: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  overrides: StyleOverridesSchema,
})
export type ComponentNode = z.infer<typeof ComponentNodeSchema>

export interface GroupNode extends z.infer<typeof BaseNodeSchema> {
  kind: 'group'
  children: Node[]
  layout: LayoutHint
}
export type Node = ComponentNode | GroupNode

export const GroupNodeSchema: z.ZodType<GroupNode> = BaseNodeSchema.extend({
  kind: z.literal('group'),
  get children() {
    return z.array(NodeSchema)
  },
  layout: LayoutHintSchema,
})

export const NodeSchema: z.ZodType<Node> = z.union([ComponentNodeSchema, GroupNodeSchema])

export const ArtboardSchema = z.object({
  id: IdSchema,
  name: z.string(),
  breakpoint: z.enum(['desktop', 'tablet', 'mobile', 'custom']),
  width: z.number().positive(),
  height: z.number().positive(),
  canvasX: z.number(),
  canvasY: z.number(),
  background: StyleValueSchema.optional(),
  nodes: z.array(NodeSchema),
})
export type Artboard = z.infer<typeof ArtboardSchema>

export const PageSchema = z.object({
  id: IdSchema,
  name: z.string(),
  artboards: z.array(ArtboardSchema),
})
export type Page = z.infer<typeof PageSchema>

export const CURRENT_SCHEMA_VERSION = 1

export const ProjectSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    id: IdSchema,
    name: z.string().min(1),
    themes: z.array(ThemeSchema).min(1),
    activeThemeId: IdSchema,
    pages: z.array(PageSchema),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine((p) => p.themes.some((t) => t.id === p.activeThemeId), {
    message: 'activeThemeId must reference an existing theme',
    path: ['activeThemeId'],
  })
export type Project = z.infer<typeof ProjectSchema>
export type ProjectMeta = Pick<Project, 'id' | 'name' | 'updatedAt'>
