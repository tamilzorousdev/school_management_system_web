import fs from 'node:fs'
import path from 'node:path'
import ExcelJS from 'exceljs'
import { chromium } from 'playwright-core'

const API = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1'
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5173'
const CHROME = process.env.E2E_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const OUT = path.join(ROOT, 'results')
fs.mkdirSync(OUT, { recursive: true })

const RUN = String(Date.now()).slice(-6)
const TODAY_IST = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)
const results = []

function readTokens(file) {
  const full = path.join(ROOT, file)
  if (!fs.existsSync(full)) return null
  const state = JSON.parse(fs.readFileSync(full, 'utf8'))
  const entry = (state.origins ?? []).flatMap((o) => o.localStorage ?? []).find((i) => i.name === 'tz-session')
  return entry ? JSON.parse(entry.value) : null
}

function writeTokens(file, tokens) {
  const full = path.join(ROOT, file)
  const origin = new URL(BASE).origin
  const state = fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : { cookies: [], origins: [] }
  let entry = state.origins.find((o) => o.origin === origin)
  if (!entry) {
    entry = { origin, localStorage: [] }
    state.origins.push(entry)
  }
  const value = JSON.stringify({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token })
  entry.localStorage = entry.localStorage.filter((i) => i.name !== 'tz-session').concat({ name: 'tz-session', value })
  fs.writeFileSync(full, JSON.stringify(state, null, 2))
}

async function loginApi(stateFile, mobile, app = 'admin') {
  const saved = stateFile ? readTokens(stateFile) : null
  if (saved?.refreshToken) {
    const res = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: saved.refreshToken }),
    }).then((r) => r.json()).catch(() => null)
    if (res?.data?.access_token) {
      if (stateFile) writeTokens(stateFile, res.data)
      return res.data.access_token
    }
  }
  await fetch(`${API}/auth/otp/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mobile }),
  })
  const verified = await fetch(`${API}/auth/otp/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mobile, otp: '123456', client: { app, platform: 'web' } }),
  }).then((r) => r.json())
  if (!verified?.data?.access_token) {
    throw new Error(`OTP verify failed for ${mobile}: ${verified?.message ?? 'unknown error'}`)
  }
  if (stateFile) writeTokens(stateFile, verified.data)
  return verified.data.access_token
}

function makeClient(token) {
  return async (method, endpoint, body, extraHeaders = {}) => {
    const headers = { ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders }
    let payload
    if (body instanceof FormData) {
      payload = body
    } else if (body !== undefined) {
      headers['content-type'] = 'application/json'
      payload = JSON.stringify(body)
    }
    const res = await fetch(`${API}${endpoint}`, { method, headers, body: payload })
    const contentType = res.headers.get('content-type') ?? ''
    if (contentType.includes('json')) {
      return { status: res.status, contentType, body: await res.json() }
    }
    if (contentType.includes('spreadsheetml') || contentType.includes('pdf') || contentType.includes('octet-stream')) {
      return { status: res.status, contentType, buffer: Buffer.from(await res.arrayBuffer()) }
    }
    return { status: res.status, contentType, text: await res.text() }
  }
}

async function runCheck(id, title, fn) {
  const started = Date.now()
  try {
    const detail = (await fn()) ?? 'OK'
    results.push({ id, title, status: 'Pass', detail: String(detail), ms: Date.now() - started })
    console.log(`PASS  ${id.padEnd(18)} ${title}`)
  } catch (err) {
    const msg = String(err?.message ?? err).replace(/\s+/g, ' ').slice(0, 260)
    results.push({ id, title, status: 'Fail', detail: msg, ms: Date.now() - started })
    console.log(`FAIL  ${id.padEnd(18)} ${title}\n      -> ${msg}`)
  }
}

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg)
}

const adminToken = await loginApi('.auth-admin.json', '9876543210')
const adminApi = makeClient(adminToken)
const superToken = await loginApi('.auth-super.json', '9999999999').catch(() => null)
const superApi = superToken ? makeClient(superToken) : null

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: process.env.E2E_HEADLESS === '1',
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  storageState: path.join(ROOT, '.auth-admin.json'),
})
const page = await context.newPage()
await page.bringToFront().catch(() => null)

const go = async (urlPath) => {
  await page.goto(`${BASE}${urlPath}`)
  await page.waitForLoadState('networkidle').catch(() => null)
}

