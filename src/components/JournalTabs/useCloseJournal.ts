import { createContext, useContext } from 'react'

export const CloseJournalContext = createContext<() => void>(() => {})

/**
 * Closes the panel of the chat and the history, for a line of the log that shows something on the table. Anywhere else, like in the live log, it does nothing.
 *
 * @example
 * const closeJournal = useCloseJournal()
 * return <PlayMoveButton move={changeView(view)} transient onPlay={closeJournal}>{t('See')}</PlayMoveButton>
 */
export const useCloseJournal = () => useContext(CloseJournalContext)
