import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calendarDaysOf,
  isOnCalendarDay,
  localCalendarDayOf,
  normalizeCalendarDay,
  prefillDatesFromDay,
} from './calendarDates.ts'
import { formatLocalDay } from './formatDate.ts'
import { defaultItemTypeForTema } from './itemType.ts'

test('normalizeCalendarDay keeps YYYY-MM-DD and strips time', () => {
  assert.equal(normalizeCalendarDay('2026-12-15'), '2026-12-15')
  assert.equal(normalizeCalendarDay('2026-12-15T09:00:00'), '2026-12-15')
  assert.equal(normalizeCalendarDay(''), null)
  assert.equal(normalizeCalendarDay(null), null)
})

test('calendarDaysOf is a start + due pair without duplicates', () => {
  assert.deepEqual(calendarDaysOf('2026-12-01', '2026-12-15'), [
    '2026-12-01',
    '2026-12-15',
  ])
  assert.deepEqual(calendarDaysOf('2026-12-15', '2026-12-15'), ['2026-12-15'])
  assert.deepEqual(calendarDaysOf(null, '2026-12-15'), ['2026-12-15'])
  assert.deepEqual(calendarDaysOf('2026-12-01', null), ['2026-12-01'])
})

test('isOnCalendarDay matches either date', () => {
  assert.equal(isOnCalendarDay('2026-12-01', '2026-12-15', '2026-12-01'), true)
  assert.equal(isOnCalendarDay('2026-12-01', '2026-12-15', '2026-12-15'), true)
  assert.equal(isOnCalendarDay('2026-12-01', '2026-12-15', '2026-12-08'), false)
})

test('prefillDatesFromDay sets both fields to the selected day', () => {
  assert.deepEqual(prefillDatesFromDay('2026-12-15'), {
    start_date: '2026-12-15',
    due_at: '2026-12-15',
  })
})

test('localCalendarDayOf keeps date-only values and uses local day of instants', () => {
  assert.equal(localCalendarDayOf('2026-12-15'), '2026-12-15')
  assert.equal(
    localCalendarDayOf('2026-06-15T12:00:00'),
    formatLocalDay(new Date('2026-06-15T12:00:00Z')),
  )
  assert.equal(localCalendarDayOf(null, new Date(2026, 4, 5, 23, 0, 0)), '2026-05-05')
})

test('type inherit copies Tema type for new items only (helper)', () => {
  assert.equal(defaultItemTypeForTema('bug_fix'), 'bug_fix')
  assert.equal(defaultItemTypeForTema('evo'), 'evo')
  assert.equal(defaultItemTypeForTema(null), null)
  assert.equal(defaultItemTypeForTema('mixed'), null)
})
