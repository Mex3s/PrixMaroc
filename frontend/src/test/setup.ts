import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetSavedStorageForTests } from '../services/savedStorage'
import { clearSearchCache } from '../utils/searchCache'

afterEach(() => {
  cleanup()
  clearSearchCache()
  resetSavedStorageForTests()
})
