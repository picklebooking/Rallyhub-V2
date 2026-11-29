import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import test from "node:test"

const webRoot = path.resolve(import.meta.dirname, "../..")
const css = readFileSync(
  path.resolve(webRoot, "../../packages/ui/src/styles/globals.css"),
  "utf8"
)

// [token, light, dark]
const TOKENS: Array<[string, string, string]> = [
  ["background", "#FFFFFF", "#0D1124"],
  ["foreground", "#121833", "#EEF0FA"],
  ["card", "#FFFFFF", "#161B33"],
  ["popover", "#FFFFFF", "#161B33"],
  ["card-foreground", "#121833", "#EEF0FA"],
  ["popover-foreground", "#121833", "#EEF0FA"],
  ["primary", "#2346E8", "#3D5CF5"],
  ["primary-foreground", "#FFFFFF", "#FFFFFF"],
  ["secondary", "#EEF2FF", "#1B2550"],
  ["secondary-foreground", "#1F3FBF", "#B7C4FF"],
  ["muted", "#F5F6FB", "#1B2140"],
  ["muted-foreground", "#525A75", "#A6ADC8"],
  ["accent", "#F5F6FB", "#1B2140"],
  ["accent-foreground", "#121833", "#EEF0FA"],
  ["border", "#E3E6F0", "#2A3152"],
  ["input", "#D5DAE8", "#343C60"],
  ["ring", "#2346E8", "#7B93FF"],
  ["hero", "#2346E8", "#1E3BC4"],
  ["hero-foreground", "#FFFFFF", "#FFFFFF"],
  ["hero-muted", "#D3DBFF", "#D3DBFF"],
  ["blue-soft", "#EEF2FF", "#1B2550"],
  ["blue-soft-foreground", "#1F3FBF", "#B7C4FF"],
  ["coral", "#FF7A4D", "#FF7A4D"],
  ["coral-foreground", "#1E0A02", "#1E0A02"],
  ["coral-soft", "#FFF1EC", "#3A1E14"],
  ["coral-soft-foreground", "#A33C12", "#FFB8A0"],
  ["coral-border", "#FFB8A0", "#7A3A22"],
  ["ball", "#D7F205", "#D7F205"],
  ["ball-foreground", "#141600", "#141600"],
  ["success", "#1F9D63", "#3FCB8A"],
  ["success-soft", "#E6F6EC", "#10301F"],
  ["success-soft-foreground", "#136B42", "#7CE0B0"],
  ["ink", "#121833", "#EEF0FA"],
  ["ink-foreground", "#FFFFFF", "#121833"],
  ["ink-band", "#121833", "#070A18"],
  ["surface-soft", "#F5F6FB", "#131830"],
  ["line-soft", "#EEF0F5", "#222844"],
  ["faint-foreground", "#6A7290", "#8A91A8"],
  ["disabled-foreground", "#8A91A8", "#5F6788"],
  ["closed", "#B4231F", "#F28B87"],
  ["closed-border", "#F0B4B2", "#6B2A28"],
  ["map-land", "#E6ECF5", "#1A2038"],
  ["map-water", "#C9DAF0", "#16264A"],
  ["map-park", "#D3E7D6", "#173326"],
  ...["#2D5DA8", "#1F6B4E", "#C2502A", "#5B3FA0", "#0F766E"].map(
    (c, i): [string, string, string] => [`court-${i + 1}`, c, c]
  ),
]

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const match = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)
  assert.ok(match, `block ${selector} not found`)
  return match[1]!
}

function declarations(body: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    map.set(m[1]!, m[2]!.trim())
  }
  return map
}

test("site theme light tokens match the mockups", () => {
  const decls = declarations(block(".site-theme"))
  for (const [name, light] of TOKENS) {
    assert.equal(
      decls.get(`--${name}`)?.toLowerCase(),
      light.toLowerCase(),
      `--${name}`
    )
  }
})

test("site theme dark tokens are all defined", () => {
  const decls = declarations(block(".dark .site-theme"))
  for (const [name, , dark] of TOKENS) {
    assert.equal(
      decls.get(`--${name}`)?.toLowerCase(),
      dark.toLowerCase(),
      `--${name}`
    )
  }
})

test("site theme points headings at Bricolage", () => {
  assert.match(block(".site-theme"), /--font-heading:\s*var\(--font-display\)/)
})

test("dashboard theme is unchanged", () => {
  const root = declarations(block(":root"))
  assert.equal(root.get("--primary")?.toUpperCase(), "#D7F205")
  assert.equal(root.get("--background")?.toUpperCase(), "#F4F5F2")
})

const RAW_COLOUR =
  /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|okl(?:ch|ab)\(|\b(bg|text|border|from|to|via|ring|fill|stroke|shadow|outline|decoration|caret|accent|divide|placeholder)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?(?![\w-])/

function walk(dir: string): string[] {
  try {
    statSync(dir)
  } catch {
    return []
  }
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return entry.name.endsWith(".tsx") ? [full] : []
  })
}

test("site components use tokens, not raw colours", () => {
  const offences: string[] = []
  const roots = ["components/site", "components/open-play"]
  for (const file of roots.flatMap((r) => walk(path.join(webRoot, r)))) {
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (RAW_COLOUR.test(line)) {
          offences.push(
            `${path.relative(webRoot, file)}:${i + 1}: ${line.trim()}`
          )
        }
      })
  }
  assert.deepEqual(offences, [])
})

test("raw colour guard matches palette classes but not theme tokens", () => {
  for (const cls of [
    "bg-blue-600",
    "text-white",
    "border-slate-200/50",
    "shadow-black/20",
    "outline-red-500",
    "decoration-sky-400",
    "hsl(0 0% 100%)",
    "oklch(0.7 0.1 250)",
  ]) {
    assert.match(cls, RAW_COLOUR, `should match ${cls}`)
  }
  for (const cls of ["bg-blue-soft", "text-blue-soft-foreground", "bg-court-1", "shadow-xl", "outline-none"]) {
    assert.doesNotMatch(cls, RAW_COLOUR, `should not match ${cls}`)
  }
})
