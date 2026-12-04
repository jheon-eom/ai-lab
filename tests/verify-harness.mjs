import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
const BASE=process.env.BASE??'http://127.0.0.1:5173'
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage({viewport:{width:1440,height:900}}),errors=[]
let audited=0
async function audit(){const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']).analyze();assert.deepEqual(result.violations.map(v=>v.id),[]);audited++}
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(`${BASE}/#harness-basics`)
 await page.locator('.harness-lab').waitFor()
 for(const label of ['1. 필요한 자료 준비','2. 모델의 제안 보기','3. 저장해도 되는지 확인'])await page.getByRole('button',{name:label,exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/승인 대기/)
 await audit()
 assert.match(await page.locator('.harness-artifact').innerText(),/아직 아무 내용도 저장되지/)
 await page.getByRole('button',{name:'이 예시의 공지 저장 승인',exact:true}).click()
 for(const label of ['4. 도구로 저장하기','5. 실제 결과 확인','6. 완료 표시하기'])await page.getByRole('button',{name:label,exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/검증 후 완료/)
 await audit()
 await page.getByRole('button',{name:'성공 응답만 오고 내용은 없음',exact:true}).click()
 for(const label of ['1. 필요한 자료 준비','2. 모델의 제안 보기','3. 저장해도 되는지 확인','이 예시의 공지 저장 승인','4. 도구로 저장하기','5. 실제 결과 확인'])await page.getByRole('button',{name:label,exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/확인 실패/)
 await audit()
 await page.getByRole('button',{name:'처음부터 비교하기',exact:true}).click()
 await page.getByRole('button',{name:'작업 중단',exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/중단됨/)
 assert.equal(await page.locator('.harness-controls button.primary').count(),0)
 await page.goto(`${BASE}/#harness-engineering`)
 await page.getByRole('button',{name:'1. 저장 직후 응답 유실 재현',exact:true}).click()
 await page.getByRole('button',{name:'2. 이어서 실행하기',exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/실제 저장 1회/)
 assert.match(await page.locator('.harness-lab .harness-record').innerText(),/한 번 저장된 결과 확인됨/)
 await audit()
 await page.getByRole('button',{name:'비교 실험 초기화',exact:true}).click()
 await page.getByLabel('작업 기록의 같은 요청 키를 사용해 재개').uncheck()
 await page.getByRole('button',{name:'1. 저장 직후 응답 유실 재현',exact:true}).click()
 await page.getByRole('button',{name:'2. 이어서 실행하기',exact:true}).click()
 assert.match(await page.locator('.harness-status').innerText(),/실제 저장 2회/)
 assert.match(await page.locator('.harness-lab .harness-record').innerText(),/완료로 처리할 수 없음/)
 await audit()
 for(const [id,answers] of [['harness-basics',[1,2,0,1]],['harness-engineering',[0,1,2,0]]]){
  await page.goto(`${BASE}/#${id}`)
  for(const [i,answer] of answers.entries())await page.locator(`input[name="${id}-q${i}"][value="${answer}"]`).check()
  await page.getByRole('button',{name:'정답 확인',exact:true}).click()
  assert.ok((await page.evaluate(()=>JSON.parse(localStorage.getItem('ai-lab.understood.v1')))).includes(id))
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:900})
   assert.equal(await page.locator('.content').evaluate(e=>e.scrollWidth>e.clientWidth+2),false,`${id}@${width}`)
  }
 }
 for(const id of ['tool-workflows','agent-loop','harness-permissions']){
  await page.goto(`${BASE}/#${id}`)
  await page.locator('.harness-bridge').waitFor()
  assert.equal(await page.locator('.harness-bridge a').getAttribute('href'),'#harness-basics')
 }
 assert.deepEqual(errors,[])
 console.log(`PASS ${audited} harness accessibility states`)
 console.log('PASS novice walkthrough, approval/cancel/error paths, recovery comparison, both quiz records, 8 layouts and existing chapter bridges')
}finally{await browser.close()}
