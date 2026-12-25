import type { ComponentType } from '../model'

type IconProps = { size?: number | string; className?: string; title?: string }

function svg(paths: React.ReactNode) {
  return function Icon({ size = '1em', className, title }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="square"
        strokeLinejoin="miter"
        className={className}
        aria-hidden={title ? undefined : true}
        role={title ? 'img' : undefined}
      >
        {title && <title>{title}</title>}
        {paths}
      </svg>
    )
  }
}

export const LogoIcon = svg(<><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" /><path d="M4 7.5 12 12l8-4.5M12 12v9" /></>)
export const WidgetsIcon = svg(<><rect x="4" y="4" width="7" height="7" /><rect x="13" y="13" width="7" height="7" /><rect x="4" y="13" width="7" height="7" /><path d="m16.5 3.5 4 4-4 4-4-4 4-4Z" /></>)
export const CanvasIcon = svg(<><rect x="3" y="4" width="18" height="16" /><path d="M3 9h18M8 9v11" /></>)
export const DescriptionIcon = svg(<><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>)
export const CodeIcon = svg(<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />)
export const SearchIcon = svg(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>)
export const AddIcon = svg(<path d="M12 5v14M5 12h14" />)
export const DeleteIcon = svg(<><path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></>)
export const UploadIcon = svg(<path d="M12 16V4m0 0-5 5m5-5 5 5M4 15v5h16v-5" />)
export const DownloadIcon = svg(<path d="M12 4v12m0 0-5-5m5 5 5-5M4 15v5h16v-5" />)
export const CopyIcon = svg(<><rect x="8" y="8" width="12" height="12" /><path d="M16 8V4H4v12h4" /></>)
export const ArrowBackIcon = svg(<path d="M20 12H5m0 0 6-6m-6 6 6 6" />)
export const CloseIcon = svg(<path d="m6 6 12 12M18 6 6 18" />)
export const UndoIcon = svg(<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />)
export const RedoIcon = svg(<path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />)
export const MoreIcon = svg(<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>)
export const InfoIcon = svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7v.5" /></>)
export const ImageIcon = svg(<><rect x="3" y="5" width="18" height="14" /><circle cx="8.5" cy="10" r="1.5" /><path d="m4 18 6-5 3 2.5 3-3 5 5" /></>)
export const FolderIcon = svg(<path d="M3 5h6l2 2h10v12H3V5Z" />)

const ButtonIcon = svg(<><rect x="3" y="7" width="18" height="10" /><path d="M8 12h8" /></>)
const InputIcon = svg(<><rect x="3" y="7" width="18" height="10" /><path d="M7 10v4" /></>)
const TextareaIcon = svg(<><rect x="3" y="4" width="18" height="16" /><path d="M7 9h10M7 13h10M7 17h5" /></>)
const SelectIcon = svg(<><rect x="3" y="7" width="18" height="10" /><path d="m14 11 2 2 2-2" /></>)
const CheckboxIcon = svg(<><rect x="4" y="4" width="16" height="16" /><path d="m8 12 3 3 5-6" /></>)
const RadioIcon = svg(<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" fill="currentColor" /></>)
const SwitchIcon = svg(<><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="16" cy="12" r="3" /></>)
const CardIcon = svg(<><rect x="3" y="4" width="18" height="16" /><path d="M3 8h18M17 6h.5M19 6h.5" /></>)
const BadgeIcon = svg(<><rect x="3" y="8" width="18" height="8" rx="4" /><path d="M8 12h8" /></>)
const AvatarIcon = svg(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5a6 6 0 0 1 11 0" /></>)
const TabsIcon = svg(<><path d="M3 20V8h6V4h6v4h6v12H3Z" /><path d="M9 8h6" /></>)
const AlertIcon = svg(<><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v5M12 17.5v.5" /></>)
const NavbarIcon = svg(<><rect x="3" y="6" width="18" height="12" /><path d="M6 12h3M12 12h2M16 12h2" /></>)
const ProgressIcon = svg(<><rect x="3" y="9" width="18" height="6" /><path d="M5 12h8" /></>)
const TextIcon = svg(<path d="M5 8V5h14v3M12 5v14M9 19h6" />)

export const COMPONENT_ICONS: Record<ComponentType, (p: IconProps) => React.ReactElement> = {
  Button: ButtonIcon,
  Input: InputIcon,
  Textarea: TextareaIcon,
  Select: SelectIcon,
  Checkbox: CheckboxIcon,
  Radio: RadioIcon,
  Switch: SwitchIcon,
  Card: CardIcon,
  Badge: BadgeIcon,
  Avatar: AvatarIcon,
  Tabs: TabsIcon,
  Alert: AlertIcon,
  Progress: ProgressIcon,
  Navbar: NavbarIcon,
  Text: TextIcon,
}
