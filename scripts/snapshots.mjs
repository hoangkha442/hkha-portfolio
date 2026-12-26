// Generate static alternatives on a machine with Chrome and WebGL.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'

const server = await createServer({
  server: { host: '127.0.0.1', port: 5193, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  // Project covers are drawn as SVG and shipped as WebP, which is cheaper to paint while scrolling.
  const studio = await browser.newPage()
  for (const file of (await readdir('public/projects')).filter((name) => name.endsWith('.svg'))) {
    const svg = await readFile('public/projects/' + file, 'base64')
    const data = await studio.evaluate(async (encoded) => {
      const image = new Image(1600, 900)
      image.src = 'data:image/svg+xml;base64,' + encoded
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = 900
      canvas.getContext('2d').drawImage(image, 0, 0, 1600, 900)
      return canvas.toDataURL('image/webp', 0.92).split(',')[1]
    }, svg)
    await writeFile('public/projects/' + file.replace('.svg', '.webp'), Buffer.from(data, 'base64'))
  }
  await studio.close()
  await mkdir('public/fallback', { recursive: true })
  const sizes = [
    [1440, 900, ''],
    [390, 844, '-mobile'],
  ]
  const shoot = async ([width, height, suffix]) => {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: suffix ? 2 : 1,
      reducedMotion: 'reduce',
    })
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
    await page.waitForFunction(
      () => !document.querySelector('.loader') && document.querySelector('#webgl')?.width > 300,
    )
    await page.addStyleTag({
      content: 'header, main, footer, .readout, .sleep {opacity:0 !important}',
    })
    for (const [name, y] of [
      ['room', 0],
      ['lab', 3.3 * height],
      ['contact', await page.locator('.contact').evaluate((e) => e.offsetTop)],
    ]) {
      await page.evaluate((y) => scrollTo(0, y), y)
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      const png = await page.screenshot()
      const data = await page.evaluate(async (encoded) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + encoded
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        canvas.getContext('2d').drawImage(image, 0, 0)
        return canvas.toDataURL('image/webp', 0.94).split(',')[1]
      }, png.toString('base64'))
      const path = 'public/fallback/' + name + suffix + '.webp'
      await writeFile(path, Buffer.from(data, 'base64'))
      console.log(path)
    }
    await page.close()
  }
  await Promise.all(sizes.map(shoot))
} finally {
  await browser.close()
  await server.close()
}
