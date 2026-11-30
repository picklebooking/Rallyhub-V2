/** Design `.btn`: 36px high, 8px radius. `.btn.s` is the 30px row button. */
const BTN = "h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium shadow-none"
const BTN_OUTLINE = `${BTN} border-border bg-card text-foreground hover:bg-surface-2`
const BTN_SM =
  "h-[30px] gap-1.5 rounded-[7px] px-2.5 text-xs font-medium shadow-none"
const BTN_SM_OUTLINE = `${BTN_SM} border-border bg-card text-foreground hover:bg-surface-2`
/** Design `.btn.s.bad`. */
const BTN_SM_BAD = `${BTN_SM_OUTLINE} border-bad/40 text-bad hover:text-bad`

export { BTN, BTN_OUTLINE, BTN_SM, BTN_SM_BAD, BTN_SM_OUTLINE }
