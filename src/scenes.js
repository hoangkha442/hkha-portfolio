// Small moving diagrams of what each job was about. Pulses are dashes that run along the wires (sections.css).
const wire = (d, delay = 0, back = false) =>
  `<path class="wire" d="${d}"/><path class="pulse${back ? ' back' : ''}" pathLength="100" d="${d}" style="animation-delay:${-delay}s"/>`
const node = (x, y, w, h, text, extra = '') =>
  `<g class="node ${extra}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><text x="${x + w / 2}" y="${y + h / 2 + 7}">${text}</text></g>`
const screen = (x, y, w, h, inside) =>
  `<g class="screen" transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="9"/><path d="M0 16H${w}"/><circle cx="10" cy="8" r="2.4"/><circle cx="18" cy="8" r="2.4"/>${inside}</g>`
const draw = (inside) => `<svg viewBox="0 0 520 320">${inside}</svg>`

const seats = [0, 1].flatMap((row) =>
  Array.from({ length: 8 - row }, (_, i) => {
    const x = 78 + row * 26 + i * 52,
      y = 262 + row * 34
    return `<g class="seat" style="animation-delay:${((i * 7 + row * 3) % 8) * 0.45}s"><circle cx="${x}" cy="${y}" r="10"/><path d="M${x - 19} ${y + 34}q0-20 19-20t19 20z"/></g>`
  }),
)

export const scenes = {
  // One sign-in opens every internal system. One of them is the live monitor.
  sso: draw(
    `${wire('M96 160H178', 0)}
    ${[34, 118, 202, 286].map((y, i) => wire(`M292 160H322Q340 160 340 ${y < 160 ? 142 : 178}V${y < 160 ? y + 18 : y - 18}Q340 ${y} 358 ${y}H384`, 0.5 + i * 0.35)).join('')}
    <g class="person"><circle cx="62" cy="142" r="17"/><path d="M28 196q0-34 34-34t34 34z"/></g>
    ${node(178, 122, 114, 76, 'Keycloak', 'hot')}
    ${[34, 118, 202, 286]
      .map((y, i) =>
        screen(
          384,
          y - 32,
          112,
          64,
          i === 1
            ? '<path class="live" pathLength="100" d="M8 50L22 42L32 47L44 29L56 39L68 24L80 34L92 21L104 27"/>'
            : `<path class="text" d="M10 28H${62 + i * 9}M10 39H${84 - i * 8}M10 50H${48 + i * 11}"/>`,
        ),
      )
      .join('')}`,
  ),
  // Some of the courses around one lecturer
  courses: draw(
    `${wire('M208 132Q150 132 150 92', 0)}${wire('M312 132Q370 132 370 92', 0.6)}${wire('M208 188Q150 188 150 228', 1.2)}${wire('M312 188Q370 188 370 228', 1.8)}
    <circle class="ring" cx="260" cy="160" r="62"/><g class="person"><circle cx="260" cy="140" r="17"/><path d="M226 194q0-34 34-34t34 34z"/></g>
    ${node(40, 30, 176, 62, 'IT')}${node(304, 30, 176, 62, 'HTML')}${node(40, 228, 176, 62, 'SQL')}${node(304, 228, 176, 62, 'Office')}`,
  ),
  // An exam paper being ticked off, and the certificate it leads to
  exam: draw(
    `${screen(56, 40, 214, 240, [66, 112, 158, 204].map((y, i) => `<rect class="box" x="22" y="${y - 13}" width="26" height="26" rx="7"/><path class="text" d="M64 ${y}H${[178, 150, 186, 136][i]}"/><path class="tick" pathLength="100" style="animation-delay:${i * 0.5}s" d="M28 ${y}L34 ${y + 6}L43 ${y - 6}"/>`).join(''))}
    ${wire('M270 160H322', 0)}
    <g class="node hot"><path class="ribbon" d="M362 196L346 276L394 250L442 276L426 196Z"/><circle class="medal" cx="394" cy="150" r="70"/><circle class="inner" cx="394" cy="150" r="55"/><text x="394" y="159">MOS</text></g>`,
  ),
  // A document and a sheet with a chart on a large screen
  office: draw(
    `<rect class="board" x="70" y="18" width="380" height="232" rx="18"/><path class="stand" d="M230 250H290L300 284H220Z"/><path class="wire" d="M184 288H336"/>
    ${screen(92, 42, 150, 184, '<path class="text" d="M16 38H92M16 60H134M16 78H128M16 96H134M16 114H84M16 142H134M16 160H110"/>')}
    ${screen(258, 42, 170, 184, '<path class="grid" d="M0 42H170M0 68H170M0 94H170M42 16V94M85 16V94M128 16V94"/><path class="columns" d="M28 170V142M62 170V122M96 170V134M130 170V108"/><path class="live" pathLength="100" d="M28 128L62 108L96 120L130 100"/>')}`,
  ),
  // The MERN stack on the board, and a class in front of it.
  class: draw(
    `<rect class="board" x="42" y="14" width="436" height="206" rx="18"/>
    ${wire('M166 74H354', 0)}${wire('M416 98V136', 0.7)}${wire('M354 162H166', 1.3)}${wire('M104 136V98', 1.9)}
    ${node(62, 48, 116, 50, 'React')}${node(342, 48, 116, 50, 'Express')}${node(342, 136, 116, 50, 'Node.js')}${node(62, 136, 116, 50, 'MongoDB')}
    ${seats.join('')}`,
  ),
  // A learner's request travels through the services inside the container and back.
  platform: draw(
    `<rect class="crate" x="176" y="34" width="328" height="252" rx="20"/><path class="ribs" d="M206 34V54M236 34V54M266 34V54M296 34V54M326 34V54M356 34V54M386 34V54M416 34V54M446 34V54M476 34V54"/><text class="crate-name" x="340" y="272">Docker</text>
    ${wire('M136 112H204', 0)}${wire('M306 112H372', 0.5)}${wire('M424 136V176', 1)}
    ${wire('M372 200H170Q152 200 152 182V150Q152 136 136 136', 1.6)}
    ${screen(14, 78, 122, 92, '<path class="text" d="M12 32H70M12 52H96M12 72H56"/><path class="bar" d="M12 40H108M12 60H108M12 80H108"/><path class="bar done" pathLength="100" d="M12 40H98"/><path class="bar done" pathLength="100" d="M12 60H66"/><path class="bar done" pathLength="100" d="M12 80H84"/>')}
    ${node(204, 86, 102, 52, 'Vite')}${node(372, 86, 104, 52, 'NestJS', 'hot')}
    <g class="node"><path d="M372 188q0-12 52-12t52 12v32q0 12-52 12t-52-12z"/><path class="rim" d="M372 188q0 12 52 12t52-12"/><text x="424" y="220">MySQL</text></g>`,
  ),
}
