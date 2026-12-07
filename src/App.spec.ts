import { describe, expect, it } from 'vitest'
import { isMaintenanceEnabled } from '@/util/maintenance'

describe('App maintenance mode', () => {
  it.each([
    ['true', true],
    ['false', false],
    [undefined, false]
  ])('sets maintenance mode to %s', (value, enabled) => {
    expect(isMaintenanceEnabled(value)).toBe(enabled)
  })
})
