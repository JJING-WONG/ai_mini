import { describe, expect, test, vi } from 'vitest'
import { recoverPendingTransactions, saveDataSnapshot } from '../src/repositories/transactionRepository.js'
import { emptyOnboarding } from '../src/repositories/onboardingRepository.js'

const createdAt = '2026-11-08T00:00:00.000Z'
const item = { id: 'item-recovery', templateId: null, spaceId: 'kitchen', name: '복구 대상', intervalDays: 14, modelName: '', specification: '', image: null, memo: '', createdAt }
const validData = () => ({ spaces: [{ id: 'kitchen', name: '주방' }], items: [item], histories: [{ id: 'history-recovery', itemId: item.id, managedAt: '2026-10-26', type: 'initial', productUsed: '', memo: '', createdAt }], onboarding: { ...emptyOnboarding, completed: true } })
const rawSnapshot = data => Object.fromEntries(Object.entries(data).map(([name, value]) => [name, JSON.stringify(value)]))
function storage(data, journalKey, before) {
  const entries = new Map(Object.entries(rawSnapshot(data)).map(([name, value]) => [`homeguide:${name}`, value]))
  if (journalKey) entries.set(journalKey, JSON.stringify({ version: 1, before }))
  return { entries, getItem: key => entries.get(key) ?? null, setItem: vi.fn((key, value) => entries.set(key, String(value))), removeItem: vi.fn(key => entries.delete(key)) }
}

for (const journalKey of ['homeguide:pending-data', 'homeguide:pending-onboarding']) {
  describe(journalKey, () => {
    test.each([
      ['JSON 문법 손상', before => { before.items = 'broken JSON' }],
      ['null 문자열', before => { before.items = 'null' }],
      ['공간 형식 손상', before => { before.spaces = '{}' }],
      ['항목 형식 손상', before => { before.items = JSON.stringify([{ ...item, intervalDays: 0 }]) }],
      ['기록 날짜 손상', before => { before.histories = JSON.stringify([{ ...validData().histories[0], managedAt: '2026-02-29' }]) }],
      ['온보딩 형식 손상', before => { before.onboarding = JSON.stringify({ completed: 'yes' }) }],
      ['공간 참조 누락', before => { before.spaces = null }],
      ['항목 참조 누락', before => { before.items = '[]' }],
    ])('%s 시 정상 데이터와 복구 정보를 모두 보존한다', (_, corrupt) => {
      const before = rawSnapshot(validData())
      corrupt(before)
      const store = storage(validData(), journalKey, before)
      const original = new Map(store.entries)
      expect(() => recoverPendingTransactions(() => store)).toThrow()
      expect(store.entries).toEqual(original)
      expect(store.setItem).not.toHaveBeenCalled()
      expect(store.removeItem).not.toHaveBeenCalled()
    })
    test('유효한 원본은 정확히 복원하고 성공 후 복구 정보만 제거한다', () => {
      const old = validData()
      const current = { ...old, items: [{ ...item, name: '변경 중' }], histories: [] }
      const before = rawSnapshot(old)
      const store = storage(current, journalKey, before)
      recoverPendingTransactions(() => store)
      for (const [name, value] of Object.entries(before)) expect(store.getItem(`homeguide:${name}`)).toBe(value)
      expect(store.getItem(journalKey)).toBeNull()
    })
    test('원래 없던 키는 기본값으로 검증하되 복원 결과에도 없는 상태로 유지한다', () => {
      const before = { spaces: null, items: null, histories: null, onboarding: null }
      const store = storage(validData(), journalKey, before)
      recoverPendingTransactions(() => store)
      expect(store.entries.size).toBe(0)
    })
  })
}

test('손상된 현재 원본으로 새 복구 정보를 만들거나 쓰기를 시작하지 않는다', () => {
  const store = storage(validData())
  store.entries.set('homeguide:items', 'broken JSON')
  const original = new Map(store.entries)
  expect(() => saveDataSnapshot(validData(), () => store)).toThrow()
  expect(store.entries).toEqual(original)
  expect(store.setItem).not.toHaveBeenCalled()
  expect(store.removeItem).not.toHaveBeenCalled()
})