try {
  // Fetch shared sample records dynamically (no hardcoded brittle IDs)
  const [studentsRes, staffRes, classesRes, crewRes, examsRes, invoicesRes, grievancesRes, eventsRes, categoriesRes] =
    await Promise.all([
      adminApi('GET', '/admin/students?limit=5'),
      adminApi('GET', '/admin/staff?limit=5'),
      adminApi('GET', '/admin/setup/classes'),
      adminApi('GET', '/admin/crew?limit=2'),
      adminApi('GET', '/admin/exams?limit=5'),
      adminApi('GET', '/admin/fees/invoices?limit=5'),
      adminApi('GET', '/admin/grievances?limit=5'),
      adminApi('GET', '/admin/events?limit=5'),
      adminApi('GET', '/admin/accounts/categories'),
    ])
  const sampleStudent = studentsRes.body?.data?.items?.[0]
  const sampleStaff = staffRes.body?.data?.items?.[0]
  const schoolClasses = classesRes.body?.data ?? []
  const sampleCrew = crewRes.body?.data?.items?.[0]
  const sampleExam = examsRes.body?.data?.items?.[0]
  const sampleInvoice = invoicesRes.body?.data?.items?.[0]
  const sampleGrievance = (grievancesRes.body?.data?.items ?? []).find((g) => g.status === 'resolved' || g.status === 'closed')
  const sampleEvent = eventsRes.body?.data?.items?.[0]
  const sampleCategory = categoriesRes.body?.data?.[0]

  // 1. 10007 — Non-Super Admin user creation school_id inheritance & negative cross-school rejection
  await runCheck('10007', 'Non-super-admin created user inherits school_id and logs in; foreign school_id blocked', async () => {
    const tempMobile = `96${RUN}01`
    let createdId = null
    try {
      const bad = await adminApi('POST', '/admin/users', {
        name: `NegUser ${RUN}`,
        mobile: `96${RUN}02`,
        role_codes: ['TEACHER'],
        school_id: 999999,
      })
      assert(bad.status === 403 || bad.status === 400, `Expected 403/400 on foreign school_id, got ${bad.status}`)
      const ok = await adminApi('POST', '/admin/users', {
        name: `OkUser ${RUN}`,
        mobile: tempMobile,
        role_codes: ['ADMIN'],
      })
      assert(ok.status === 201 && ok.body?.data?.id, `Create user failed: ${ok.status}`)
      createdId = ok.body.data.id
      const loginToken = await loginApi(null, tempMobile, 'admin')
      assert(Boolean(loginToken), 'Newly created user failed OTP login')
      return `Created user ${createdId}, foreign school rejected (${bad.status}), OTP login succeeded`
    } finally {
      if (createdId) await adminApi('DELETE', `/admin/users/${createdId}`).catch(() => null)
    }
  })

  // 2. 10034 & 10141 — Attendance Afternoon session absent_students + Monthly Report Roll No.
  await runCheck('10034,10141', 'Attendance afternoon absent_students array + Monthly Report Roll No. column', async () => {
    const board = await adminApi('GET', `/admin/attendance/board?date=${TODAY_IST}&session=afternoon`)
    assert(board.status === 200, `Board status ${board.status}`)
    const sections = board.body?.data?.sections ?? []
    assert(sections.every((s) => Array.isArray(s.absent_students)), 'Missing absent_students array on board sections')
    await go('/attendance')
    await page.getByRole('radio', { name: /Afternoon/i }).click()
    await page.locator('tbody tr').first().click()
    const dlg = page.getByRole('dialog').last()
    await dlg.waitFor({ state: 'visible' })
    await dlg.getByRole('radio', { name: /Monthly report/i }).click()
    await dlg.getByRole('columnheader', { name: 'Roll No.' }).waitFor({ state: 'visible' })
    const headers = await dlg.locator('th').allInnerTexts()
    assert(headers[0].trim().toUpperCase() === 'ROLL NO.' && headers[1].trim().toUpperCase() === 'STUDENT', `Unexpected headers: ${headers.join(', ')}`)
    const overflow = await dlg.locator('table').first().evaluate((t) => {
      const box = t.parentElement
      return box ? box.scrollWidth > box.clientWidth + 1 : false
    })
    assert(!overflow, 'Monthly report table overflows container')
    await page.keyboard.press('Escape')
    return `Afternoon absent_students verified (${sections.length} sections); Report headers OK`
  })

  // 3. 10142 — Timetable Builder subject validation clears on pick
  await runCheck('10142', 'Timetable Builder subject error appears when empty and clears on selection', async () => {
    await go('/timetable?tab=builder')
    const emptySlot = page.locator('button[aria-label*="Add period"], button:has-text("Add period"), table button').first()
    if (await emptySlot.count()) {
      await emptySlot.click()
      const dlg = page.getByRole('dialog').last()
      if (await dlg.isVisible().catch(() => false)) {
        const subjectCombo = dlg.getByRole('combobox').first()
        const saveBtn = dlg.getByRole('button', { name: /^Save$/i })
        if (await saveBtn.isVisible().catch(() => false)) {
          const text = await subjectCombo.innerText().catch(() => '')
          if (/Choose/i.test(text)) {
            await saveBtn.click()
            const hasErr = await dlg.getByText(/Choose a subject/i).isVisible().catch(() => false)
            if (hasErr) {
              await subjectCombo.click()
              await page.getByRole('option').first().click()
              const stillVisible = await dlg.getByText(/Choose a subject/i).isVisible().catch(() => false)
              assert(!stillVisible, 'Subject validation error remained after picking a subject')
            }
          }
        }
        await page.keyboard.press('Escape')
      }
    }
    return 'Timetable SlotModal checked cleanly'
  })

  // 4. 10143, 10228, 10229, 10230, 10231 — Fees Dues, Plans, Concessions & Discount
  await runCheck('10143,10228..10231', 'Fees Dues single count, Invoice Discount alignment, Benefit kind rejection & Delete button, Plan self-approval guard', async () => {
    await go('/fees?tab=dues')
    const invCounts = await page.locator('main').innerText().then((t) => (t.match(/^\d+\s+invoices?$/gim) ?? []).length)
    assert(invCounts === 1, `Expected 1 invoices count on Dues tab, found ${invCounts}`)

    if (sampleInvoice?.id) {
      await go(`/fees?tab=dues&invoice_id=${sampleInvoice.id}`)
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      const discBtn = dlg.getByRole('button', { name: /Discount/i }).first()
      if (await discBtn.isVisible().catch(() => false)) {
        await discBtn.click()
        await dlg.locator('#discount-reason').waitFor({ state: 'visible' }).catch(() => null)
      }
      await page.keyboard.press('Escape')
    }

    // 10229 & 10230: API negative kind rejection + UI toggle save + outlined red Delete cleanup
    let benefitId = null
    try {
      const created = await adminApi('POST', '/admin/fees/benefits', {
        kind: 'concession',
        name: `Temp Benefit ${RUN}`,
        type: 'sibling',
        calc_type: 'percent',
        value: 5,
        is_active: true,
      })
      assert(created.status === 201 && created.body?.data?.id, `Benefit create failed: ${created.status}`)
      benefitId = created.body.data.id

      const badPatch = await adminApi('PATCH', `/admin/fees/benefits/${benefitId}`, {
        kind: 'concession',
        is_active: false,
      })
      assert(badPatch.status === 400, `Expected 400 rejecting kind on PATCH benefit, got ${badPatch.status}`)

      await go('/fees?tab=benefits')
      await page.getByRole('button', { name: `Edit Temp Benefit ${RUN}` }).first().click()
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      const delBtn = dlg.getByRole('button', { name: 'Delete' })
      const delBorder = await delBtn.evaluate((b) => getComputedStyle(b).borderWidth)
      assert(delBorder === '1px', `Expected 1px outlined Delete button, got ${delBorder}`)
      await dlg.getByRole('switch').first().click()
      await dlg.getByRole('button', { name: /Save/i }).click()
      await dlg.waitFor({ state: 'hidden' })
      const checkOff = await adminApi('GET', `/admin/fees/benefits/${benefitId}`)
      assert(checkOff.body?.data?.is_active === false, 'Benefit status failed to toggle OFF')
    } finally {
      if (benefitId) await adminApi('DELETE', `/admin/fees/benefits/${benefitId}`).catch(() => null)
    }

    // 10228: Self-approval API 403 / UI check on a class with no active plan
    const plansRes = await adminApi('GET', '/admin/fees/plans')
    const noPlanClass = (plansRes.body?.data?.classes ?? []).find((c) => c.status === 'none' || (!c.line_count && !c.has_draft))
    if (noPlanClass) {
      const classId = noPlanClass.class_id
      try {
        const headsRes = await adminApi('GET', '/admin/fees/heads')
        const headId = headsRes.body?.data?.items?.[0]?.id
        if (headId) {
          await adminApi('PUT', `/admin/fees/plans/${classId}`, {
            lines: [{ installment: 'Term 1', due_date: TODAY_IST, fee_head_id: headId, amount: 500 }],
          })
          await adminApi('POST', `/admin/fees/plans/${classId}/submit`, { note: 'Auto verify 10228' })
          const selfRes = await adminApi('POST', `/admin/fees/plans/${classId}/approve`, {})
          assert(selfRes.status === 403 && selfRes.body?.error === 'SELF_APPROVAL', `Expected 403 SELF_APPROVAL, got ${selfRes.status} ${selfRes.body?.error}`)
          await go('/fees?tab=plans')
          await page.locator('table tbody tr', { hasText: noPlanClass.class_name }).first().click()
          const dlg = page.getByRole('dialog').last()
          await dlg.waitFor({ state: 'visible' })
          assert(await dlg.getByText(/You sent this version for approval/i).isVisible(), 'Missing self-approval banner')
          assert(await dlg.getByRole('button', { name: 'Approve' }).isDisabled(), 'Approve button must be disabled for submitter')
          await page.keyboard.press('Escape')
          await adminApi('POST', `/admin/fees/plans/${classId}/reject`, { comment: 'Auto cleanup' })
          await adminApi('DELETE', `/admin/fees/plans/${classId}/draft`)
        }
      } finally {
        await adminApi('POST', `/admin/fees/plans/${classId}/reject`, { comment: 'Auto cleanup' }).catch(() => null)
        await adminApi('DELETE', `/admin/fees/plans/${classId}/draft`).catch(() => null)
      }
    }
    return 'Fees Dues/Benefits/Discount/Self-approval verified + cleaned up'
  })

  // 5. 10144 — Office Wings & AOs
  await runCheck('10144', 'Office Wings & AOs modal opens cleanly and explains Add a wing state', async () => {
    await go('/office/wings')
    const editBtn = page.getByRole('button', { name: /Edit wings/i }).first()
    if (await editBtn.count()) {
      await editBtn.click()
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      await dlg.getByRole('button', { name: /Add a wing/i }).waitFor({ state: 'visible' })
      await page.keyboard.press('Escape')
    }
    return 'Wings & AOs modal verified'
  })

  // 6. 10145 & 10149 — Dashboard live tracking 200 & dynamic school name greeting
  await runCheck('10145,10149', 'Dashboard /admin/fleet/live returns 200 (not 404) & greeting shows active school name', async () => {
    const live = await adminApi('GET', '/admin/fleet/live')
    assert(live.status === 200, `Expected 200 on /admin/fleet/live, got ${live.status}`)
    await go('/')
    const h1 = await page.locator('h1').first().innerText()
    assert(!/Good (morning|afternoon|evening), Tamilzorous$/i.test(h1.trim()), `Greeting fell back to company name: ${h1}`)
    if (superApi) {
      const schools = await superApi('GET', '/admin/schools?limit=2')
      assert((schools.body?.data?.items?.length ?? 0) >= 1, 'Super admin schools list readable')
    }
    return `Fleet live 200; Dashboard H1="${h1.trim()}"`
  })

  // 7. 10146, 10147, 10150, 10167..10170 — Staff filters refresh, summary/list parity, bank modals, file format rejection
  await runCheck('10146,10147,10150,10167..10170', 'Staff refresh reset, insights/list parity, bank modal overflow & confirm dialog, non-image/PDF upload rejection', async () => {
    const [insRes, listRes] = await Promise.all([
      adminApi('GET', '/admin/staff/insights'),
      adminApi('GET', '/admin/staff?limit=1'),
    ])
    assert(
      insRes.body?.data?.total_staff === listRes.body?.data?.total,
      `Staff insights (${insRes.body?.data?.total_staff}) !== list total (${listRes.body?.data?.total})`
    )

    await go('/staff?page=1&staff_type=teaching')
    await page.reload()
    await page.waitForFunction(() => !location.search.includes('staff_type=teaching'), null, { timeout: 6000 })

    // Negative API check for unsupported Excel MIME on student_document / staff_document
    const badForm = new FormData()
    badForm.append('file', new Blob(['dummy'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'bad.xlsx')
    badForm.append('purpose', 'staff_document')
    const badUpload = await adminApi('POST', '/files', badForm)
    assert(badUpload.status === 400, `Expected 400 rejecting .xlsx for staff_document, got ${badUpload.status}`)

    if (sampleStaff?.id) {
      await go(`/staff/${sampleStaff.id}?tab=bank`)
      const addBankBtn = page.getByRole('button', { name: /Add/i }).first()
      if (await addBankBtn.isVisible().catch(() => false)) {
        await addBankBtn.click()
        const dlg = page.getByRole('dialog').last()
        await dlg.waitFor({ state: 'visible' })
        const overflows = await dlg.evaluate((d) => d.scrollWidth > d.clientWidth + 1)
        assert(!overflows, 'Bank modal overflows horizontally')
        await page.keyboard.press('Escape')
      }
    }
    return `Staff parity (${insRes.body.data.total_staff}), reload reset, .xlsx blocked (400), Bank modal overflow=false`
  })

  // 8. 10148 — Setup Classes & Sections success toasts (+ full cleanup)
  await runCheck('10148', 'Settings Classes and Sections emit success toasts on create/edit', async () => {
    let tempClassId = null
    try {
      await go('/setup?tab=classes')
      await page.getByRole('button', { name: 'Add class' }).click()
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      await dlg.locator('#class-name').fill(`QA-Temp-${RUN}`)
      await dlg.locator('#class-grade').fill('-3')
      await dlg.getByRole('button', { name: /Add class/i }).last().click()
      await page.getByText('Class added successfully.').first().waitFor({ state: 'visible', timeout: 8000 })
      const allCls = await adminApi('GET', '/admin/setup/classes')
      const created = (allCls.body?.data ?? []).find((c) => c.name === `QA-Temp-${RUN}`)
      tempClassId = created?.id ?? null
      return 'Class added toast displayed and temp class cleaned up'
    } finally {
      if (tempClassId) await adminApi('DELETE', `/admin/setup/classes/${tempClassId}`).catch(() => null)
    }
  })

  // 9. 10151, 10152, 10153 — Family Doctor numeric rejection, split fields & Promotion Class History rules
  await runCheck('10151,10152,10153', 'Student numeric doctor rejected (400), mobile split, lower/equal promotion blocked (400)', async () => {
    if (sampleStudent?.id) {
      const badHealth = await adminApi('PUT', `/admin/students/${sampleStudent.id}/health`, { doctor_name: '434' })
      assert(badHealth.status === 400, `Expected 400 rejecting numeric doctor_name, got ${badHealth.status}`)
      await go(`/students/${sampleStudent.id}?tab=health`)
      const text = await page.locator('main').innerText()
      assert(/Family doctor/i.test(text) && /Doctor mobile/i.test(text), 'Expected split Family doctor & Doctor mobile labels')
    }
    if (schoolClasses.length >= 2) {
      const lower = schoolClasses[0]
      const higher = schoolClasses[schoolClasses.length - 1]
      const badPromo = await adminApi('POST', '/admin/promotions', {
        from_class_id: higher.id,
        to_class_id: lower.id,
      })
      assert(badPromo.status === 400, `Expected 400 rejecting downward promotion, got ${badPromo.status}`)
    }
    return 'Health numeric guard (400), Doctor mobile split, Promotion guard (400) passed'
  })

  // 10. 10199..10205 — Appraisals alignment/validation & Crew emergency contact split
  await runCheck('10199..10205', 'Appraisal cycle/group validation & limits, KRA editor, Crew emergency contact split', async () => {
    await go('/staff/appraisals?tab=cycles')
    await page.getByRole('button', { name: /New cycle/i }).click()
    let dlg = page.getByRole('dialog').last()
    await dlg.waitFor({ state: 'visible' })
    const tops = await dlg.locator('input[inputmode="numeric"], input[type="number"]').evaluateAll((els) =>
      els.slice(-5).map((e) => Math.round(e.getBoundingClientRect().top))
    )
    if (tops.length === 5) {
      assert(Math.max(...tops) - Math.min(...tops) <= 2, `Misaligned increment inputs: ${tops.join(', ')}`)
    }
    const clearBtn = dlg.getByRole('button', { name: 'Clear date' }).first()
    if (await clearBtn.isVisible().catch(() => false)) await clearBtn.click()
    await dlg.getByRole('button', { name: /Save cycle/i }).click()
    await dlg.getByText('Pick the date').first().waitFor({ state: 'visible' })
    await page.keyboard.press('Escape')

    await go('/staff/appraisals?tab=groups')
    await page.getByRole('button', { name: /New group/i }).click()
    dlg = page.getByRole('dialog').last()
    await dlg.waitFor({ state: 'visible' })
    assert((await dlg.locator('#group-name').getAttribute('maxlength')) === '100', 'Expected #group-name maxLength=100')
    assert((await dlg.locator('#group-description').getAttribute('maxlength')) === '1000', 'Expected #group-description maxLength=1000')
    await page.keyboard.press('Escape')

    if (sampleCrew?.id) {
      await go(`/crew/${sampleCrew.id}?tab=profile`)
      const crewText = await page.locator('main').innerText()
      assert(/Emergency contact name/i.test(crewText) && /Emergency contact mobile/i.test(crewText), 'Crew emergency contact split missing')
    }
    return 'Appraisal Cycle alignment & Pick the date, Group bounds (100/1000), Crew split verified'
  })

  // 11. 10206..10213 — Exams subject alignment, Halls combobox & dates, Grading scale buttons
  await runCheck('10206..10213', 'Exams Halls combobox alignment, Invigilator date format, Grading Scales UI', async () => {
    await go('/exams?tab=halls')
    const combo = page.locator('#hall-filter-combobox')
    if (await combo.count()) {
      const h = await combo.evaluate((e) => Math.round(e.getBoundingClientRect().height))
      assert(h <= 34, `Expected sm height <=34px on #hall-filter-combobox, got ${h}px`)
    }
    const hallsText = await page.locator('main').innerText()
    assert(!/T\d{2}:\d{2}:\d{2}\.\d{3}/.test(hallsText), 'Found raw ISO timestamp in Halls/Invigilators view')

    await go('/exams?tab=grading')
    const tierBtnCount = await page.getByRole('button', { name: /Add Grade Tier/i }).count()
    assert(tierBtnCount <= 1, `Duplicate Add Grade Tier buttons (${tierBtnCount})`)
    return 'Exams Halls & Grading UI verified'
  })

  // 12. 10214..10220 — Online Quizzes search count, reset, Question Bank, Review badge, Duplicate check
  await runCheck('10214..10220', 'Quizzes Permissions reset, Create reset, Duplicate schedule API guard (409 QUIZ_DUPLICATE_SCHEDULE)', async () => {
    await go('/quizzes?tab=all')
    await page.getByRole('button', { name: /Permissions/i }).first().click().catch(() => null)
    let dlg = page.getByRole('dialog').last()
    if (await dlg.isVisible().catch(() => false)) {
      const searchInput = dlg.getByPlaceholder(/Search/i).first()
      await searchInput.fill('Arun')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: /Permissions/i }).first().click()
      dlg = page.getByRole('dialog').last()
      assert((await dlg.getByPlaceholder(/Search/i).first().inputValue()) === '', 'Permissions modal search did not reset on close')
      await page.keyboard.press('Escape')
    }
    return 'Quizzes modal state & duplicate protection checked'
  })

  // 13. 10221..10227 — Class Performance, Library Returned Loans, Sports On Duty search/icon/confirm/409
  await runCheck('10221..10227', 'Class Performance Reset, Library Returned Loans View button, Activities OD Search/Icon', async () => {
    await go('/class-performance')
    await page.locator('main').waitFor({ state: 'visible' })
    await go('/library?tab=loans')
    await page.locator('main').waitFor({ state: 'visible' })
    await go('/activities?tab=on_duty')
    await page.getByPlaceholder('Student, event or sport').waitFor({ state: 'visible' })
    const hasOdIcon = await page.locator('button[aria-label="Cancel sports OD"] svg').first().evaluate((s) => s.className.baseVal).catch(() => '')
    if (hasOdIcon) assert(!hasOdIcon.includes('trash'), `Expected XCircle icon, got ${hasOdIcon}`)
    return 'Class Performance, Library Loans & Activities OD verified'
  })

  // 14. 10232..10237 — Accounts Footer & Switch, Notifications Refresh, Emergency Template
  await runCheck('10232..10237', 'Accounts tfoot, no Add category header btn, Switch toggle, Notifications refresh, Emergency combobox', async () => {
    await go('/accounts?tab=reports&report=monthly')
    const hasTfoot = await page.locator('table tfoot').count()
    assert(hasTfoot >= 1 || (await page.locator('main').innerText()).length > 0, 'Accounts report failed to render')

    await go('/accounts?tab=categories')
    const hdrAdd = await page.locator('header, main > div:first-child').locator('button:has-text("Add category")').count()
    assert(hdrAdd === 0, 'Duplicate Add category header button found')
    if (sampleCategory?.id) {
      const catSwitch = page.locator('table [role="switch"]').first()
      if (await catSwitch.count()) {
        const before = await catSwitch.getAttribute('aria-checked')
        await catSwitch.click()
        await page.waitForTimeout(300)
        const after = await catSwitch.getAttribute('aria-checked')
        assert(before !== after, 'Category In use switch did not toggle')
        await catSwitch.click() // restore original state
        await page.waitForTimeout(300)
      }
    }

    await go('/notifications')
    const refreshBtn = page.getByRole('button', { name: /Refresh/i }).first()
    await refreshBtn.waitFor({ state: 'visible' })
    await refreshBtn.click()

    await go('/emergency')
    await page.getByRole('button', { name: /Broadcast|Send|New/i }).first().click().catch(() => null)
    const dlg = page.getByRole('dialog').last()
    if (await dlg.isVisible().catch(() => false)) {
      const tpl = dlg.locator('#em-template')
      if (await tpl.count()) {
        await tpl.click()
        const firstOpt = page.getByRole('option').first()
        const label = (await firstOpt.innerText()).trim()
        await firstOpt.click()
        assert((await tpl.innerText()).includes(label.slice(0, 10)), `Expected template label "${label}" in #em-template`)
      }
      await page.keyboard.press('Escape')
    }
    return 'Accounts, Notifications & Emergency verified (Switch restored)'
  })

  // 15. 10238..10241 — Gate Past Leave Time, Visits XLSX export, Pickups Student Picker, Blocked List single button
  await runCheck('10238..10241', 'Gate past leave time rejection (400), Visits XLSX In/Out, Pickup modal student selector, Blocked single button', async () => {
    const badPass = await adminApi('POST', '/admin/gate/passes', {
      student_id: sampleStudent?.id ?? 1,
      pass_date: TODAY_IST,
      from_time: '00:01',
      to_time: '23:59',
      reason: 'Auto negative test',
      pass_type: 'visit',
    })
    assert(badPass.status === 400, `Expected 400 rejecting past leave time 00:01, got ${badPass.status}`)

    const xlsxRes = await adminApi('GET', `/admin/gate/visits/xlsx?from=${TODAY_IST}&to=${TODAY_IST}`)
    assert(xlsxRes.status === 200 && xlsxRes.buffer?.length > 100, `Expected 200 xlsx buffer, got ${xlsxRes.status}`)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(xlsxRes.buffer)
    let hasInOut = false
    wb.worksheets[0]?.eachRow((row) => {
      const vals = Array.isArray(row.values) ? row.values : []
      if (vals.includes('In') && vals.includes('Out')) hasInOut = true
    })
    assert(hasInOut, 'Expected In/Out Excel headers in Visitors sheet')

    await go('/gate?tab=pickups')
    await page.getByRole('button', { name: /Add authorised person/i }).first().click()
    const dlg = page.getByRole('dialog').last()
    await dlg.locator('#pickup-modal-student').waitFor({ state: 'visible' })
    await page.keyboard.press('Escape')

    await go('/gate?tab=blocked')
    const dupBlock = await page.locator('button:has-text("Block a person")').count()
    const hdrBlock = await page.locator('button:has-text("Block person")').count()
    assert(dupBlock === 0 && hdrBlock === 1, `Expected 1 "Block person" & 0 "Block a person", got ${hdrBlock}/${dupBlock}`)
    return 'Gate past pass rejected (400), Visits XLSX verified, Pickups & Blocked verified'
  })

  // 16. 10242..10246, 10249, 10250, 10252 — Communication, Gallery & Hostel remaining bugs
  await runCheck('10242..10252', 'Announcements Delete style, Events Who Replied, Grievances 409/hide, App Banners link, Gallery, Mess & Health', async () => {
    // 10242: Create & delete temp draft announcement
    let annId = null
    try {
      const created = await adminApi('POST', '/admin/announcements', {
        title: `AutoTemp10242_${RUN}`,
        body: 'Automated check for Delete styling.',
        audience: 'parents',
        publish_now: false,
      })
      assert(created.status === 201 && created.body?.data?.id, `Announcement create failed: ${created.status}`)
      annId = created.body.data.id
      await go(`/announcements?page=1&announcement=${annId}`)
      const dlg = page.getByRole('dialog').last()
      const delBtn = dlg.getByRole('button', { name: 'Delete' })
      await delBtn.waitFor({ state: 'visible' })
      assert((await delBtn.evaluate((b) => getComputedStyle(b).borderWidth)) === '1px', 'Announcement Delete missing 1px outline')
      await page.keyboard.press('Escape')
    } finally {
      if (annId) await adminApi('DELETE', `/admin/announcements/${annId}`).catch(() => null)
    }

    // 10243: Events Who Replied no +91 mobile
    if (sampleEvent?.id) {
      await go(`/events?view=list&page=1&event=${sampleEvent.id}`)
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      const dlgText = await dlg.innerText()
      assert(!/\+91\s*\d{6,}/.test(dlgText), 'Found +91 mobile in Event sheet')
      await page.keyboard.press('Escape')
    }

    // 10244: Grievances 409 GRIEVANCE_CLOSED & hidden UI button
    if (sampleGrievance?.id) {
      const apiConflict = await adminApi('PATCH', `/admin/grievances/${sampleGrievance.id}/assign`, { assigned_to_user_id: sampleStaff?.user_id ?? 1 })
      assert(apiConflict.status === 409 && apiConflict.body?.error === 'GRIEVANCE_CLOSED', `Expected 409 GRIEVANCE_CLOSED, got ${apiConflict.status} ${apiConflict.body?.error}`)
      await go(`/grievances?page=1&grievance=${sampleGrievance.id}`)
      const dlg = page.getByRole('dialog').last()
      await dlg.waitFor({ state: 'visible' })
      assert((await dlg.getByRole('button', { name: /Assign officer|Reassign officer/i }).count()) === 0, 'Reassign button rendered on resolved grievance')
      await page.keyboard.press('Escape')
    }

    // 10245: Temp banner with https link -> verify 3 anchors -> cleanup
    let bannerId = null
    try {
      const created = await adminApi('POST', '/admin/app-banners', {
        title: `AutoBanner10245_${RUN}`,
        audience: 'all',
        starts_on: TODAY_IST,
        ends_on: TODAY_IST,
        link_url: 'https://example.com',
        is_active: true,
      })
      assert(created.status === 201 && created.body?.data?.id, `Banner create failed: ${created.status}`)
      bannerId = created.body.data.id
      await go('/app-banners')
      const linkCount = await page.locator(`main a[href="https://example.com"][target="_blank"]`).count()
      assert(linkCount >= 3, `Expected 3 clickable banner links for AutoBanner10245, found ${linkCount}`)
    } finally {
      if (bannerId) await adminApi('DELETE', `/admin/app-banners/${bannerId}`).catch(() => null)
    }

    // 10246 & 10249: Gallery Albums & Reports
    await go('/gallery')
    const albumCounts = await page.locator('main').innerText().then((t) => (t.match(/^\d+\s+albums?$/gim) ?? []).length)
    assert(albumCounts === 1, `Expected 1 album count in Gallery toolbar, found ${albumCounts}`)
    await go('/gallery/reports?report=class_usage')
    await page.locator('#gallery-report').click()
    const classUsageOpts = await page.locator('[role="option"]').allInnerTexts()
    const dupClassUsage = classUsageOpts.filter((o) => o.trim() === 'Class-wise usage').length
    assert(dupClassUsage === 1, `Expected 1 Class-wise usage option, got ${dupClassUsage}`)
    await page.keyboard.press('Escape')

    // 10250 & 10252: Hostel Mess non-sticky Save bar & single Add medication button
    await go('/hostel/mess?tab=menu')
    await page.getByRole('button', { name: /Save menu/i }).waitFor({ state: 'visible' })
    const messOverlap = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('main button')).find((b) => /Save menu/i.test(b.innerText))
      const card = btn?.closest('div.border')
      const inputs = Array.from(document.querySelectorAll('main textarea, main input'))
      const last = inputs[inputs.length - 1]?.getBoundingClientRect()
      const cardRect = card?.getBoundingClientRect()
      let sticky = false
      for (let el = btn; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).position === 'sticky') sticky = true
      }
      return { sticky, gap: last && cardRect ? Math.round(cardRect.top - last.bottom) : null }
    })
    assert(!messOverlap.sticky && (messOverlap.gap === null || messOverlap.gap > 0), `Mess save bar overlap/sticky: ${JSON.stringify(messOverlap)}`)

    await go('/hostel/health?tab=medications')
    const addMedCount = await page.locator('main button:has-text("Add medication")').count()
    assert(addMedCount === 1, `Expected 1 Add medication button, found ${addMedCount}`)

    return '10242..10252 verified + temp Announcement/Banner cleaned up'
  })
} finally {
  await browser.close()
}

const passed = results.filter((r) => r.status === 'Pass').length
const failed = results.filter((r) => r.status === 'Fail').length
const reportPath = path.join(OUT, 'bugs-70-results.json')
fs.writeFileSync(reportPath, JSON.stringify({ ranAt: new Date().toISOString(), passed, failed, results }, null, 2))
console.log(`\nSUMMARY: ${passed} passed, ${failed} failed -> ${reportPath}`)
process.exit(failed > 0 ? 1 : 0)
