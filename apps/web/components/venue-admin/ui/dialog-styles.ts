import {
  BTN,
  BTN_OUTLINE,
} from "@/components/venue-admin/overview/button-styles"

/** Workspace dialogs render in a portal, so they re-apply the workspace theme and font. */
const DIALOG_CONTENT =
  "site-theme font-workspace max-h-[90dvh] overflow-y-auto sm:max-w-xl"

/** Small uppercase heading above a dialog section (same voice as table headers). */
const DIALOG_SECTION_LABEL =
  "text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase"

/** Text field inside a dialog: 8px radius, card surface, input border. */
const DIALOG_FIELD = "rounded-lg border-input bg-card shadow-none"

/** Buttons: 36px, 8px radius, like every other workspace button (never a pill). */
const DIALOG_BTN = BTN
const DIALOG_BTN_OUTLINE = BTN_OUTLINE
const DIALOG_BTN_DANGER = `${BTN} border-transparent bg-bad-soft text-bad hover:bg-bad-soft/80`

/** Footer band that runs to the dialog edges; the negative margins match the primitive's p-7. */
const DIALOG_FOOTER =
  "-mx-7 -mb-7 gap-3 rounded-b-xl border-t border-border bg-surface-2 px-7 py-4"

export {
  DIALOG_BTN,
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
  DIALOG_SECTION_LABEL,
}
