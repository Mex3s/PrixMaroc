/**
 * Original PrixMaroc product illustration pipeline.
 *
 * Every artwork in this project is an ORIGINAL vector illustration authored for
 * PrixMaroc (no manufacturer photos, logos or third-party assets are used).
 * This script is the single source of truth: it writes SVG masters into
 * src/assets/products/source and rasterises responsive AVIF/WebP derivatives
 * into public/media/products.
 *
 * Run from frontend/:  npm run media:build
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const SOURCE_DIR = path.join(root, 'src', 'assets', 'products', 'source')
const PUBLIC_DIR = path.join(root, 'public', 'media', 'products')

const DISPLAY = "Bahnschrift, 'Segoe UI', Arial, sans-serif"
const MONO = "Consolas, 'Courier New', monospace"

function stops(list) {
  return list
    .map(
      ([offset, color, opacity = 1]) =>
        `<stop offset="${offset}" stop-color="${color}"${opacity !== 1 ? ` stop-opacity="${opacity}"` : ''}/>`,
    )
    .join('')
}

function lin(id, x1, y1, x2, y2, list) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${stops(list)}</linearGradient>`
}

function rad(id, cx, cy, r, list, transform = '') {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse"${transform ? ` gradientTransform="${transform}"` : ''}>${stops(list)}</radialGradient>`
}

function blur(id, std) {
  return `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${std}"/></filter>`
}

/** Eight-point zellige star outline used as a subtle Moroccan motif. */
function star(cx, cy, outer, inner) {
  const points = []
  for (let i = 0; i < 16; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (Math.PI / 8) * i - Math.PI / 2
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`)
  }
  return points.join(' ')
}

function starField(x, y, cols, rows, step, outer, color, opacity, clipId) {
  let out = `<g clip-path="url(#${clipId})" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.4">`
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cx = x + col * step + (row % 2 ? step / 2 : 0)
      const cy = y + row * step * 0.86
      out += `<polygon points="${star(cx, cy, outer, outer * 0.52)}"/>`
    }
  }
  return `${out}</g>`
}

function statusBar(x, y, width, style) {
  if (style === 'galaxy') {
    return `
      <text x="${x + 34}" y="${y}" font-family="${DISPLAY}" font-size="26" font-weight="600" fill="#f4f1ea">9:41</text>
      <g fill="#f4f1ea" fill-opacity="0.85">
        <rect x="${x + width - 128}" y="${y - 18}" width="4" height="18" rx="1"/>
        <rect x="${x + width - 120}" y="${y - 24}" width="4" height="24" rx="1"/>
        <rect x="${x + width - 112}" y="${y - 30}" width="4" height="30" rx="1"/>
        <path d="M${x + width - 92} ${y - 26} a12 12 0 0 1 20 0" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round"/>
        <path d="M${x + width - 87} ${y - 19} a6 6 0 0 1 10 0" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round"/>
        <rect x="${x + width - 56}" y="${y - 24}" width="34" height="20" rx="6" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="2.5"/>
        <rect x="${x + width - 52}" y="${y - 20}" width="22" height="12" rx="3"/>
      </g>`
  }
  return `
    <text x="${x + 42}" y="${y}" font-family="${DISPLAY}" font-size="26" font-weight="600" fill="#f4f1ea">9:41</text>
    <g fill="#f4f1ea" fill-opacity="0.85">
      <rect x="${x + width - 128}" y="${y - 18}" width="4" height="18" rx="1"/>
      <rect x="${x + width - 120}" y="${y - 24}" width="4" height="24" rx="1"/>
      <rect x="${x + width - 112}" y="${y - 30}" width="4" height="30" rx="1"/>
      <path d="M${x + width - 92} ${y - 26} a12 12 0 0 1 20 0" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round"/>
      <path d="M${x + width - 87} ${y - 19} a6 6 0 0 1 10 0" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round"/>
      <rect x="${x + width - 56}" y="${y - 24}" width="34" height="20" rx="6" fill="none" stroke="#f4f1ea" stroke-opacity="0.85" stroke-width="2.5"/>
      <rect x="${x + width - 52}" y="${y - 20}" width="22" height="12" rx="3"/>
    </g>`
}

