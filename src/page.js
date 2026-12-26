import { content } from './profile'
import { scenes } from './scenes'
import { badges } from './badges'
import {
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  AtSign,
  MapPin,
  Download,
  Github,
  Mail,
  Menu,
  Phone,
  X,
  GraduationCap,
  CodeXml,
  Database,
  Languages,
  ScanEye,
  ShieldCheck,
  PanelsTopLeft,
  PenTool,
  Music,
  BriefcaseBusiness,
  Volume2,
  VolumeX,
  createElement,
} from 'lucide'

const icons = {
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  AtSign,
  MapPin,
  Download,
  Github,
  Mail,
  Menu,
  Phone,
  X,
  GraduationCap,
  CodeXml,
  Database,
  Languages,
  ScanEye,
  ShieldCheck,
  PanelsTopLeft,
  PenTool,
  Music,
  BriefcaseBusiness,
  Volume2,
  VolumeX,
}
const icon = (name, size = 20) =>
  createElement(icons[name], {
    'aria-hidden': 'true',
    width: size,
    height: size,
    'stroke-width': 2.15,
  }).outerHTML
const brand = '<span class="logo">&lt;KHA<span>/</span>&gt;</span>'
const bars = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
const tags = (arr) =>
  '<div class="tags">' + arr.map((word) => `<span>${word}</span>`).join('') + '</div>'
const heading = (title) => `<div class="heading"><h2><span>${title}</span></h2></div>`
// An interactive piece (filled in by demos.js), or the cover picture.
const showpiece = (project) =>
  project.demo
    ? `<div class="demo" data-demo="${project.demo}" data-live></div>`
    : `<div class="demo cover"><img src="${project.cover}" alt="" loading="lazy" decoding="async"></div>`
// The outline of a skyline: low in the middle, where the hologram stands, and rising to both sides.
const skyline = (layer) => {
  const columns = 24,
    points = ['0% 100%']
  for (let i = 0; i < columns; i++) {
    const side = Math.abs((i + 0.5) / columns - 0.5) * 2,
      chance = Math.abs(Math.sin((i + 1) * 12.99) * 43758.5) % 1,
      top = 100 - (26 + 44 * side + 30 * chance) * (1 - layer * 0.25)
    points.push(`${((i / columns) * 100).toFixed(2)}% ${top.toFixed(1)}%`, `${(((i + 1) / columns) * 100).toFixed(2)}% ${top.toFixed(1)}%`)
  }
  return `clip-path:polygon(${points.join(',')},100% 100%)`
}
// How many sixths of a row each tile takes, so that a layer of the tower is always filled.
const tiles = { 1: [6], 4: [3, 3, 3, 3], 5: [3, 3, 2, 2, 2], 6: [3, 3, 3, 3, 3, 3], 7: [2, 2, 2, 3, 3, 3, 3], 8: [3, 3, 2, 2, 2, 2, 2, 2] }
// One group of jobs under a line of time
const jobs = (name, mark, list, city) => `<div class="job-group${list.length > 3 ? ' compact' : ''}"><h3 class="group-name">${icon(mark, 24)}<span>${name}</span>${city ? `<small>${city}</small>` : ''}</h3>
          <ol class="jobs" style="--count:${list.length}">${list
            .map(
              (job) => `
            <li class="job${job.now ? ' now' : ''}">
              <div class="when"><b>${job.dates}</b></div>
              <div class="job-card">
                <div class="scene" aria-hidden="true">${scenes[job.scene] ?? ''}</div>
                <div class="job-text"><h4>${job.title}</h4><strong>${job.org}</strong>
                ${job.details.length > 1 ? `<ul>${job.details.map((s) => `<li>${s}</li>`).join('')}</ul>` : `<p>${job.details[0]}</p>`}${tags(job.tags)}</div>
              </div>
            </li>`,
            )
            .join('')}</ol></div>`
const external = (url, label) =>
  url
    ? `<a class="action" href="${url}" target="_blank" rel="noopener noreferrer">${label}${icon('ArrowUpRight')}</a>`
    : ''

