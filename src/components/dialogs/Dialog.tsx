import { css, Interpolation, keyframes, ThemeProvider, useTheme } from '@emotion/react'
import { createContext, HTMLAttributes, MouseEventHandler, useCallback, useContext, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useIsPortrait } from '../../hooks/useScreen'

const DialogBackdropContext = createContext<HTMLDivElement | null>(null)

export const useDialogBackdrop = () => useContext(DialogBackdropContext)

/** Inside this context, the dialogs are drawn where they are, always open and without backdrop: the dev tools show them all together */
export const InlineDialogContext = createContext(false)

export type DialogProps = {
  open: boolean
  backdropCss?: Interpolation<any>,
  onBackdropClick?: MouseEventHandler<HTMLDivElement>
  transitionDelay?: number
  rootId?: string
  /** From one side of the window to the other, at the bottom: it slides up instead of growing */
  isPanel?: boolean
} & HTMLAttributes<HTMLDivElement>

export const Dialog = ({ children, open, backdropCss, onBackdropClick, transitionDelay = 0.3, rootId = 'root', isPanel = false, ...props }: DialogProps) => {
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const inline = useContext(InlineDialogContext)
  const [wrapperElement, setWrapperElement] = useState<HTMLDivElement | null>(null)
  const wrapperRef = useCallback((node: HTMLDivElement | null) => setWrapperElement(node), [])
  const [display, setDisplay] = useState(open)
  // When we open the dialog with use-long-press, Chrome mobile generates a click event on the backdrop even though the pointer down event
  // was done before the dialog existed. It causes the dialog to close immediately. We prevent any backdrop click for 300ms to workaround this issue.
  const [justDisplayed, setJustDisplayed] = useState(false)

  useEffect(() => {
    if (open) {
      setDisplay(true)
      setJustDisplayed(true)
      const timeout = setTimeout(() => setJustDisplayed(false), 300)
      return () => clearTimeout(timeout)
    } else {
      const timeout = setTimeout(() => setDisplay(false), transitionDelay * 1000)
      return () => clearTimeout(timeout)
    }
  }, [open, transitionDelay])

  if (!display && !inline) return null

  const root = document.getElementById(rootId)
  if (!root) {
    console.error('Dialog cannot be displayed because this element id does not exists:', rootId)
    return null
  }

  // Layered button styling for buttons rendered inside this dialog:
  //   1. dialogButtonBaseCss   — structural rules (padding, font-weight,
  //                              border-radius, ...). Always applied so
  //                              games never lose layout when they only
  //                              tweak colours.
  //   2. theme.buttons         — game-wide button recipe override.
  //   3. theme.dialog.buttons  — dialog-specific override.
  // Falls back to onSurfaceButtonCss visuals via ThemeButton when the
  // game does not provide any theme.buttons.
  const resolvedDialogButtonsCss = [dialogButtonBaseCss, theme.buttons, theme.dialog.buttons]
  const [show, hideDialog] = isPanel ? [panelShow, panelHide] : [dialogShow, dialogHide]
  const dialogContent = (
    <div onClick={event => event.stopPropagation()} css={[dialogCss, isPortrait && portraitDialogCss, open || inline ? (theme.dialog.openAnimation ?? show(transitionDelay)) : (theme.dialog.closeAnimation ?? hideDialog(transitionDelay)), theme.dialog.container, isPanel && panelCss]} {...props}>
      {children}
    </div>
  )

  const themedDialog = (
    <ThemeProvider theme={t => ({ ...t, buttons: resolvedDialogButtonsCss })}>
      <div ref={wrapperRef} css={[dialogWrapperCss, isPanel && panelWrapperCss]}>
        <DialogBackdropContext.Provider value={wrapperElement}>
          {dialogContent}
        </DialogBackdropContext.Provider>
      </div>
    </ThemeProvider>
  )

  if (inline) return themedDialog

  return createPortal(
    <div css={[backdropStyle(transitionDelay), isPanel && panelBackdropCss, !open && hide(transitionDelay), backdropCss]} onClick={event => !justDisplayed && onBackdropClick?.(event)}>
      {themedDialog}
    </div>,
    root
  )
}

// Structural base — applied to every button rendered inside a Dialog
// regardless of the active theme. Games override visuals via
// theme.buttons / theme.dialog.buttons but always inherit the
// structural rules (padding, border-radius, cursor, ...) from here so
// they don't have to redeclare them.
const dialogButtonBaseCss = css`
  cursor: pointer;
  padding: 0.3em 0.9em;
  border-radius: 2em;
  border: 0.05em solid currentColor;
  color: inherit;
  background: transparent;
  font-weight: 600;

  &:focus { outline: none; }

  &:disabled {
    color: #555555;
    border-color: #555555;
    cursor: auto;
    opacity: 0.5;
  }
`

/** The size of the texts comes from the height of a vertical screen: on a very high one, they must still fit in its width */
const portraitDialogCss = css`
  max-width: 94vw;
  max-width: 94dvw;
  font-size: min(1em, 1.8vw);
`

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`

const fadeOut = keyframes`
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
`

const backdropStyle = (transitionDelay: number) => css`
  position: fixed;
  top: 0;
  width: 100vw;
  width: 100dvw;
  height: 100vh;
  height: 100dvh;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1100;
  transition: opacity ${transitionDelay}s;
  animation: ${fadeIn} ${transitionDelay}s forwards;
  display: flex;
  align-items: center;
  justify-content: center;
`

const hide = (transitionDelay: number) => css`
  animation: ${fadeOut} ${transitionDelay}s forwards;
  pointer-events: none;
`

const scaleIn = keyframes`
  from {
    opacity: 0;
    scale: 0.92;
  }
  to {
    opacity: 1;
    scale: 1;
  }
`

const scaleOut = keyframes`
  from {
    opacity: 1;
    scale: 1;
  }
  to {
    opacity: 0;
    scale: 0.92;
  }
`

const dialogShow = (transitionDelay: number) => css`
  animation: ${scaleIn} ${transitionDelay}s ease-out forwards;
`

const dialogHide = (transitionDelay: number) => css`
  animation: ${scaleOut} ${transitionDelay}s ease-in forwards;
`

const slideUp = keyframes`
  from {
    translate: 0 100%;
  }
  to {
    translate: 0 0;
  }
`

const slideDown = keyframes`
  from {
    translate: 0 0;
  }
  to {
    translate: 0 100%;
  }
`

const panelShow = (transitionDelay: number) => css`
  animation: ${slideUp} ${transitionDelay}s ease-out forwards;
`

const panelHide = (transitionDelay: number) => css`
  animation: ${slideDown} ${transitionDelay}s ease-in forwards;
`

const panelBackdropCss = css`
  align-items: flex-end;
`

const panelWrapperCss = css`
  width: 100%;
`

/**
 * Whatever the size that the game gives to its dialogs, a panel touches the sides and the bottom of the window.
 * The same round corners for all of them: the radius that a game gives to its windows, in em, is not seen on a phone.
 */
const panelCss = css`
  && {
    width: auto;
    max-width: none;
    border-radius: min(4.5vw, 24px) min(4.5vw, 24px) 0 0;
  }
`

const dialogWrapperCss = css`
  position: relative;
`

const dialogCss = css`
  position: relative;
  z-index: 1;
  background-color: var(--gp-dialog-bg);
  color: var(--gp-dialog-color);
  padding: 1em;
  border-radius: 1em;
  box-shadow: 0 0 0.2em black;
`