function phoneFront({ id, palette, style, screen }) {
  const x = 200
  const y = 110
  const w = 500
  const h = 1080
  const sx = x + 14
  const sy = y + 14
  const sw = w - 28
  const sh = h - 28
  const clip = `${id}-screen`
  const cx = x + w / 2
  const accent = '#ff6c2f'
  const isGalaxy = style === 'galaxy'
  const islandOrPunch = isGalaxy
    ? `<circle cx="${cx}" cy="${sy + 28}" r="12" fill="#000"/>`
    : `<rect x="${cx - 66}" y="${sy + 16}" width="132" height="36" rx="18" fill="#030303"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1300" fill="none" role="img" aria-label="Original illustration of ${screen.name}">
  <defs>
    ${lin(`${id}-frame`, x, y, x + w, y + h, palette.frame.map((color, index) => [index / (palette.frame.length - 1), color]))}
    ${lin(`${id}-glass`, sx, sy, sx + sw, sy + sh, [[0, '#ffffff', 0.16], [0.35, '#ffffff', 0.02], [0.7, '#ffffff', 0], [1, '#ffffff', 0.08]])}
    ${lin(`${id}-screen-bg`, sx, sy, sx, sy + sh, [[0, '#1a1720'], [0.45, '#713149'], [1, '#08080a']])}
    ${rad(`${id}-glow`, 0.5, 0.5, 0.5, [[0, accent, 0.5], [1, accent, 0]], 'translate(0.28 0.72) scale(0.7 0.5)')}
    ${lin(`${id}-edge`, x, y, x + w, y + h, [[0, '#ffffff', 0.55], [0.18, '#ffffff', 0.08], [0.55, '#ffffff', 0], [0.82, '#ffffff', 0.12], [1, '#000000', 0.25]])}
    <clipPath id="${clip}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="68"/></clipPath>
    <clipPath id="${clip}-bg"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="68"/></clipPath>
    ${blur(`${id}-contact`, 22)}
  </defs>

  <ellipse cx="${cx}" cy="${y + h + 46}" rx="250" ry="44" fill="#000000" fill-opacity="0.34" filter="url(#${id}-contact)"/>

  <g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="84" fill="url(#${id}-frame)"/>
    <rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="82" stroke="url(#${id}-edge)" stroke-width="3"/>
    <!-- side buttons -->
    <rect x="${x - 5}" y="${y + 236}" width="8" height="42" rx="4" fill="${palette.frame[1]}"/>
    <rect x="${x - 5}" y="${y + 304}" width="8" height="82" rx="4" fill="${palette.frame[1]}"/>
    <rect x="${x - 5}" y="${y + 402}" width="8" height="82" rx="4" fill="${palette.frame[1]}"/>
    <rect x="${x + w - 3}" y="${y + 320}" width="8" height="128" rx="4" fill="${palette.frame[1]}"/>

    <rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" rx="76" fill="#050506"/>
    <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="68" fill="url(#${id}-screen-bg)"/>

    <g clip-path="url(#${clip})">
      <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="url(#${id}-glow)"/>
      ${starField(sx - 26, sy + 110, 6, 10, 96, 34, palette.motif, 0.13, `${clip}-bg`)}
      <circle cx="490" cy="530" r="154" fill="#ffca91"/>
      <path d="M210 765 Q415 450 690 640 V1180 H210Z" fill="#ff743a"/>
      <path d="M210 630 Q480 930 690 680 V1180 H210Z" fill="#9f3640"/>
      <path d="M210 1000 Q390 695 690 820 V1180 H210Z" fill="#351932"/>
      <path d="M210 895 Q510 1150 690 910 V1180 H210Z" fill="#151322"/>

      ${statusBar(sx, sy + 62, sw, style)}
      ${islandOrPunch}
      <rect x="${cx - 78}" y="${sy + sh - 30}" width="156" height="8" rx="4" fill="#f4f1ea" fill-opacity="0.4"/>
      <path d="M${sx} ${sy} H ${sx + sw * 0.62} L ${sx + sw * 0.22} ${sy + sh} H ${sx} Z" fill="url(#${id}-glass)"/>
      <rect x="${sx + 7}" y="${sy + 80}" width="3" height="${sh - 160}" rx="1.5" fill="#ffffff" fill-opacity="0.14"/>
    </g>
    <rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" rx="76" stroke="#000000" stroke-opacity="0.55" stroke-width="2"/>
  </g>
</svg>`
}

function lens(cx, cy, r, ringA, ringB) {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${ringB}"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 3}" fill="${ringA}"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 9}" fill="#0b0d12"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 17}" fill="#141a26"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 24}" fill="#05070c"/>
    <path d="M${cx - r * 0.42} ${cy - r * 0.4} A ${r * 0.62} ${r * 0.62} 0 0 1 ${cx + r * 0.2} ${cy - r * 0.56}" fill="none" stroke="#9fb6e8" stroke-opacity="0.55" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${cx + r * 0.22}" cy="${cy + r * 0.26}" r="${r * 0.13}" fill="#ff8a4d" fill-opacity="0.5"/>`
}

