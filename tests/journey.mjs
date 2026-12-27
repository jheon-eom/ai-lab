import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
try {
  for (const width of [1360, 375, 760]) {
    const reduced = width === 760
    const ctx = await browser.newContext({
      viewport: { width, height: 860 },
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(4000)
    await page.route('https://**', (route) => route.abort())
    await page.clock.install()
    await page.goto(base)
    const click = async (name) => page.getByRole('button', { name }).first().click()
    const see = async (str) => page.getByText(str, { exact: false }).filter({ visible: true }).first().waitFor()
    const progress = async () => (await page.locator('.j-flag').innerText()).replace(/\s+/g, ' ').trim()
    const audit = async () => {
      await page.locator('.journey h1').waitFor()
      assert.equal(await page.getByRole('button', { name: /재생|일시 정지/ }).count(), 0)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
      const workspace = page.locator('.j-workspace')
      if (await workspace.count()) {
        const chapter = (await progress()).slice(0, 2)
        assert.equal(
          await workspace.locator('h1').innerText(),
          {
            '01': '메모장 자동 완성 구현하기',
            '02': '시간에 따라 달라지는 자동 완성',
            '04': '메모장 자동 완성 평가하기',
            '03': '메모장에 문장 초안 생성 기능 추가하기',
          }[chapter],
        )
        assert.equal(await workspace.locator('[aria-current="step"]').count(), 1)
      }
      if (reduced) {
        const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        )
      }
    }
    const guide = page.getByRole('dialog')
    const guideTitles = new Set()
    const checkGuide = async () => {
      const url = page.url()
      await click('원리 참고서')
      await guide.getByText('토큰이란?').waitFor()
      guideTitles.add(await guide.getByRole('heading', { level: 2 }).innerText())
      assert(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth))
      if (url.endsWith('context')) {
        await guide.getByText('바로 앞 토큰 하나만', { exact: false }).waitFor()
        await guide.getByText('6줄 기준', { exact: false }).waitFor()
        await click('두 토큰 · 비교')
        await guide.getByText('두 조합의 확률', { exact: false }).waitFor()
        await click('한 토큰 · 현재 모델')
        if (reduced) await audit()
      }
      await page.keyboard.press('Escape')
      await guide.waitFor({ state: 'hidden' })
      assert.equal(page.url(), url)
    }
    const notes = new Set()
    const checkNote = async () => {
      const note = page.getByRole('dialog')
      const trigger = page.getByRole('button', { name: '실무 활용', exact: true })
      const before = page.url()
      await trigger.press('Enter')
      notes.add(await note.getByRole('heading', { level: 2 }).innerText())
      await note.getByText('도입 전 확인할 점').waitFor()
      const totals = {
        trace: ['1,200', '3,600'],
        context: ['220', '800'],
        unseen: ['9,100', '5,600'],
        'evaluation-release': ['1,100', '1,900'],
        'sampling-budget': ['900', '2,700'],
      }[new URL(page.url()).hash.split('/').pop()]
      if (totals) {
        for (const [i, total] of totals.entries()) {
          await note.locator('.j-choices button').nth(i).click()
          await note.getByText('총 ' + total + '토큰').waitFor()
        }
        await audit()
      }
      assert(await note.evaluate((el) => el.scrollWidth <= el.clientWidth))
      await page.keyboard.press('Escape')
      await note.waitFor({ state: 'hidden' })
      assert.equal(page.url(), before)
      assert(await trigger.evaluate((el) => el === document.activeElement))
    }
    const theoryTitles = new Set()
    const theory = page.getByRole('button', { name: '이론 학습', exact: true })
    const openTheory = async (topic) => {
      assert.equal(await page.locator('main .theory-lesson').count(), 0)
      await theory.press('Enter')
      if (topic) await guide.getByText(topic, { exact: false }).first().waitFor()
      assert(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth))
      theoryTitles.add(await guide.getByRole('heading', { level: 2 }).innerText())
      if (reduced) await audit()
    }
    const closeTheory = async () => {
      await page.keyboard.press('Escape')
      await guide.waitFor({ state: 'hidden' })
      assert(await theory.evaluate((el) => el === document.activeElement))
    }
    const next = async () => {
      const before = page.url()
      await openTheory()
      await closeTheory()
      assert.equal(page.url(), before)
      await checkNote()
      await checkGuide()
      await page.locator('.j-composer .j-action, nav .j-action').click()
      await audit()
    }
    await audit()
    await next()
    await see('오늘 비가 많이 온다는데')
    assert.equal(await page.locator('.j-action').count(), 0)
    await click('우산')
    await next()
    const tape = () => page.locator('.j-tape').textContent()
    const step = async (text) => {
      await click('다음 토큰')
      await page.locator('.j-picked').filter({ hasText: text }).waitFor()
    }
    const field = page.getByRole('button', { name: '실무 활용', exact: true })
    await field.click()
    await page.waitForTimeout(100)
    await page.clock.runFor(5000)
    assert.equal(await tape(), '비가 많이 온다면 우산')
    await click('실무 활용 닫기')
    await click('원리 참고서')
    await page.clock.runFor(5000)
    assert.equal(await tape(), '비가 많이 온다면 우산')
    await click('실습으로 돌아가기')
    await page.clock.runFor(5000)
    assert.equal(await tape(), '비가 많이 온다면 우산')
    for (const text of ['을', '꼭', '챙기세요.']) await step(text)
    assert.equal(await tape(), '비가 많이 온다면 우산을 꼭 챙기세요.')
    await click('방수 신발')
    for (const text of ['신발', '을', '신으세요.']) await step(text)
    assert.equal(await tape(), '비가 많이 온다면 방수 신발을 신으세요.')
    await click('여벌 양말')
    await click('다음 토큰')
    await click('다음 토큰')
    await click('다음 토큰')
    assert.equal(await tape(), '비가 많이 온다면 여벌 양말을 챙기세요.')
    await click('다음 토큰의 확률은')
    await see('행렬 곱')
    await audit()
    assert.equal(await progress(), '00 프롤로그 / 3 of 3')
    await next()
    assert.equal(await progress(), '01 첫 언어 모델 / 1 of 5')
    await see('메모장 자동 완성 구현하기')
    await see('기능을 구현해야 합니다.')
    await see('파일 0개')
    await see('아직 추천 기능이 없습니다.')
    const fileLink = page.getByRole('link', { name: 'corpus.txt 불러오기' })
    const nextLink = page.getByRole('link', { name: '다음 단계' })
    assert.equal(await nextLink.getAttribute('href'), await fileLink.getAttribute('href'))
    await page.getByRole('link', { name: '프롤로그 다시 보기' }).waitFor()
    await next()
    assert.equal(await progress(), '01 첫 언어 모델 / 2 of 5')
    const line = (n) => page.locator('.j-source-line').nth(n - 1)
    const note = page.locator('.j-line-note')
    await see('예문 모음')
    await line(4).click()
    assert.match(await note.innerText(), /3회/)
    await page.getByRole('button', { name: '바나나를', exact: true }).click()
    await next()
    await see('이웃한 두 토큰')
    await line(5).click()
    await page.clock.runFor(5600)
    await see('공백으로 토큰 분리')
    assert.match(await note.innerText(), /zip/)
    await audit()
    for (let i = 1; i <= 10; i++) {
      await line(i).press('Enter')
      assert.match(await note.innerText(), new RegExp('^' + i + '행'))
    }
    await page.keyboard.press('Escape')
    assert.equal(await note.count(), 0)
    await page.clock.runFor(12000)
    await see('공백으로 토큰 분리')
    for (const text of ['이웃한 토큰을 짝짓기', '토큰 세기', '전체 횟수로']) {
      await click('다음 코드')
      await see(text)
    }
    await see('바나나를 고르셨군요')
    await audit()
    const memo = page.locator('.j-memo')
    const pick = async (box, name) => box.getByRole('button', { name }).click()
    const suggestions = async (box) => box.locator('.j-suggestions button').allTextContents()
    assert.deepEqual(await suggestions(memo), ['사과를 75%'])
    await pick(memo, '사과를 75%')
    await pick(memo, '좋아한다 66.7%')
    await memo.getByText('문장 완성', { exact: false }).waitFor()
    await pick(memo, '한 단어 되돌리기')
    assert.deepEqual(await suggestions(memo), ['좋아한다 66.7%'])
    assert.equal(await memo.locator('.j-written').textContent(), '나는 사과를')
    await next()
    await click('바나나 문장 2줄')
    assert.deepEqual(await suggestions(memo), ['사과를 50%', '바나나를 50%'])
    await pick(memo, '바나나를 50%')
    await pick(memo, '좋아한다 66.7%')
    await see('3/6 · 50%')
    await line(6).click()
    assert.match(await note.innerText(), /바나나를.*3회/)
    await page.locator('aside').getByRole('button', { name: 'bigram.py' }).click()
    assert.equal(await note.count(), 0)
    await line(8).click()
    assert.match(await note.innerText(), /total = 6/)
    await line(10).click()
    assert.match(await note.innerText(), /50%/)
    await click('원본 4줄')
    await see('3/4 · 75%')
    await page.goBack()
    await see('전체 횟수로 나누기')
    await next()
    await click('바나나 문장 2줄')
    await next()
    await click('다르다')
    await see('두 경우 모두 공동 1위')
    await next()
    assert.equal(await progress(), '02 두 토큰의 문맥 / 1 of 4')
    await click('Trigram · 두 토큰')
    await see('오늘 표')
    await next()
    await click('다음 코드')
    await see('세 토큰씩 한 칸')
    await page.clock.runFor(15000)
    await see('세 토큰씩 한 칸')
    await click('이전 코드')
    await see('문장을 토큰으로 나눕니다')
    await click('다음 코드')
    await line(5).click()
    await page.clock.runFor(4500)
    await see('세 토큰씩 한 칸')
    assert.match(await note.innerText(), /세 토큰/)
    await page.keyboard.press('Escape')
    const inspectAll = async (n) => {
      assert.equal(await page.locator('.j-source-line').count(), n)
      for (let i = 1; i <= n; i++) {
        await line(i).press('Enter')
        assert.match(await note.innerText(), new RegExp('^' + i + '행'))
      }
    }
    await inspectAll(11)
    await page.locator('aside').getByRole('button', { name: 'history.txt' }).click()
    await inspectAll(8)
    await page.keyboard.press('Escape')
    for (const text of ['시간별로 따로', '각 묶음의 합계']) {
      await click('다음 코드')
      await see(text)
    }
    await next()
    const cards = page.locator('.tri-results section')
    assert.match(await cards.first().innerText(), /5\/8 · 62.5%/)
    assert.match(await cards.last().innerText(), /3\/4 · 75%/)
    assert.deepEqual(await suggestions(cards.first()), ['사과를 62.5%'])
    assert.deepEqual(await suggestions(cards.last()), ['바나나를 75%'])
    await pick(cards.last(), '바나나를 75%')
    assert.equal(await cards.last().locator('.j-suggestions button').count(), 3)
    assert.equal(await cards.first().locator('.j-written').textContent(), '오늘 나는')
    await pick(cards.first(), '사과를 62.5%')
    assert.equal(await cards.first().locator('.j-suggestions button').count(), 5)
    await audit()
    await pick(cards.last(), '먹는다 33.3%')
    assert.equal(await cards.last().locator('.j-written').textContent(), '오늘 나는 바나나를 먹는다')
    await pick(cards.last(), '한 단어 되돌리기')
    await pick(cards.last(), '한 단어 되돌리기')
    assert.deepEqual(await suggestions(cards.last()), ['바나나를 75%'])
    await click('어제 나는')
    assert.match(await cards.last().innerText(), /4\/4 · 100%/)
    await click('오늘 나는')
    await next()
    assert.equal(await progress(), '02 두 토큰의 문맥 / 4 of 4')
    await see('학습한 적 없는 문장 처리하기')
    await click('두 후보가')
    await see('다시 골라')
    await click('확률을 계산할')
    await see('분모가 0')
    await click('처음 보는 문맥에서')
    await pick(memo, '사과를 62.5%')
    await pick(memo, '먹는다 20%')
    await see('과제 완료')
    await click('Trigram만 사용하기')
    await see('추천 단어 없음')
    await next()
    assert.equal(await progress(), '03 샘플링 / 1 of 4')
    await click('0.24')
    await see('0번 → 사과를')
    await click('0.25')
    await see('1번 → 바나나를')
    await page.getByRole('slider').press('End')
    await see('3번 → 바나나를')
    await next()
    await inspectAll(13)
    await page.locator('aside').getByRole('button', { name: 'history.txt' }).click()
    await inspectAll(8)
    await click('다음 코드')
    await see('0번 → 사과를')
    await click('다음 코드')
    await see('4번 → 먹는다')
    await click('다음 코드')
    await see('두 토큰에서 멈추기')
    await next()
    const generated = page.locator('.sample-pair .j-paper div')
    assert.equal((await generated.last().innerText()).trim(), '오늘 나는 사과를 먹는다')
    for (const [i, expected] of [
      '사과를 먹는다',
      '바나나를 먹는다',
      '바나나를 나눈다',
      '바나나를 산다',
    ].entries()) {
      await click('예시 ' + (i + 1) + ' ·')
      assert.equal((await generated.first().innerText()).trim(), '오늘 나는 바나나를 산다')
      assert.equal((await generated.last().innerText()).trim(), '오늘 나는 ' + expected)
      await click('처음부터 보기')
      assert.equal((await generated.last().innerText()).trim(), '오늘 나는')
      await click('다음 토큰')
      await click('다음 토큰')
      assert.equal((await generated.first().innerText()).trim(), '오늘 나는 바나나를 산다')
      assert.equal((await generated.last().innerText()).trim(), '오늘 나는 ' + expected)
      await click('이전 토큰')
    }
    await next()
    await see('초안 수 부족')
    await click('3회')
    await see('출력 예산 초과')
    await click('2회')
    await see('두 조건 충족')
    await click('다를 때까지')
    await see('세 번째 요청부터')
    await click('예산 안에서')
    await see('과제 완료')
    await next()
    await openTheory('이번에 배울 원리 · 일반화')
    await closeTheory()
    await see('기존 추천은 네 건 중 한 건')
    await click('학습에 섞어 보기')
    await see('두 후보가 공동 1위')
    await click('검증 메모 따로 두기')
    await see('바나나를 3/4')
    await next()
    await openTheory('똑같이 틀린')
    for (const [percent, loss] of [[49, '1.029'], [1, '6.644'], [25, '2.000']]) {
      await click('사과를 ' + percent + '%')
      const feedback = await page.locator('.eval-loss').innerText()
      assert(feedback.includes('오답') && feedback.includes(loss))
    }
    await click('실습으로 돌아가기')
    await guide.waitFor({ state: 'hidden' })
    for (const [name, count, example] of [
      ['history.txt', 8, '이번 입력에서 제외'],
      ['valid.txt', 4, 'Trigram 확률 25%'],
      ['evaluate.py', 10, 'log2(0.25)'],
    ]) {
      await click(name)
      const lines = page.locator('.j-source-line')
      assert.equal(await lines.count(), count)
      assert.equal(await page.locator('.j-line-note').count(), 0)
      for (let i = 0; i < count; i++) {
        await lines.nth(i).press('Enter')
        const note = page.locator('.j-line-note code')
        assert((await note.innerText()).length > 0)
        if (!i) assert((await note.innerText()).includes(example))
      }
    }
    for (const text of ['사과를 → 1 / 4', '0.415', '1.604 3.04']) {
      await click('다음 코드')
      await page.locator('.j-shell').getByText(text, { exact: false }).waitFor()
    }
    await next()
    const scores = page.locator('.eval-total b')
    assert.equal(await scores.last().innerText(), '1.75')
    await see('학습에서는 바나나를')
    await click('검증 메모 4건')
    await openTheory('점수 두 개를 읽는 법')
    await closeTheory()
    assert.deepEqual(await scores.allTextContents(), ['0.862 비트', '1.82', '1.604 비트', '3.04'])
    await click('학습 메모 4건')
    await see('학습에서는 바나나를')
    assert.equal(await scores.last().innerText(), '1.75')
    await next()
    await openTheory('과적합인지')
    await click('이론 학습 닫기')
    await guide.waitFor({ state: 'hidden' })
    await click('Bigram 전면 적용')
    await see('이번 검증에서는 앞섰지만')
    await click('Trigram 전면 적용')
    await see('학습 점수는 좋지만')
    await click('다른 문맥도 검증')
    await see('과제 완료')
    await next()
    assert.equal(theoryTitles.size, 20)
    assert.equal(guideTitles.size, 20)
    assert.equal(notes.size, 20)
    await page.goto(base + '/#home')
    await page.locator('.home-hero-title').waitFor()
    await page.goto(base + '/#attention')
    await page.locator('.chapter-header h1').first().waitFor()
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(width, 'OK')
  }
} finally {
  await browser.close()
}
