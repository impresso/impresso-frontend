import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  claimExport,
  EXPORT_COOLDOWN_MS,
  isDuplicateExport,
  resetExportClaims
} from './exportGuard'

const start = 1_000_000
const afterCooldown = start + EXPORT_COOLDOWN_MS + 1

describe('exportGuard', () => {
  beforeEach(() => {
    resetExportClaims()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('blocks an identical export during the cooldown', () => {
    expect(claimExport('a', start)).not.toBeNull()
    expect(claimExport('a', start + 1)).toBeNull()
    expect(claimExport('b', start + 1)).not.toBeNull()
    expect(claimExport('a', afterCooldown)).not.toBeNull()
  })

  it('allows a new attempt as soon as the export has failed', () => {
    claimExport('a', start)!()
    expect(claimExport('a', start + 1)).not.toBeNull()
  })

  it('keeps the claim of a newer export when an older one fails late', () => {
    const releaseOld = claimExport('a', start)!
    claimExport('a', afterCooldown)
    releaseOld()
    expect(isDuplicateExport('a', afterCooldown + 1)).toBe(true)
  })
})
