import L from "leaflet"

/** OpenStreetMap tiles: the attribution must stay visible wherever they are used. */
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
/**
 * OpenStreetMap blocks tile requests that carry no referrer, and pages holding a
 * token set `no-referrer`. Tiles send the origin only, never the path or query.
 */
const TILE_REFERRER_POLICY = "origin"

/**
 * Frame around every map. `isolate` keeps Leaflet's high z-index panes below
 * sticky headers and dialogs; the dark rule inverts the light tiles.
 */
const MAP_FRAME_CLASS =
  "isolate overflow-hidden rounded-2xl border border-input dark:[&_.leaflet-tile-pane]:[filter:invert(1)_hue-rotate(180deg)_brightness(0.95)_contrast(0.9)]"

/**
 * Own marker instead of Leaflet's default image: the default icon paths break
 * under bundlers, and an inline SVG follows the theme's primary colour.
 */
function pinIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" aria-hidden="true"><path d="M17 43C17 43 32 28.5 32 17C32 8.7 25.3 2 17 2C8.7 2 2 8.7 2 17C2 28.5 17 43 17 43Z" fill="var(--primary)" stroke="var(--primary-foreground)" stroke-width="3"/><circle cx="17" cy="17" r="5.5" fill="var(--primary-foreground)"/></svg>`,
    iconSize: [34, 44],
    iconAnchor: [17, 43],
  })
}

export {
  MAP_FRAME_CLASS,
  pinIcon,
  TILE_ATTRIBUTION,
  TILE_REFERRER_POLICY,
  TILE_URL,
}
