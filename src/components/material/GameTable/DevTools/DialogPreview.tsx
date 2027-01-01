/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react'
import { GamePageState, PlayerQuitReason } from '@gamepark/react-client'
import { Component, FC, MouseEvent, PropsWithChildren, useContext, useMemo, useState } from 'react'
import { Provider, useStore } from 'react-redux'
import { InlineDialogContext } from '../../../dialogs/Dialog'
import { FailuresDialog } from '../../../dialogs/FailuresDialog'
import { ResultDialog } from '../../../dialogs/ResultDialog'
import { BugReportDialog } from '../../../menus/BugReport/BugReportDialog'
import { EjectPlayerDialog } from '../../../menus/EjectPlayer/EjectPlayerDialog'
import { FullscreenDialog } from '../../../menus/Fullscreen/FullscreenDialog'
import { GiveUpDialog } from '../../../menus/GiveUpButton/GiveUpDialog'
import { MenuPanel } from '../../../menus/Menu/MenuPanel'
import { backdrop, displayBackdrop } from '../../../menus/menuCss'
import { PlayerQuitDialog } from '../../../menus/PlayerQuit/PlayerQuitDialog'
import { TimeStatsDialog } from '../../../menus/TimeStatsButton/TimeStatsDialog'
import { galleryErrorCss } from './devtools.css'
import { DialogPreviewId, getPreviewState } from './previewState'

type DialogPreviewProps = {
  id: DialogPreviewId
  /** Without it, the error is written in place of the dialog */
  onError?: (error: Error) => void
}

/**
 * A real dialog of the interface, with the theme of the game, outside the situation it is made for.
 * It reads a copy of the state of the game, and whatever it dispatches only closes it: nothing reaches the game.
 * Among the others in the gallery, it stays open.
 */
export const DialogPreview: FC<DialogPreviewProps> = ({ id, onError }) => {
  const gameStore = useStore<GamePageState>()
  const inline = useContext(InlineDialogContext)
  const [state] = useState(() => getPreviewState(gameStore.getState(), id))
  const [open, setOpen] = useState(true)
  const store = useMemo(() => {
    const shownState = open ? state : { ...state, failures: [] }
    return {
      ...gameStore,
      getState: () => shownState,
      subscribe: () => () => {},
      dispatch: (action: any) => {
        if (!inline) setOpen(false)
        return action
      }
    } as typeof gameStore
  }, [gameStore, state, open, inline])
  return (
    <PreviewErrorBoundary onError={onError}>
      <Provider store={store}>
        <PreviewedDialog id={id} state={state} open={open} close={() => !inline && setOpen(false)}/>
      </Provider>
    </PreviewErrorBoundary>
  )
}

type PreviewedDialogProps = { id: DialogPreviewId, state: GamePageState, open: boolean, close: () => void }

const PreviewedDialog: FC<PreviewedDialogProps> = ({ id, state, open, close }) => {
  switch (id) {
    case 'menu':
    case 'menuGameOver':
      return <MenuPreview gameOver={id === 'menuGameOver'} open={open} close={close}/>
    case 'giveUp':
    case 'lastPlayer':
      return <GiveUpDialog open={open} onClose={close}/>
    case 'eject':
    case 'ejectSoon':
      return <EjectPlayerDialog open={open} close={close}/>
    case 'playerQuit':
    case 'playerEjected': {
      const opponent = state.players.find(player => player.id !== state.playerId)
      if (!opponent) return null
      const quitReason = id === 'playerEjected' ? PlayerQuitReason.Ejected : PlayerQuitReason.GiveUp
      // In a local game nobody has a user: without this one, the opponent would be taken for the player
      return <PlayerQuitDialog player={{ ...opponent, userId: 'preview', quit: true, quitReason }} open={open} onClose={close}/>
    }
    case 'bugReport':
      return <BugReportDialog open={open} onClose={close} submit={() => Promise.resolve()}/>
    case 'bugReportError':
      return <BugReportDialog open={open} onClose={close} submit={() => Promise.reject(new Error('Preview'))}/>
    case 'timeStats':
      return <TimeStatsDialog open={open} onClose={close}/>
    case 'result':
      return <ResultDialog open={open} openDialog={() => {}} close={close}/>
    case 'moveForbidden':
    case 'networkError':
    case 'gameNotFound':
      return <FailuresDialog onBackdropClick={close}/>
    case 'flipScreen':
      return open ? <FullscreenDialog backdropCss={alwaysDisplayedCss} onBackdropClick={close}/> : null
  }
}

/** Its buttons only close it: some of them would leave the page, or reach the game */
const MenuPreview: FC<{ gameOver: boolean, open: boolean, close: () => void }> = ({ gameOver, open, close }) => {
  const inline = useContext(InlineDialogContext)
  const onClickCapture = (event: MouseEvent) => {
    event.stopPropagation()
    close()
  }
  return (
    <>
      {!inline && <div css={[backdrop, open && displayBackdrop]} onClick={close}/>}
      {/* The dialogs of its buttons are closed: in the gallery, they would be drawn inside */}
      <InlineDialogContext.Provider value={false}>
        <MenuPanel open={open} gameOver={gameOver} hasFullscreen couldUndo={!gameOver} couldEject={!gameOver} canGiveUp={!gameOver}
                   canPlayAgain={gameOver} goToRanking={gameOver} onClickCapture={onClickCapture} style={{ position: inline ? 'relative' : 'fixed' }}/>
      </InlineDialogContext.Provider>
    </>
  )
}

/** A dialog that cannot be drawn, for example the scores of a game that is not over, must not take the game down with it */
class PreviewErrorBoundary extends Component<PropsWithChildren<Pick<DialogPreviewProps, 'onError'>>, { error?: Error }> {
  state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    this.props.onError?.(error)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return this.props.onError ? null : <div css={galleryErrorCss}>Cannot be displayed now: {error.message}</div>
  }
}

/** This dialog is only for a phone held upright */
const alwaysDisplayedCss = css`
  display: flex;
`
