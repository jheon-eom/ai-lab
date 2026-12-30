import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.ux-check',
  optimizeDeps: { noDiscovery: true },
})
const { routes } = await vite.ssrLoadModule('/src/journey/routes.ts')
await vite.close()
const browser = await chromium.launch()
try {
  for (const width of [320, 375, 768, 1024, 1360]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 800 },
      reducedMotion: 'reduce',
      hasTouch: width <= 768,
    })
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(4500)
    await p.route('https://**', (r) => r.abort())
    const go = async (r) => {
      await p.goto(base + '/#lab/' + r)
      await p.waitForFunction(
        (r) =>
          location.hash === '#lab/' + r &&
          document.querySelector('main h1') &&
          document.querySelectorAll('header > button.j-book').length === 3 &&
          !document.body.innerText.includes('불러오는 중'),
        r,
      )
    }
    const spot = (name) => p.locator('[data-spot="' + name + '"]')
    const dialog = p.getByRole('dialog')
    const button = (name) => p.getByRole('button', { name, exact: true })
    let longPages = 0
    for (const route of routes) {
      await go(route)
      const issues = await p.evaluate(() => {
        const q = (s) => document.querySelector(s)
        const box = (s) => q(s)?.getBoundingClientRect()
        const result = []
        const root = document.documentElement
        if (root.scrollWidth > innerWidth) result.push('viewport')
        const controls = [...document.querySelectorAll('.journey > header > :is(a,button)')]
        if (controls.some((el) => el.getBoundingClientRect().bottom > box('.journey > header').bottom + 1))
          result.push('header')
        const phase = box('.j-phases [aria-current]')
        if (phase) {
          const range = document.createRange()
          range.selectNodeContents(q('.j-flag'))
          if (
            [...range.getClientRects()].some(
              (rect) => rect.bottom > phase.top && rect.top < phase.bottom && rect.right > phase.left,
            )
          )
            result.push('phase collision')
        }
        for (const el of document.querySelectorAll(
          'main .j-output,main .j-editor,main .j-shell,main .j-source-line,main .j-jumps,main .j-choices,main .j-controls,main .j-ide',
        )) {
          if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
            result.push(el.className + ' overflow')
        }
        if (innerWidth <= 768) {
          for (const el of document.querySelectorAll(
            'main button,main summary,main a,.journey > header > :is(button,a)',
          )) {
            if (el.getClientRects().length && el.offsetHeight < 40)
              result.push('small ' + el.className + ' ' + el.offsetHeight)
          }
        }
        return result
      })
      assert.deepEqual(issues, [], width + ' ' + route + ' ' + issues.join(','))
      if (await spot('output').count()) longPages++
    }
    assert(longPages > 10)
    for (const [route, sections] of [
      ['bpe-code', ['code', 'output', 'end', 'top']],
      ['serve-trace', ['trace', 'code', 'decide', 'top']],
    ]) {
      await go(route)
      const url = p.url()
      for (const dest of sections) {
        await spot(dest).press('Enter')
        assert.equal(p.url(), url)
        const visible = await p.evaluate((dest) => {
          if (dest === 'top') return scrollY === 0 && document.activeElement.tagName === 'H1'
          const rect = document.activeElement.getBoundingClientRect()
          const sticky = document.querySelector('.j-task-heading').getBoundingClientRect()
          return (
            !document.activeElement.closest('.j-jumps') &&
            rect.top >= sticky.bottom - 2 &&
            rect.top < innerHeight
          )
        }, dest)
        assert(visible, width + ' ' + route + ' ' + dest)
      }
    }
    await go('bpe-code')
    await spot('output').click()
    const before = await p.evaluate(() => window.scrollY)
    assert(before > 0)
    for (const [label, short, selector] of [
      ['이론 학습', '이해 확인', '.study-check h3'],
      ['원리 참고서', '계산 예시', '.study-calculator summary'],
      ['원리 참고서', '핵심 용어', '.study-terms h3'],
      ['실무 활용', '요청서', '.field-template summary'],
    ]) {
      await button(label).click()
      await dialog.getByRole('button', { name: short }).press('Enter')
      assert(
        await dialog
          .locator(selector)
          .evaluate(
            (el) =>
              el === document.activeElement &&
              el.getBoundingClientRect().top >=
                el.closest('dialog').querySelector('.j-row').getBoundingClientRect().bottom - 1,
          ),
      )
      if (short === '이해 확인')
        assert.equal(await dialog.locator('.study-check details').getAttribute('open'), null)
      await p.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert(await button(label).evaluate((el) => el === document.activeElement))
      assert(Math.abs(before - (await p.evaluate(() => scrollY))) < 3)
    }
    await go('bpe-check')
    await button('실무 활용').click()
    await dialog.getByRole('button', { name: '비용 비교' }).click()
    await p.keyboard.press('Escape')
    await go('start')
    const progress = p.locator('.j-submit small')
    assert.match(await progress.innerText(), /1 \/ 3/)
    await p.locator('[name=strategy]').nth(2).check()
    assert.match(await progress.innerText(), /1 \/ 2/)
    await p.locator('[name=expect]').last().check()
    assert.match(await progress.innerText(), /2 \/ 2/)
    await p.getByRole('link', { name: '전체 개발 로드맵' }).click()
    await button('전체 목차').click()
    const search = p.getByRole('searchbox')
    for (const [text, match] of [
      ['실습 2', '두 토큰의 문맥'],
      ['23번', '시퀀스와 배치'],
      ['스트리밍', '스트리밍'],
      ['주문 1만 건', '순매출'],
    ]) {
      await search.fill(text)
      await p.locator('.rm-match').filter({ hasText: match }).first().waitFor()
    }
    await search.fill('실습 23')
    await search.press('Enter')
    await p.locator('.rm-lesson[href="#lab/sequence"]').waitFor()
    await p.keyboard.press('Escape')
    assert.match(await progress.innerText(), /2 \/ 2/)
    assert.deepEqual(errors, [])
    console.log(width, routes.length, 'screens OK')
    await ctx.close()
  }
} finally {
  await browser.close()
}
