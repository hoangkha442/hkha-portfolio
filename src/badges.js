// The drawing and colours on each certificate badge. The names are used in `certificates` (profile.js).
const art = (inside) => `<svg viewBox="0 0 200 132">${inside}</svg>`
const disk = (y, light) =>
  `<path d="M52 ${y}v17c0 9 21 16 48 16s48-7 48-16v-17z" fill="#bcd6ff"/><ellipse cx="100" cy="${y}" rx="48" ry="16" fill="#fff"/><circle cx="68" cy="${y + 20}" r="4" fill="${light}"/><path d="M82 ${y + 24}q18 4 38 1" stroke="#1457e0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".45"/>`

export const badges = {
  backend: {
    colour: '#1457e0',
    strap: '#0d43b8',
    art: art(disk(90, '#ffc53d') + disk(61, '#4fd39a') + disk(32, '#ffc53d')),
  },
  design: {
    colour: '#f39583',
    strap: '#e0705c',
    art: art(
      `<path d="M34 98C48 34 88 22 104 54s44 38 62-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
      <path d="M34 98L62 36M166 36L144 98" stroke="#a83a28" stroke-width="3" stroke-linecap="round"/>
      <g fill="#a83a28"><circle cx="62" cy="36" r="6"/><circle cx="144" cy="98" r="6"/></g>
      <g fill="#fff" stroke="#a83a28" stroke-width="4"><rect x="25" y="89" width="18" height="18" rx="4"/><rect x="157" y="27" width="18" height="18" rx="4"/></g>
      <g transform="translate(104 56) rotate(38)"><path d="M0 0L-15 30Q-17 38-11 42H11Q17 38 15 30Z" fill="#fff"/><path d="M0 2V24" stroke="#a83a28" stroke-width="3"/><circle cy="27" r="4.500" fill="#a83a28"/><rect x="-12" y="45" width="24" height="24" rx="6" fill="#ffd467"/></g>`,
    ),
  },
  frontend: {
    colour: '#ffc84d',
    strap: '#f0a41f',
    art: art(
      `<rect x="33" y="24" width="134" height="94" rx="13" fill="#d98d10" opacity=".35"/><rect x="33" y="17" width="134" height="94" rx="13" fill="#fff"/>
      <path d="M33 37V30Q33 17 46 17H154Q167 17 167 30V37Z" fill="#1457e0"/><g fill="#fff"><circle cx="47" cy="27" r="3.500"/><circle cx="59" cy="27" r="3.500"/><circle cx="71" cy="27" r="3.500"/></g>
      <rect x="45" y="48" width="50" height="51" rx="8" fill="#8fc4ff"/><path d="M45 88L61 71L74 83L83 75L95 86V91Q95 99 87 99H53Q45 99 45 91Z" fill="#1457e0"/><circle cx="81" cy="61" r="6" fill="#ffc53d"/>
      <path d="M108 54H153M108 67H143" stroke="#c3d5ee" stroke-width="7" stroke-linecap="round"/><rect x="104" y="81" width="38" height="17" rx="8.500" fill="#f0705c"/>`,
    ),
  },
  english: {
    colour: '#8ed2ff',
    strap: '#4aa9ea',
    art: art(
      `<path d="M98 47H156Q172 47 172 63V84Q172 100 156 100H152L154 116L134 100H98Q82 100 82 84V63Q82 47 98 47Z" fill="#1457e0"/>
      <path d="M44 16H108Q124 16 124 32V56Q124 72 108 72H66L46 89L49 72H44Q28 72 28 56V32Q28 16 44 16Z" fill="#fff"/>
      <text x="76" y="56" font-size="33" fill="#0d1f3f">B2</text><g fill="#fff"><circle cx="124" cy="86" r="4.500"/><circle cx="139" cy="86" r="4.500"/><circle cx="154" cy="86" r="4.500"/></g>`,
    ),
  },
  teaching: {
    colour: '#58b884',
    strap: '#33935f',
    art: art(
      `<path d="M62 60V88Q62 104 100 104T138 88V60Z" fill="#0d2a66"/><path d="M100 20L176 53L100 86L24 53Z" fill="#17408f"/><path d="M100 20L176 53L100 57L24 53Z" fill="#2458b8"/>
      <path d="M100 53L158 64V92" fill="none" stroke="#ffc53d" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M150 92H166L169 114H147Z" fill="#ffc53d"/><ellipse cx="100" cy="53" rx="7" ry="4" fill="#ffc53d"/>`,
    ),
  },
}
