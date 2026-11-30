# Shared venue-admin components

Reuse these. Do not re-create their markup in a page. Import from
`@/components/venue-admin/ui` (barrel) unless noted. All are token-based and work in light and dark.

The shell (`components/venue-admin/shell/`) already renders the sidebar, top bar, and the page container
(`max-w-[1400px]`, 28px padding, 20px gap). **Pages must not add their own outer padding or `p-4 md:p-8`
wrapper**; render a fragment or a `flex flex-col gap-5` and start with `<PageHeader>`.

## Tokens (Tailwind classes, from `packages/ui/src/styles/globals.css`)

| Design var | Class | Notes |
| --- | --- | --- |
| `--bg` | `bg-muted` / `bg-surface-soft` | page + tray background |
| `--surface` | `bg-card` | |
| `--surface-2` | `bg-surface-2` | table header, card footer |
| `--fg` / `--fg-2` / `--fg-3` | `text-foreground` / `text-muted-foreground` / `text-subtle` | |
| `--line` | `border-border` | |
| `--primary`, `--primary-soft`, `--primary-soft-fg` | `bg-primary`, `bg-primary-soft`, `text-primary-soft-foreground` | |
| `--ok/-soft`, `--warn/-soft`, `--bad/-soft`, `--info/-soft` | `text-ok bg-ok-soft` etc. | status colours |
| `--ball` | `bg-ball` | |

Headings use `font-heading` (Poppins); everything else is Inter (the shell sets `font-workspace`).

## Components

| Component | File | Props / usage |
| --- | --- | --- |
| `PageHeader` | `page-header.tsx` | `eyebrow?`, `title`, `description?`, `actions?`. The only place an `<h1>` is rendered. |
| `SectionCard` | `section-card.tsx` | Bordered 12px surface (`<section>`). Pass `aria-labelledby`. |
| `SectionHeader` | same | `title`, `description?`, `actions?`, `titleAddon?` (e.g. `ComingSoonBadge`), `id?` (for `aria-labelledby`). |
| `SectionBody` / `SectionFooter` | same | 20px padded body; footer is `bg-surface-2` with a top border. |
| `StatGrid` + `StatCard` | `stat-card.tsx` | `StatGrid label` wraps auto-fit columns (min 220px). `StatCard label value icon tone? trailing? footnote? badge? children?`. `icon` is a `lucide-react` element (15px sized by the tile). |
| `IconTile` | `icon-tile.tsx` | 32px tile; `tone`: `primary ok warn info bad surface`. |
| `StatusChip` | `status-chip.tsx` | `tone`: `neutral ok warn bad info primary`; `noDot?`. |
| `SegmentedControl` | `segmented-control.tsx` | Generic: `label options[{value,label}] value onChange disabled?`. |
| `UnderlineTabs` | `underline-tabs.tsx` | Generic: `label tabs[{value,label,count?}] value onChange`. |
| `TableCard` | `table-card.tsx` | `label header? footer?`; scrolls the table horizontally. Use `TH_CLASS` / `TD_CLASS` for cells and `TR_CLASS` on body rows (hover, no border on last row). Table needs `className="w-full min-w-[780px]"`. |
| `PaginationBar` | same | `summary`, children = pager buttons. |
| `Banner` | `banner.tsx` | `icon title description? actions?` (soft primary strip, `role="status"`). |
| `ListRow` | `list-row.tsx` | `leading? title subtitle? trailing?` for rows inside a `SectionCard`. |
| `ProgressBar` | `progress-bar.tsx` | `value(0-100) tone? label`. |
| `AvatarInitials` | `avatar-initials.tsx` | `name size?(default\|lg) tone?`; tone is stable per name. `initialsOf(name)` exported. |
| `ToggleRow` | `toggle-row.tsx` | `title description? checked onCheckedChange disabled? titleAddon?`. Uses the shared `Switch` (`role="switch"`). |
| `FormField` | `form-field.tsx` | `label htmlFor hint? error? addon?` + the control as child. Pair with RHF. |
| `ComingSoonBadge` | `coming-soon-badge.tsx` | Same size everywhere. Put next to a section title (`SectionHeader titleAddon`), next to a field label (`FormField addon`), or on a single control. |

## Buttons, inputs, selects

Use `@workspace/ui` `Button`, `Input`, `Select`, `Textarea`, `Checkbox`, `Dialog` etc. Design sizes:
default button is 36px high (`size="default"` is `h-9`), small is 30px (use `size="sm"` plus `className="h-[30px]"` if needed),
inputs 38px (`className="h-[38px]"`), radius 8px (`rounded-lg`). The shared Button defaults to a pill radius,
so pass `className="rounded-lg"` for the design's 8px radius until a shared variant exists.

## The Coming-soon rule (quick reference)

Not backed: render the exact designed UI, add `ComingSoonBadge`, show "—" or an equal-size empty state
instead of numbers or fake charts, and set `disabled` + `aria-disabled` on controls. Never badge working elements.
See `BACKEND-COVERAGE.md` for the per-page list.

## Icons

`lucide-react`, 18px by default (`size-[18px]`), 15px for the small variant, 22px for the large one.
Mapping from the design icon names: dash=LayoutDashboard, cal=Calendar, caloff=CalendarOff, list=ClipboardList,
users=Users, grid=LayoutGrid, tag=Tag, uplus=UserPlus, card=CreditCard, cog=Settings, search=Search, bell=Bell,
plus=Plus, chd/chl/chr=ChevronDown/Left/Right, filt=Filter, dl=Download, up=Upload, more=Ellipsis, clock=Clock,
check=Check, okc=CircleCheckBig, x=X, link=Link, help=CircleHelp, trend=TrendingUp, panel=PanelLeft,
arrow=ArrowUpRight, ban=Ban, edit=Pencil, trash=Trash2, pin=MapPin, cash=Banknote, mail=Mail, shield=Shield,
bldg=Building2, mega=Megaphone, qr=QrCode, copy=Copy, warn=TriangleAlert, photo=Image, lock=Lock.