function phoneBack({ id, palette, camera, screen }) {
  const x = 200
  const y = 110
  const w = 500
  const h = 1080
  const cx = x + w / 2
  let module = ''

  if (camera === 'dual-pill') {
    module = `
      <rect x="${x + 34}" y="${y + 38}" width="158" height="300" rx="56" fill="url(#${id}-plateau)" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
      <rect x="${x + 42}" y="${y + 46}" width="142" height="284" rx="50" fill="none" stroke="#000000" stroke-opacity="0.16" stroke-width="2"/>
      ${lens(x + 113, y + 116, 60, palette.ringA, palette.ringB)}
      ${lens(x + 113, y + 258, 60, palette.ringA, palette.ringB)}
      <circle cx="${x + 150}" cy="${y + 116}" r="17" fill="#f5e6c8" fill-opacity="0.92"/>
      <circle cx="${x + 150}" cy="${y + 116}" r="9" fill="#c7a56a" fill-opacity="0.7"/>
      <circle cx="${x + 150}" cy="${y + 258}" r="7" fill="#111214"/>
      <circle cx="${x + 150}" cy="${y + 258}" r="3" fill="#3b3e46"/>`
  } else if (camera === 'dual-diagonal') {
    module = `
      <rect x="${x + 34}" y="${y + 38}" width="200" height="200" rx="54" fill="url(#${id}-plateau)" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
      ${lens(x + 92, y + 96, 54, palette.ringA, palette.ringB)}
      ${lens(x + 176, y + 168, 54, palette.ringA, palette.ringB)}
      <circle cx="${x + 172}" cy="${y + 92}" r="15" fill="#f5e6c8" fill-opacity="0.92"/>
      <circle cx="${x + 172}" cy="${y + 92}" r="8" fill="#c7a56a" fill-opacity="0.7"/>
      <circle cx="${x + 92}" cy="${y + 170}" r="6" fill="#111214"/>`
  } else if (camera === 'pro-plateau') {
    module = `
      <rect x="${x + 26}" y="${y + 38}" width="${w - 52}" height="204" rx="50" fill="url(#${id}-plateau)" stroke="#ffffff" stroke-opacity="0.24" stroke-width="2"/>
      <rect x="${x + 34}" y="${y + 46}" width="${w - 68}" height="188" rx="44" fill="none" stroke="#000000" stroke-opacity="0.16" stroke-width="2"/>
      ${lens(x + 118, y + 140, 56, palette.ringA, palette.ringB)}
      ${lens(x + w / 2, y + 140, 56, palette.ringA, palette.ringB)}
      ${lens(x + w - 118, y + 140, 56, palette.ringA, palette.ringB)}
      <circle cx="${x + w - 60}" cy="${y + 92}" r="15" fill="#f5e6c8" fill-opacity="0.92"/>
      <circle cx="${x + w - 60}" cy="${y + 92}" r="8" fill="#c7a56a" fill-opacity="0.7"/>
      <circle cx="${x + w - 60}" cy="${y + 188}" r="9" fill="#0d0e11"/>
      <circle cx="${x + w - 60}" cy="${y + 188}" r="4" fill="#33363d"/>`
  } else {
    module = `
      <rect x="${x + 36}" y="${y + 40}" width="190" height="190" rx="94" fill="url(#${id}-plateau)" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
      ${lens(x + 98, y + 102, 52, palette.ringA, palette.ringB)}
      ${lens(x + 98, y + 172, 52, palette.ringA, palette.ringB)}
      ${lens(x + 172, y + 102, 52, palette.ringA, palette.ringB)}
      <circle cx="${x + 172}" cy="${y + 172}" r="15" fill="#f5e6c8" fill-opacity="0.92"/>
      <circle cx="${x + 172}" cy="${y + 172}" r="8" fill="#c7a56a" fill-opacity="0.7"/>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1300" fill="none" role="img" aria-label="Original illustration of ${screen.name}, back view">
  <defs>
    ${lin(`${id}-frame`, x, y, x + w, y + h, palette.frame.map((color, index) => [index / (palette.frame.length - 1), color]))}
    ${lin(`${id}-back`, x, y, x + w, y + h, palette.back.map((color, index) => [index / (palette.back.length - 1), color]))}
    ${lin(`${id}-plateau`, x, y, x + w, y + 300, [[0, palette.plateau[0]], [0.5, palette.plateau[1]], [1, palette.plateau[2]]])}
    ${lin(`${id}-sheen`, x, y, x + w, y + h, [[0, '#ffffff', 0.34], [0.3, '#ffffff', 0.04], [0.62, '#ffffff', 0], [1, '#000000', 0.18]])}
    ${rad(`${id}-glow`, 0.5, 0.5, 0.5, [[0, '#ffffff', 0.38], [1, '#ffffff', 0]])}
    ${lin(`${id}-edge`, x, y, x + w, y + h, [[0, '#ffffff', 0.55], [0.18, '#ffffff', 0.08], [0.55, '#ffffff', 0], [0.82, '#ffffff', 0.12], [1, '#000000', 0.3]])}
    <clipPath id="${id}-backclip"><rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="74"/></clipPath>
    ${blur(`${id}-contact`, 22)}
  </defs>

  <ellipse cx="${cx}" cy="${y + h + 46}" rx="250" ry="44" fill="#000000" fill-opacity="0.34" filter="url(#${id}-contact)"/>

  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="84" fill="url(#${id}-frame)"/>
  <rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="74" fill="url(#${id}-back)"/>
  <g clip-path="url(#${id}-backclip)">
    <ellipse cx="${x + w * 0.28}" cy="${y + h * 0.26}" rx="260" ry="320" fill="url(#${id}-glow)" fill-opacity="0.5" transform="rotate(-24 ${x + w * 0.28} ${y + h * 0.26})"/>
    <g opacity="0.1">
      <polygon points="${star(cx, y + h * 0.56, 190, 98)}" fill="none" stroke="#ffffff" stroke-width="3"/>
      <polygon points="${star(cx, y + h * 0.56, 140, 72)}" fill="none" stroke="#ffffff" stroke-width="2"/>
      <polygon points="${star(cx, y + h * 0.56, 90, 46)}" fill="none" stroke="#ffffff" stroke-width="2"/>
    </g>
    <path d="M${x + 10} ${y + 10} H ${x + w * 0.58} L ${x + w * 0.2} ${y + h - 10} H ${x + 10} Z" fill="url(#${id}-sheen)" fill-opacity="0.5"/>
    ${module}
    <rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="74" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="84" stroke="url(#${id}-edge)" stroke-width="3"/>
  <rect x="${x - 5}" y="${y + 320}" width="8" height="128" rx="4" fill="${palette.frame[1]}"/>
</svg>`
}

function laptopOpen() {
  const id = 'thinkpad-open'
  const keys = []
  const rows = 5
  for (let row = 0; row < rows; row += 1) {
    const y = 676 + row * 23.5
    const t = row / (rows - 1)
    const left = 292 + t * 46
    const right = 1108 - t * 46
    const cols = row === 4 ? 11 : 13
    const gap = 5
    const keyW = (right - left - gap * (cols - 1)) / cols
    for (let col = 0; col < cols; col += 1) {
      const kx = left + col * (keyW + gap)
      const isTrack = row === 2 && col === 6
      keys.push(
        `<rect x="${kx.toFixed(1)}" y="${y}" width="${keyW.toFixed(1)}" height="17" rx="3.5" fill="${isTrack ? '#e0352b' : '#1b1c1f'}" stroke="#ffffff" stroke-opacity="${isTrack ? '0.35' : '0.09'}" stroke-width="1"/>`,
      )
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1000" fill="none" role="img" aria-label="Original illustration of the ThinkPad T14 Gen 3 laptop, open view">
  <defs>
    ${lin(`${id}-lid`, 250, 70, 1150, 650, [[0, '#3a3c40'], [0.35, '#222326'], [0.7, '#2c2e32'], [1, '#151618']])}
    ${lin(`${id}-deck`, 250, 650, 1150, 880, [[0, '#303236'], [0.45, '#232427'], [1, '#17181a']])}
    ${lin(`${id}-lip`, 160, 860, 1240, 900, [[0, '#17181a'], [0.5, '#3c3e43'], [1, '#141517']])}
    ${lin(`${id}-screen`, 270, 90, 1130, 620, [[0, '#191b20'], [0.5, '#101116'], [1, '#08090d']])}
    ${rad(`${id}-glow`, 0.5, 0.5, 0.5, [[0, '#ff6c2f', 0.42], [1, '#ff6c2f', 0]], 'translate(0.72 0.28) scale(0.65 0.7)')}
    ${lin(`${id}-accent`, 300, 300, 700, 460, [[0, '#ff8a4d'], [0.6, '#ff6c2f'], [1, '#ef561c']])}
    ${lin(`${id}-glass`, 270, 90, 700, 620, [[0, '#ffffff', 0.1], [0.4, '#ffffff', 0.01], [1, '#ffffff', 0]])}
    <clipPath id="${id}-screenclip"><rect x="270" y="90" width="860" height="530" rx="8"/></clipPath>
    <clipPath id="${id}-keys"><path d="M278 664 H1122 L1180 804 H220 Z"/></clipPath>
    ${blur(`${id}-contact`, 26)}
    ${blur(`${id}-soft`, 16)}
  </defs>

  <ellipse cx="700" cy="896" rx="540" ry="46" fill="#000000" fill-opacity="0.3" filter="url(#${id}-contact)"/>

  <!-- lid -->
  <rect x="244" y="64" width="912" height="588" rx="28" fill="#0b0b0c" opacity="0.55" filter="url(#${id}-soft)"/>
  <rect x="250" y="70" width="900" height="580" rx="26" fill="url(#${id}-lid)"/>
  <rect x="252" y="72" width="896" height="576" rx="24" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
  <rect x="270" y="90" width="860" height="530" rx="8" fill="#050506"/>
  <rect x="270" y="90" width="860" height="530" rx="8" fill="url(#${id}-screen)"/>
  <circle cx="700" cy="82" r="3" fill="#3a3d45"/>

  <g clip-path="url(#${id}-screenclip)">
    <rect x="270" y="90" width="860" height="530" fill="url(#${id}-glow)"/>
    <g opacity="0.09">
      ${Array.from({ length: 12 })
        .map((_, index) => `<polygon points="${star(320 + (index % 6) * 154 + (index > 5 ? 76 : 0), 260 + Math.floor(index / 6) * 130, 46, 24)}" fill="none" stroke="#f4f1ea" stroke-width="1.6"/>`)
        .join('')}
    </g>

    <circle cx="835" cy="300" r="98" fill="#ffbe80"/>
    <path d="M270 500 Q520 240 870 420 T1130 335 V620 H270Z" fill="#f26733"/>
    <path d="M270 420 Q470 590 820 460 T1130 470 V620 H270Z" fill="#672740"/>
    <path d="M270 590 Q690 380 1130 565 V620 H270Z" fill="#201629"/>
    <path d="M270 90 H 800 L 480 620 H 270 Z" fill="url(#${id}-glass)" fill-opacity="0.7"/>
  </g>

  <!-- hinge + deck -->
  <rect x="270" y="634" width="860" height="14" rx="7" fill="#101113"/>
  <path d="M250 650 H1150 L1236 856 Q1242 872 1226 872 H174 Q158 872 164 856 Z" fill="url(#${id}-deck)"/>
  <path d="M250 650 H1150 L1236 856 Q1242 872 1226 872 H174 Q158 872 164 856 Z" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>
  <g clip-path="url(#${id}-keys)">
    <path d="M278 664 H1122 L1180 804 H220 Z" fill="#0d0e10" fill-opacity="0.65"/>
    ${keys.join('')}
  </g>
  <!-- power button + touchpad -->
  <circle cx="1112" cy="836" r="7" fill="#2b2d31" stroke="#ffffff" stroke-opacity="0.25"/>
  <rect x="592" y="818" width="216" height="38" rx="8" fill="#2e3034" stroke="#ffffff" stroke-opacity="0.12"/>
  <rect x="172" y="870" width="1056" height="16" rx="8" fill="url(#${id}-lip)"/>
  <rect x="590" y="668" width="220" height="6" rx="3" fill="#000000" fill-opacity="0.5"/>
  <rect x="640" y="860" width="120" height="5" rx="2.5" fill="#000000" fill-opacity="0.6"/>
</svg>`
}

function laptopLid() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1000" fill="none" role="img" aria-label="Original illustration of the ThinkPad T14 Gen 3 laptop, closed lid view">
  <defs>
    ${lin('thinkpad-lid-shell', 220, 250, 1180, 820, [[0, '#34363a'], [0.4, '#1f2023'], [0.75, '#282a2e'], [1, '#121315']])}
    ${lin('thinkpad-lid-sheen', 220, 250, 1180, 820, [[0, '#ffffff', 0.22], [0.32, '#ffffff', 0.03], [0.66, '#ffffff', 0], [1, '#000000', 0.25]])}
    ${lin('thinkpad-lid-edge', 220, 700, 1180, 800, [[0, '#0d0e10'], [0.5, '#303237'], [1, '#0c0d0f']])}
    <pattern id="carbon" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill="none"/>
      <rect width="7" height="7" fill="#ffffff" fill-opacity="0.028"/>
      <rect x="7" y="7" width="7" height="7" fill="#000000" fill-opacity="0.16"/>
    </pattern>
    <clipPath id="thinkpad-lid-clip"><path d="M300 262 H1100 Q1136 262 1146 296 L1220 700 Q1224 730 1194 730 H206 Q176 730 180 700 L254 296 Q264 262 300 262 Z"/></clipPath>
    ${blur('thinkpad-lid-shadow', 28)}
  </defs>
  <ellipse cx="700" cy="770" rx="520" ry="44" fill="#000000" fill-opacity="0.32" filter="url(#thinkpad-lid-shadow)"/>
  <!-- thickness lip -->
  <path d="M206 730 H1194 Q1224 730 1220 700 L1212 760 Q1208 796 1170 798 H230 Q192 796 188 760 L180 700 Q176 730 206 730 Z" fill="url(#thinkpad-lid-edge)"/>
  <path d="M252 798 H1148" stroke="#ffffff" stroke-opacity="0.18" stroke-width="2"/>
  <!-- lid top -->
  <path d="M300 262 H1100 Q1136 262 1146 296 L1220 700 Q1224 730 1194 730 H206 Q176 730 180 700 L254 296 Q264 262 300 262 Z" fill="url(#thinkpad-lid-shell)"/>
  <g clip-path="url(#thinkpad-lid-clip)">
    <rect x="150" y="240" width="1100" height="520" fill="url(#carbon)"/>
    <path d="M300 262 H 780 L 360 730 H 206 Q 176 730 180 700 L 254 296 Q 264 262 300 262 Z" fill="url(#thinkpad-lid-sheen)" fill-opacity="0.65"/>
    <polygon points="${star(700, 500, 140, 72)}" fill="none" stroke="#ff6c2f" stroke-opacity="0.14" stroke-width="2.5"/>
    <polygon points="${star(700, 500, 96, 50)}" fill="none" stroke="#ff6c2f" stroke-opacity="0.2" stroke-width="1.8"/>
    <polygon points="${star(700, 500, 52, 27)}" fill="none" stroke="#ff6c2f" stroke-opacity="0.26" stroke-width="1.5"/>
    <rect x="1014" y="684" width="146" height="34" rx="6" fill="#0c0d0f" fill-opacity="0.55"/>
    <text x="1087" y="706" text-anchor="middle" font-family="${MONO}" font-size="15" letter-spacing="3.2" fill="#f4f1ea" fill-opacity="0.72">T14 · GEN 3</text>
    <rect x="192" y="716" width="120" height="4" rx="2" fill="#ff6c2f" fill-opacity="0.85"/>
  </g>
  <path d="M300 262 H1100 Q1136 262 1146 296 L1220 700 Q1224 730 1194 730 H206 Q176 730 180 700 L254 296 Q264 262 300 262 Z" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
</svg>`
}

function tvFront() {
  const id = 'du7000'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 900" fill="none" role="img" aria-label="Original illustration of the Samsung 55DU7000 television">
  <defs>
    ${lin(`${id}-frame`, 130, 80, 1270, 720, [[0, '#34363a'], [0.3, '#1b1c1f'], [0.65, '#26282c'], [1, '#101113']])}
    ${lin(`${id}-stand`, 470, 730, 930, 800, [[0, '#3b3d42'], [0.5, '#1d1e21'], [1, '#111214']])}
    ${lin(`${id}-sky`, 700, 100, 700, 700, [[0, '#141327'], [0.32, '#3b2038'], [0.6, '#a63f2a'], [0.82, '#ff7a3d'], [1, '#ffb25e']])}
    ${rad(`${id}-sun`, 0.5, 0.5, 0.5, [[0, '#ffe3a8'], [0.55, '#ffb05e'], [0.85, '#ff6c2f'], [1, '#ff6c2f', 0]])}
    ${lin(`${id}-dune-far`, 700, 470, 700, 700, [[0, '#5a2d34'], [1, '#2a1724']])}
    ${lin(`${id}-dune-mid`, 700, 520, 700, 720, [[0, '#3a1f2c'], [1, '#170f1c']])}
    ${lin(`${id}-dune-near`, 700, 600, 700, 720, [[0, '#1a1120'], [1, '#090910']])}
    ${lin(`${id}-glass`, 140, 90, 700, 720, [[0, '#ffffff', 0.12], [0.4, '#ffffff', 0.015], [1, '#ffffff', 0]])}
    ${lin(`${id}-panel`, 190, 640, 470, 700, [[0, '#ffffff', 0.16], [0.5, '#ffffff', 0.06], [1, '#ffffff', 0.14]])}
    <clipPath id="${id}-screenclip"><rect x="142" y="92" width="1116" height="616" rx="6"/></clipPath>
    <clipPath id="${id}-sunclip"><circle cx="905" cy="372" r="118"/></clipPath>
    ${blur(`${id}-shadow`, 24)}
    ${blur(`${id}-sunblur`, 46)}
  </defs>

  <ellipse cx="700" cy="812" rx="560" ry="34" fill="#000000" fill-opacity="0.32" filter="url(#${id}-shadow)"/>

  <!-- stand -->
  <rect x="662" y="716" width="76" height="56" rx="8" fill="url(#${id}-stand)"/>
  <rect x="676" y="722" width="10" height="44" rx="5" fill="#ffffff" fill-opacity="0.1"/>
  <rect x="468" y="766" width="464" height="26" rx="13" fill="url(#${id}-stand)"/>
  <rect x="494" y="770" width="412" height="4" rx="2" fill="#ffffff" fill-opacity="0.2"/>

  <!-- panel -->
  <rect x="130" y="80" width="1140" height="640" rx="16" fill="url(#${id}-frame)"/>
  <rect x="133" y="83" width="1134" height="634" rx="14" stroke="#ffffff" stroke-opacity="0.2" stroke-width="2"/>
  <rect x="138" y="88" width="1124" height="624" rx="9" fill="#040405"/>
  <rect x="142" y="92" width="1116" height="616" rx="6" fill="url(#${id}-sky)"/>

  <g clip-path="url(#${id}-screenclip)">
    <!-- stars -->
    <g fill="#ffe9d2">
      ${Array.from({ length: 22 })
        .map((_, index) => {
          const sx = 190 + ((index * 197) % 1020)
          const sy = 122 + ((index * 83) % 230)
          const r = 1.2 + ((index * 7) % 5) * 0.55
          return `<circle cx="${sx}" cy="${sy}" r="${r}" fill-opacity="${0.25 + ((index * 3) % 5) * 0.1}"/>`
        })
        .join('')}
    </g>
    <g opacity="0.13" stroke="#ffe9d2" stroke-width="1.6" fill="none">
      <polygon points="${star(320, 230, 58, 30)}"/>
      <polygon points="${star(560, 180, 40, 21)}"/>
      <polygon points="${star(1090, 250, 52, 27)}"/>
      <polygon points="${star(1210, 160, 30, 16)}"/>
      <polygon points="${star(230, 400, 34, 18)}"/>
    </g>

    <!-- sun + halo -->
    <circle cx="905" cy="372" r="170" fill="#ff8a4d" fill-opacity="0.28" filter="url(#${id}-sunblur)"/>
    <circle cx="905" cy="372" r="118" fill="url(#${id}-sun)"/>
    <!-- dune ridges -->
    <path d="M142 560 C 330 486, 520 512, 700 566 C 880 620, 1040 604, 1258 520 V 708 H 142 Z" fill="url(#${id}-dune-far)"/>
    <path d="M142 610 C 320 564, 500 600, 690 642 C 900 688, 1080 662, 1258 596 V 708 H 142 Z" fill="url(#${id}-dune-mid)"/>
    <path d="M142 664 C 360 626, 560 672, 760 686 C 960 700, 1120 672, 1258 650 V 708 H 142 Z" fill="url(#${id}-dune-near)"/>
    <path d="M142 664 C 360 626, 560 672, 760 686 C 960 700, 1120 672, 1258 650" fill="none" stroke="#ff8a4d" stroke-opacity="0.45" stroke-width="2.5"/>


    <path d="M142 92 H 760 L 400 708 H 142 Z" fill="url(#${id}-glass)" fill-opacity="0.5"/>
  </g>

  <rect x="140" y="90" width="1120" height="620" rx="7" stroke="#2a2c30" stroke-width="1.5"/>
  <circle cx="700" cy="708" r="2.4" fill="#555960"/>
  <rect x="646" y="705" width="34" height="5" rx="2.5" fill="#0c0d0f"/>
</svg>`
}

function phoneDefs() {
  return [
    {
      id: 'iphone-17',
      kind: 'phone',
      name: 'iPhone 17',
      palette: {
        frame: ['#e4e8ef', '#a7b2c6', '#eef1f6', '#8c98af', '#ced5e2'],
        back: ['#d4dcec', '#b6c2dc', '#93a2c2'],
        plateau: ['#dbe2f0', '#b9c4dc', '#97a5c3'],
        ringA: '#dfe5f0',
        ringB: '#8c98b0',
        motif: '#9fb2e0',
      },
      front: { style: 'ios', screen: { name: 'iPhone 17' } },
      back: { camera: 'dual-pill' },
    },
    {
      id: 'iphone-16',
      kind: 'phone',
      name: 'iPhone 16',
      palette: {
        frame: ['#d9edf0', '#8fb9c4', '#e9f6f8', '#6f9aa6', '#bcdde3'],
        back: ['#8fd0de', '#5cb1c4', '#3b8ea1'],
        plateau: ['#9bd7e3', '#67b8c9', '#4795a7'],
        ringA: '#d9eef2',
        ringB: '#5b8f9c',
        motif: '#7fd3e0',
      },
      front: { style: 'ios', screen: { name: 'iPhone 16' } },
      back: { camera: 'dual-pill' },
    },
    {
      id: 'iphone-17-pro',
      kind: 'phone',
      name: 'iPhone 17 Pro',
      palette: {
        frame: ['#f0d2c0', '#bd8a6c', '#f6ded0', '#99684c', '#dfb198'],
        back: ['#f09a63', '#d3713f', '#ad5228'],
        plateau: ['#f4a771', '#d97c48', '#b55a2e'],
        ringA: '#f1d7c7',
        ringB: '#9a6a50',
        motif: '#ffc49b',
      },
      front: { style: 'ios', screen: { name: 'iPhone 17 Pro' } },
      back: { camera: 'pro-plateau' },
    },
    {
      id: 'iphone-17-pro-max',
      kind: 'phone',
      name: 'iPhone 17 Pro Max',
      palette: {
        frame: ['#c5d1ea', '#6f82a8', '#dbe4f6', '#4f6186', '#a3b3d4'],
        back: ['#52658c', '#35476c', '#212f4d'],
        plateau: ['#5d7099', '#3c4f76', '#263555'],
        ringA: '#c2cee8',
        ringB: '#58709f',
        motif: '#8ca6e0',
      },
      front: { style: 'ios', screen: { name: 'iPhone 17 Pro Max' } },
      back: { camera: 'pro-plateau' },
    },
    {
      id: 'galaxy-s25',
      kind: 'phone',
      name: 'Galaxy S25',
      palette: {
        frame: ['#d5e0e9', '#90a3b4', '#e9f1f6', '#718596', '#bccbd6'],
        back: ['#c7deee', '#9cc0da', '#79a3c0'],
        plateau: ['#cfe4f2', '#a4c6df', '#82abc8'],
        ringA: '#dbe9f3',
        ringB: '#728ea3',
        motif: '#86c5e8',
      },
      front: { style: 'galaxy', screen: { name: 'Galaxy S25' } },
      back: { camera: 'galaxy-trio' },
    },
  ]
}

async function build() {
  await mkdir(SOURCE_DIR, { recursive: true })
  await mkdir(PUBLIC_DIR, { recursive: true })

  const jobs = []
  for (const def of phoneDefs()) {
    const front = phoneFront({ id: def.id, palette: def.palette, style: def.front.style, screen: def.front.screen })
    jobs.push({ product: def.id, view: 'front', svg: front, widths: [420, 720, 1080] })
    const back = phoneBack({ id: `${def.id}-back`, palette: def.palette, camera: def.back.camera, screen: def.front.screen })
    jobs.push({ product: def.id, view: 'back', svg: back, widths: [420, 720, 1080] })
  }
  jobs.push({ product: 'thinkpad-t14', view: 'open', svg: laptopOpen(), widths: [480, 840, 1320] })
  jobs.push({ product: 'thinkpad-t14', view: 'lid', svg: laptopLid(), widths: [480, 840, 1320] })
  jobs.push({ product: 'samsung-55du7000', view: 'front', svg: tvFront(), widths: [480, 840, 1320] })

  for (const job of jobs) {
    const svgPath = path.join(SOURCE_DIR, `${job.product}-${job.view}.svg`)
    await writeFile(svgPath, `${job.svg}\n`, 'utf8')
    const outDir = path.join(PUBLIC_DIR, job.product)
    await mkdir(outDir, { recursive: true })
    const source = sharp(Buffer.from(job.svg), { density: 144 })
    for (const width of job.widths) {
      const resized = source.clone().resize({ width, withoutEnlargement: false })
      await resized.clone().webp({ quality: 84, alphaQuality: 90, effort: 5 }).toFile(path.join(outDir, `${job.view}-${width}.webp`))
      await resized.clone().avif({ quality: 52, effort: 5, chromaSubsampling: '4:4:4' }).toFile(path.join(outDir, `${job.view}-${width}.avif`))
    }
    console.log(`built ${job.product}/${job.view} (${job.widths.join(', ')} px)`)
  }
}

build().catch((error) => {
  console.error(error)
  process.exit(1)
})
