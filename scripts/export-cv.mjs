import { chromium } from 'playwright-core'
import { content } from '../src/profile.js'

// The CV is in English.
const { profile: p, experience, projects, degree, certificates, skills } = content('en')

const chrome = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  headless: true,
})
try {
  const page = await chrome.newPage({ viewport: { width: 794, height: 1123 } })
  const name = p.firstLine + ' ' + p.secondLine
  await page.setContent(`<!DOCTYPE html><html lang="en"><meta charset="utf-8">
  <title>${name} — CV</title>
  <style>
    @page{size:A4;margin:0}
    *{margin:0;box-sizing:border-box}
    body{font:10pt/1.34 Arial,sans-serif;color:#252e40;padding:12mm 15mm 10mm;-webkit-print-color-adjust:exact}
    header{display:flex;justify-content:space-between;align-items:center;border-top:5px solid #263c74;padding-top:14px}
    h1{font:700 29pt/1.15 Arial;letter-spacing:-1.5px;color:#142953}
    header b{font-size:12.5pt;color:#304c87}
    address{text-align:right;font-size:9.5pt;font-style:normal}
    a{color:inherit;text-decoration:none}
    h2{margin:15px 0 6px;padding-bottom:4px;border-bottom:1px solid #c7cede;letter-spacing:.08em;text-transform:uppercase;font-size:10.3pt;color:#28518d}
    h3{font-size:10.5pt;display:flex;justify-content:space-between;margin-top:8px;align-items:baseline;color:#172641}
    time{color:#4b566b;font-size:9pt;font-weight:500}
    p{margin:3px 0 0}
    .intro{margin-top:12px}
    ul{padding-left:16px}
    li{margin-top:3px}
    .lines{display:grid;grid-template-columns:148px 1fr;gap:3px;padding-top:2px}
    .certs{font-size:9.5pt;columns:2;column-gap:20px}
    .certs p{break-inside:avoid;margin:0 0 4px}
    .certs span{color:#536381}
  </style>
  <header><div><h1>${name}</h1><b>${p.role}</b></div>
  <address>${p.city}<br><a href="mailto:${p.email}">${p.email}</a><br>${p.phone}
  ${p.github ? `<br><a href="${p.github}">${p.github}</a>` : ''}</address></header>
  <p class="intro">${p.intro} My MSc research focuses on NLP and computer vision.</p>
  <h2>Experience</h2>
  ${[...experience]
    .sort((a, b) => a.type.localeCompare(b.type))
    .map(
      (job) => `
    <h3>${job.title} · ${job.org}<time>${job.dates}</time></h3>
    <ul>${job.details.map((d) => `<li>${d}</li>`).join('')}</ul>`,
    )
    .join('')}
  <h2>Skills</h2>
  <div class="lines">${skills
    .slice(0, 5)
    .map(([name, , content]) => `<b>${name}</b><span>${content}</span>`)
    .join('')}</div>
  <h2>Selected projects</h2>
  ${projects
    .map(
      (project, i) =>
        `<h3>${project.title}<time>${project.category}</time></h3><p>${
          [
            'Combined PhoBERT for Vietnamese and DistilBERT for English in a unified text preprocessing and evaluation pipeline using Python and PyTorch.',
            'Built real-time student progress tracking for Van Lang University advisors with GPA risk alerts, role-based access control, Prisma and MySQL.',
            'Used SURF keypoint matching and OpenCV to stitch overlapping photographs into an interactive panoramic tour.',
          ][i]
        }</p>`,
    )
    .join('')}
  <h2>Education</h2>
  <h3>${degree.title}<time>${degree.status}</time></h3>
  <p>${degree.org} (HCMUTE)</p>
  <h2>Certifications</h2>
  <div class="certs">${certificates.map(([n, org, date]) => `<p><b>${n}</b><br><span>${org} · ${date}</span></p>`).join('')}</div></html>`)
  const height = await page.evaluate(() => document.body.getBoundingClientRect().height)
  if (height > 1122)
    throw new Error(
      'CV exceeds one page (' + height + ' px). Shorten the text or adjust the print layout.',
    )
  const path = 'public' + p.cv
  await page.pdf({
    path,
    format: 'A4',
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  })
  console.log(path, height)
} finally {
  await chrome.close()
}
