import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const curriculum = readFileSync(
  new URL('../docs/ai-company/03-curriculum/README.md', import.meta.url),
  'utf8',
)
const titles = [...curriculum.matchAll(/^### (\d+)\. (.+)$/gm)].map((m) => m[2])
const activities = [
  ...curriculum.matchAll(
    /^\| (?:개발 전 · 사용자|내부 구현 · 개발자|개발 후 · 사용자|전후 비교 · 분석|새 업무 · 응용과 판정) \| (.+) \|$/gm,
  ),
].map((m) => m[1])
assert.equal(titles.length, 18)
assert.equal(activities.length, 90)
const browser = await chromium.launch()
try {
  for (const width of [1360, 375, 320, 760]) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    const p = await context.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(5000)
    const trigger = p.getByRole('link', { name: '전체 개발 로드맵' })
    const map = p.locator('.lab-roadmap')
    const search = map.getByRole('button', { name: '전체 목차', exact: true })
    const dialog = p.getByRole('dialog', { name: '전체 목차' })
    const query = dialog.getByRole('searchbox')
    const heading = map.locator('h2')
    const checkChapter = async (n) => {
      await map.getByRole('heading', { name: titles[n - 1], exact: true }).waitFor()
      assert.equal(await heading.innerText(), titles[n - 1])
      assert(await map.evaluate((el) => el.scrollWidth <= el.clientWidth))
    }
    const audit = async () => {
      const report = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(
        report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
      )
    }
    await p.goto(base + '/#lab/matrix-rows')
    await p.getByRole('button', { name: '이론 학습' }).waitFor()
    const controls = p.getByRole('group', { name: '귤의 직전 사과 가중치' })
    await controls.getByRole('button', { name: '2', exact: true }).click()
    assert(
      await p.evaluate(
        () =>
          new Set(
            [...document.querySelectorAll('header .j-road-link,header .j-book')].map((el) => el.offsetTop),
          ).size === 1,
      ),
    )
    const title = await p.title()
    await trigger.press('Enter')
    await checkChapter(4)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'), '#lab/matrix-rows')
    if (width === 375 || width === 1360) await audit()
    await p.keyboard.press('/')
    await dialog.waitFor()
    assert.equal(await dialog.locator('.rm-item').count(), 18)
    if (width === 375 || width === 1360) await audit()
    await query.fill('결과없는검색')
    await dialog.getByRole('status').waitFor()
    await query.fill('캐싱')
    await query.press('Enter')
    await checkChapter(13)
    assert.equal(await map.locator('.rm-lesson').count(), 0)
    await p.goBack()
    await checkChapter(4)
    await p.goForward()
    await checkChapter(13)
    await search.click()
    await query.fill('하네스')
    await query.press('Enter')
    await checkChapter(17)
    await map.getByRole('button', { name: '현재 위치' }).click()
    await checkChapter(4)
    await search.click()
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await checkChapter(4)
    await p.keyboard.press('Escape')
    await map.waitFor({ state: 'detached' })
    assert.equal(await p.title(), title)
    assert(await trigger.evaluate((el) => document.activeElement === el))
    assert.equal(
      await controls.getByRole('button', { name: '2', exact: true }).getAttribute('aria-pressed'),
      'true',
    )
    await p.locator('nav .j-action').click()
    await p.getByRole('button', { name: '다음 코드' }).click()
    await p.locator('.j-source-line').nth(9).press('Enter')
    const explanation = await p.locator('.j-line-note').innerText()
    const output = await p.locator('.j-shell .j-output').innerText()
    await trigger.click()
    await checkChapter(4)
    await map.locator('.rm-return').click()
    await map.waitFor({ state: 'detached' })
    assert.equal(await p.locator('.j-line-note').innerText(), explanation)
    assert.equal(await p.locator('.j-shell .j-output').innerText(), output)
    await trigger.click()
    await checkChapter(4)
    const popup = context.waitForEvent('page')
    await map.locator('.rm-lesson').first().click()
    const other = await popup
    await other.getByRole('button', { name: '첫 분류 확인하기' }).waitFor()
    assert(other.url().endsWith('#lab/neuron'))
    await other.close()
    await map.locator('.rm-feature').click()
    await map.waitFor({ state: 'detached' })
    assert(p.url().endsWith('#lab/matrix-code'))
    await p.goto(base + '/#lab/mlp-hidden')
    await p.getByRole('button',{name:'ReLU 적용'}).click()
    await trigger.click()
    await checkChapter(5)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/mlp-hidden')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('4 / 4 통과').waitFor()
    await p.goto(base + '/#lab/embedding-table')
    await p.getByRole('button',{name:'변환기 v2'}).click()
    await trigger.click()
    await checkChapter(5)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/embedding-table')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('오늘 → ID 3', {exact:false}).waitFor()
    await p.goto(base + '/#lab/softmax-sample')
    await p.getByRole('button',{name:'0.91'}).click()
    await trigger.click()
    await checkChapter(5)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/softmax-sample')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('추첨값 0.91 → 사과를', {exact:false}).waitFor()
    await p.goto(base + '/#lab/backprop-gradient')
    await p.getByRole('button',{name:'기울기 전달 끊기'}).click()
    await trigger.click()
    await checkChapter(6)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/backprop-gradient')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('불일치 · 은닉값', {exact:false}).waitFor()
    await p.goto(base + '/#lab/optimizer-adam')
    await p.getByRole('button',{name:'4회', exact:true}).click()
    await trigger.click()
    await checkChapter(6)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/optimizer-adam')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('이전 방향의 영향', {exact:false}).waitFor()
    await p.goto(base + '/#lab/language-code')
    await p.getByRole('button',{name:'생성기만 초기값 고정',exact:true}).click()
    await trigger.click()
    await checkChapter(6)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/language-code')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('버전 불일치', {exact:false}).waitFor()
    await p.goto(base + '/#lab/heads-split')
    await p.getByRole('button',{name:'두 번째 출력 차단'}).click()
    await trigger.click()
    await checkChapter(8)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/heads-split')
    await map.locator('.rm-feature').click()
    await p.getByText('대기열 보류',{exact:false}).first().waitFor()
    await p.goto(base + '/#lab/mask-grid')
    await p.getByRole('button',{name:'인과 마스크 적용'}).click()
    await trigger.click()
    await checkChapter(8)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/mask-grid')
    await map.locator('.rm-feature').click()
    await p.getByText('미래 가중치 합 0.0000',{exact:false}).first().waitFor()
    await p.goto(base + '/#lab/attention-weights')
    await p.getByRole('button',{name:'알림과 백업 추가'}).click()
    await trigger.click()
    await checkChapter(7)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/attention-weights')
    await map.locator('.rm-feature').click()
    await p.getByText('원문 불일치',{exact:false}).first().waitFor()
    await p.goto(base + '/#lab/qkv-project')
    await p.getByRole('button',{name:'K 두 열 교환'}).click()
    await trigger.click()
    await checkChapter(7)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/qkv-project')
    await map.locator('.rm-feature').click()
    await p.getByText('다른 항목을 참조했습니다',{exact:false}).first().waitFor()
    await p.goto(base + '/#lab/rnn-state')
    await p.getByRole('button',{name:'증빙 없음',exact:true}).click()
    await p.getByRole('button',{name:'다음 토큰',exact:true}).click()
    await trigger.click()
    await checkChapter(7)
    assert.equal(await map.locator('.rm-feature').getAttribute('href'),'#lab/rnn-state')
    await map.locator('.rm-feature').click()
    await map.waitFor({state:'detached'})
    await p.getByText('-0.4878', {exact:false}).first().waitFor()
    await p.goto(base + '/#lab/roadmap/01')
    await checkChapter(1)
    assert.equal(await map.locator('.rm-feature').count(), 0)
    const links = []
    for (let i = 1; i <= 18; i++) {
      await checkChapter(i)
      links.push(...(await map.locator('a.rm-lesson').evaluateAll((nodes) => nodes.map((n) => n.hash))))
      const steps = map.getByRole('group', { name: '과제 단계' }).getByRole('button')
      for (let j = 0; j < 5; j++) {
        await steps.nth(j).click()
        assert.equal(await map.locator('.rm-case p').textContent(), activities[(i - 1) * 5 + j])
        assert(await map.evaluate((el) => el.scrollWidth <= el.clientWidth))
      }
      await map.locator('.rm-pager button').last().click()
    }
    await checkChapter(1)
    assert.deepEqual(
      links,
      ['start', 'day-one', 'trigram', 'sampling', 'evaluation', 'neuron', 'matrix', 'mlp', 'embedding', 'softmax', 'backprop', 'optimizer', 'language', 'rnn', 'qkv', 'attention', 'mask', 'heads'].map((r) => '#lab/' + r),
    )
    if (width === 1360) {
      await map.locator('.rm-part').last().click()
      await map.locator('.rm-branch .rm-item').last().click()
      await checkChapter(18)
    }
    await map.locator('.rm-return').click()
    await map.waitFor({ state: 'detached' })
    await p.locator('.j-intro').waitFor()
    assert.deepEqual(errors, [])
    await context.close()
    console.log(width, 'roadmap OK')
  }
} finally {
  await browser.close()
}
