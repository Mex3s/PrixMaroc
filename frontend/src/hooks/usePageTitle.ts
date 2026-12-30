import { useEffect } from 'react'

/** Set the document title for the active page and restore it on unmount. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title

    return () => {
      document.title = previousTitle
    }
  }, [title])
}