function page(lang) {
  const { profile: p, skills, teaching, industry, projects, degree, certificates, ui } = content(lang)
  const fullName = p.firstLine + ' ' + p.secondLine,
    mail = 'mailto:' + p.email,
    phone = 'tel:' + p.phone.replaceAll(' ', '')
  return `
  <a class="skip" href="#skills">${ui.skip}</a>
  <header>
    <a class="home" href="#home" aria-label="${fullName}, ${ui.top}">${brand}</a>
    <nav id="nav" aria-label="${ui.sections}"><i class="pill" aria-hidden="true"></i>
      ${Object.entries(ui.menu).map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}
    </nav>
    <div class="tools">
      <button class="sound" data-music aria-pressed="false" aria-label="${ui.music}">${bars}<span class="tip" aria-hidden="true"><b>${ui.musicOn}</b><b>${ui.musicOff}</b></span></button>
      <div class="lang" role="group" aria-label="${ui.language}">
        <button data-lang="en" lang="en" aria-label="EN, English">EN</button><button data-lang="vi" lang="vi" aria-label="VI, Tiếng Việt">VI</button>
      </div>
      <a href="${mail}" class="action reach">${ui.reach}</a>
    </div>
    <button class="menu" aria-label="${ui.navigation}" aria-expanded="false" aria-controls="nav">${icon('Menu', 24)}</button>
  </header>
  <div class="stage" aria-hidden="true">
    <div class="backdrop"></div>
    <div class="room"></div>
    <canvas id="webgl"></canvas>
    <div class="sleep">z <b>Z</b></div>
    <div class="readout">000</div>
  </div>
  <main>
    <div class="rail" aria-hidden="true"><i></i><b></b>${['skills', 'experience', 'projects', 'education', 'contact']
      .map((id, i) => `<a href="#${id}" tabindex="-1" style="--at:${i / 4}"><span>${ui.menu[id]}</span></a>`)
      .join('')}</div>
    <div class="story" id="home">
      <section class="hero" aria-label="${ui.introduction}">
        <div class="hero-content">
          <div class="name"><h1><span class="row"><span>${p.firstLine}</span></span> <span class="row"><span>${p.secondLine}</span></span></h1><span class="label">${p.role}</span></div>
        </div>
        <button class="me"><span>${icon('BriefcaseBusiness', 15)}<b>${ui.leave}</b></span></button>
        <button class="speaker" data-music aria-pressed="false" aria-label="${ui.music}">
          <span>${icon('Music', 15)}<b>${ui.play}</b><b>${ui.pause}</b></span>
        </button>
        ${[0, 1].map((i) => `<button class="note" data-note="${i}" aria-label="${ui.note}"></button>`).join('')}
      </section>
      <section class="about" id="about" aria-label="${ui.menu.about}">
        <div class="hud">
          <div class="panel identity"><h2>${fullName}</h2><span>${icon('MapPin', 15)}${p.city}</span></div>
          <div class="panel bio"><p>${p.intro}</p></div>
          <div class="panel core"><h3>${ui.core}</h3><ul>${p.core.map((s, i) => `<li style="--i:${i}">${s}</li>`).join('')}</ul></div>
          <div class="progress"><i></i><span></span></div>
        </div>
      </section>
    </div>
    <div class="content">
      <div class="bridge" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<i style="${skyline(k)}"></i>`).join('')}</div>
      <i class="dome hem" aria-hidden="true"></i>
      <section id="skills" class="section">
        <div class="container opening">
          <div class="stats">${p.stats.map(([n, s]) => `<div><b>${n}</b>${s}</div>`).join('')}</div>
          ${heading(ui.stack)}
          <p class="lead">${ui.lead} ${p.bio}</p>
        </div>
        <div class="stack" style="--count:${skills.length}">
          <div class="stack-view container">
            <ol class="layers">${skills
              .map(
                ([name, i, list], k) => `
              <li><button data-layer="${k}" aria-pressed="${k === 0}">${icon(i, 22)}<span>${name}<span class="fold"><small>${list.split(', ').join(' · ')}</small></span></span></button></li>`,
              )
              .join('')}</ol>
            <div class="tower" aria-hidden="true"><div class="tilt">
              ${skills
                .map(([, , list], k) => {
                  const words = list.split(', ')
                  return `<div class="slab" style="--level:${skills.length - 1 - k}">${words.map((word, i) => `<span style="--span:${tiles[words.length]?.[i] ?? 2}">${word}</span>`).join('')}</div>`
                })
                .join('')}
            </div></div>
          </div>
        </div>
      </section>
      <section id="experience" class="section">
        <div class="container">
          ${heading(ui.work)}
          ${jobs(ui.teaching, 'GraduationCap', teaching)}
          ${jobs(ui.industry, 'CodeXml', industry, ui.city)}
        </div>
      </section>
      <section id="projects" class="section">
        <div class="container">
          ${heading(ui.menu.projects)}
          <div class="projects">${projects
            .map(
              (project, i) => `
            <article class="project" style="--theme:${project.color};--i:${i}">
              ${showpiece(project)}
              <div class="project-text"><span class="meta">${project.category}</span><h3>${project.title}</h3><p>${project.description}</p>${tags(project.tags)}
                ${
                  project.ready
                    ? `<a class="action card" href="#project/${project.id}"><span>${ui.details}</span>${icon('ArrowUpRight', 20)}</a>`
                    : `<button class="action card" data-soon><span>${ui.details}</span>${icon('ArrowUpRight', 20)}<span class="soon" role="status" data-text="${ui.soon}"></span></button>`
                }</div>
            </article>`,
            )
            .join('')}
          </div>
        </div>
      </section>
      <section id="education" class="section">
        <div class="container">
          <div class="study-now">
            <div>${heading(ui.background)}
              <div class="degree"><span class="meta">${icon('GraduationCap', 24)} <span>HCMUTE · ${degree.status}</span></span>
              <h3>${degree.title}</h3><strong>${degree.org}</strong><p>${degree.focus}</p></div></div>
            <div class="globe" aria-hidden="true"><canvas></canvas>${degree.areas.map((area) => `<span>${area}</span>`).join('')}</div>
          </div>
          <h3 class="certs-title">${ui.certifications}</h3>
          <ul class="certs">${certificates
            .map(([name, org, date, mark], i) => {
              const { colour, strap, art } = badges[mark]
              return `
            <li class="badge" style="--colour:${colour};--strap:${strap};--drop:${[64, 88, 58, 96, 72][i % 5]}px">
              <div class="badge-card"><div class="art" aria-hidden="true">${art}</div><b>${name}</b><span>${org}</span><time>${date}</time></div></li>`
            })
            .join('')}</ul>
        </div>
      </section>
    </div>
    <section class="contact" id="contact">
      <div class="contact-body">
        <h2>${ui.invite}</h2>
        <p>${ui.open}</p>
        <div class="socials">
          <a href="${mail}" aria-label="${ui.email}">${icon('Mail', 23)}</a>
          <a href="${phone}" aria-label="${ui.call} ${p.phone}">${icon('Phone', 22)}</a>
          ${p.github ? `<a href="${p.github}" aria-label="GitHub" target="_blank" rel="noopener noreferrer">${icon('Github', 23)}</a>` : ''}
        </div>
        <a class="cv" href="${p.cv}" download>${icon('Download', 18)}${ui.cv}</a>
        <address><a href="${mail}">${p.email}</a><a href="${phone}">${p.phone}</a><span>${p.location}</span></address>
      </div>
    </section>
  </main>
  <footer><a href="#home">${brand}</a><a href="#home" class="up" aria-label="${ui.top}">${icon('ArrowUp', 24)}</a>
    <div class="about-site"><button class="hush" data-sounds aria-pressed="true">${icon('Volume2', 18)}${icon('VolumeX', 18)}<span>${ui.sounds}</span></button>
    <small>© ${new Date().getFullYear()} ${fullName} · ${ui.footer}</small></div></footer>
  <div class="curtain" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path /></svg><b></b></div>
  <dialog aria-labelledby="project-title" data-lenis-prevent></dialog>
  <div class="loader" aria-hidden="true">${brand}</div>
