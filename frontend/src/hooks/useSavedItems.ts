import { useSyncExternalStore } from 'react'
import {
  getSavedSnapshot,
  subscribeSavedStorage,
} from '../services/savedStorage'

/** Subscribe to the localStorage-backed saved products and searches. */
export function useSavedItems() {
  return useSyncExternalStore(
    subscribeSavedStorage,
    getSavedSnapshot,
    getSavedSnapshot,
  )
}
