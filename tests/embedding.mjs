import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-embedding-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { embed, memos, embeddingFile, evaluate, table } = await vite.ssrLoadModule(
    '/src/journey/embeddingData.ts',
  )
  for (const v of [0, 1]) {
    for (const i of memos.keys()) {
      const r = embed(i, v)
      assert.deepEqual(
        r.x,
        r.ids.flatMap((id) => table[id]),
      )
      assert.equal(r.mismatch, v === 0 && i < 3)
      assert.equal(r.unknown, i >= 3)
      assert.equal(
        r.result,
        [
          ['사과를', '바나나를', '바나나를', '보류', '보류'],
          ['바나나를', '사과를', '사과를', '보류', '보류'],
        ][v][i],
      )
      const file = embeddingFile(i, v)
      assert.equal(file.lines.length, 18)
      assert(file.lines.every((r) => r.text && r.meaning && r.example))
      assert.deepEqual(
        file.lines.slice(4, 10).map((l) => l.text),
        embeddingFile(i, 1 - v)
          .lines.slice(4, 10)
          .map((l) => l.text),
      )
    }
    assert.deepEqual(embed(3, v).ids, embed(4, v).ids)
    for (let plan = 0; plan < 4; plan++) {
      const result = evaluate(plan, v)
      assert.equal(
        result.errors,
        [
          [1, 3, 2, 0],
          [3, 1, 0, 0],
        ][v][plan],
      )
      assert.equal(result.reviews, [0, 0, 1, 5][plan])
      assert.equal(result.pass, plan === 2 && v === 1)
    }
  }
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const go = (r) => page.goto(base + '/#lab/' + r)
  const click = (name) => page.getByRole('button', { name }).first().click()
  const choose = (name, i) =>
    page
      .locator('input[name=' + name + ']')
      .nth(i)
      .check()
  const see = (text) => page.getByText(text).filter({ visible: true }).first().waitFor()
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
  await go('embedding-code')
  await click('변환기 v2')
  await page.locator('.j-source-line').nth(10).press('Enter')
  await fit()
  await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  assert.match(await page.locator('.j-line-note').innerText(), /오늘 \[1, 0.5\]/)
  await page.getByRole('link', { name: '변환기 선택부터 시작하기' }).click()
  for (const [first, retry, comparison, action, result] of [
    [2, 0, '오배정 3건 증가 · 검토 1건 감소', 0, '잘못 연결한 상품 2건'],
    [1, 1, '오배정 유지 · 검토 유지', 1, '키보드 1 → 2'],
    [3, 2, '오배정 유지 · 검토 4건 감소', 2, '검토 한도 2건 초과'],
  ]) {
    await choose('plan', first)
    await choose('forecast', 0)
    await click('첫 배정 결과 확인하기')
    await choose('cause', 2)
    await click('메모장에서 번호 추적하기')
    await see('같은 번호가 같은 단어일까요?')
    await fit()
    await go('embedding-table')
    await click('모레 나는')
    await fit()
    await go('embedding-check')
    await click('변환기 선택에 재도전')
    await choose('plan', retry)
    await choose('forecast', 0)
    await choose('reason', 0)
    await click('같은 다섯 문의 비교하기')
    await see(comparison)
    await fit()
    await choose('decision', 1)
    await choose('limit', 0)
    await click('보관 기록 이관하기')
    await choose('action', action)
    await choose('ground', 1)
    await click('이관 결과 확인하기')
    await see(result)
    await page.locator('summary').filter({ hasText: '임베딩 실습 기록' }).click()
    page.once('dialog', (d) => d.accept())
    await click('임베딩 실습 다시 시작')
    await see('첫 배정 결과 확인하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log('Embedding: 10 memo/encoder pairs, 8 policy/table pairs, recovery, transfer and reset passed')
} finally {
  await browser.close()
}