`
}
export function mount(lang) {
  document.querySelector('#app').innerHTML = page(lang)
}
// Changes the words and leaves the elements alone, so open panels, focus and motion carry on.
export function translate(lang) {
  const next = document.createElement('div')
  next.innerHTML = page(lang)
  const copy = (to, from) => {
    if (to.nodeType === Node.ELEMENT_NODE && to.hasAttribute('data-live')) return
    if (to.nodeType === Node.TEXT_NODE) {
      if (to.data !== from.data) to.data = from.data
      return
    }
    const label = from.getAttribute('aria-label')
    if (label) to.setAttribute('aria-label', label)
    if (from.dataset?.text) to.dataset.text = from.dataset.text
    from.childNodes.forEach((child, i) => to.childNodes[i] && copy(to.childNodes[i], child))
  }
  for (const part of ['.skip', 'header', 'main', 'footer'])
    copy(document.querySelector(part), next.querySelector(part))
}

export function projectPage(dialog, id, lang) {
  const { profile, projects, ui } = content(lang)
  const open = projects.filter((project) => project.ready),
    i = open.findIndex((project) => project.id === id)
  if (i < 0) return false
  const project = open[i],
    next = open[(i + 1) % open.length]
  dialog.style.setProperty('--theme', project.color)
  dialog.innerHTML = `<div class="project-head">
    <button class="back" aria-label="${ui.back}" autofocus>${icon('ArrowLeft', 23)}</button>
    <a class="action" href="mailto:${profile.email}">${ui.reach}</a></div>
    <article class="container">
      <div class="summary">
        <div><span class="meta">${project.category}</span><h2 id="project-title">${project.title}</h2>${tags(project.tags)}</div>
        <div><p>${project.description}</p><div class="actions">${external(project.link, ui.live)}${external(project.github, ui.source)}</div></div>
      </div>
      ${showpiece(project)}
      <div class="study">${project.details.map(([t, d]) => `<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
      ${next === project ? '' : `<a class="next" href="#project/${next.id}"><span>${ui.next}</span><h3>${next.title} ${icon('ArrowRight', 26)}</h3></a>`}
    </article>`
  return true
}
