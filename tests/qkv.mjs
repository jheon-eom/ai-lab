import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-qkv-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { project, qkvFile } = await vite.ssrLoadModule('/src/journey/qkvData.ts')
  for (const topic of [0, 1])
    for (const negative of [true, false])
      for (const fault of [0, 1, 2]) {
        const run = project(topic, negative, fault)
        assert.equal(run.best, 2 + (fault === 1 ? 1 - topic : topic))
        assert.equal(run.value, fault === 2 ? 0 : run.best === 2 && negative ? -1 : 1)
        const file = qkvFile(run, topic)
        assert.equal(file.lines.length, 11)
        assert(file.lines.every((l) => l.text && l.meaning && l.example))
        assert.equal(file.lines.at(-1).example, run.best + ' ' + run.value)
      }
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [375, 760, 1360]) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    const p = await context.newPage()
    p.setDefaultTimeout(5000)
    await p.route('https://**', (route) => route.abort())
    const base = process.env.BASE ?? 'http://127.0.0.1:5183'
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    const see = (text) => p.getByText(text, { exact: false }).first().waitFor()
    const audit = async () => {
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (width === 760) {
        const report = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        )
      }
    }
    await p.goto(base + '/#lab/qkv')
    await click('최초 원인은?')
    await click('원인 행과 질문이 맞는다')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await click('K 두 열 교환')
    await see('다른 항목을 참조했습니다')
    await audit()
    await next()
    await click('V 연결 제거')
    await see('값이 없어 보류합니다')
    await audit()
    await click('정상 투영')
    await click('증빙 있음')
    assert.equal(await p.locator('.j-shell .j-output').innerText(), '2 1')
    await next()
    await click('최초 원인은?')
    await see('원인 회수 유지')
    await click('최종 증상은?')
    await see('원인 회수 악화')
    await click('자동 보고 보류 · 원문 인계')
    await click('실제 배포 기록 요청')
    await see('인계가 적절합니다')
    await audit()
    await p.locator('summary').filter({ hasText: '질문 기록' }).click()
    await click('Q·K·V만 다시 시작')
    await see('최초 원인은?')
    await p.goto(base + '/#lab/rnn')
    await p.locator('input[name=range]').nth(1).check()
    await p.locator('input[name=forecast]').nth(1).check()
    await p.locator('form .mission-next').click()
    await p.locator('input[name=cause]').first().check()
    await p.locator('form .mission-next').click()
    await see('마지막 두 단어가 같아도')
    await p.goto(base + '/#lab/qkv')
    await click('최초 원인은?')
    await see('일치하는 근거 없음')
    await click('원인 행이 빠졌다')
    await p.goto(base + '/#lab/qkv-check')
    await click('최초 원인은?')
    await see('빠진 1행은 복구할 수 없습니다')
    await click('첫 질문 유지')
    await see('자동 보고를 멈추세요')
    await context.close()
    console.log(width, 'QKV OK')
  }
} finally {
  await browser.close()
}
