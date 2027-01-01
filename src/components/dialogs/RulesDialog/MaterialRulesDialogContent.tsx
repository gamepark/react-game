import { css, keyframes, useTheme } from '@emotion/react'
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons/faChevronLeft'
import { faChevronRight } from '@fortawesome/free-solid-svg-icons/faChevronRight'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { isSameLocationArea, MaterialHelpDisplay, MaterialMoveBuilder, MaterialRules } from '@gamepark/rules-api'
import { FC, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useKeyDown, useMaterialContext, useMaterialDescription, usePlay, useRules } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { useLocators } from '../../../hooks/useLocators'
import { ItemContext, Locator, SortFunction } from '../../../locators'
import { useDialogBackdrop } from '../Dialog'
import { BottomBarNavigation } from './BottomBarNavigation'
import { helpDialogContentCss, portraitHelpContentCss, portraitHelpCss } from './RulesHelpDialogContent'
import displayHelp = MaterialMoveBuilder.displayHelp
import displayMaterialHelp = MaterialMoveBuilder.displayMaterialHelp

export type MaterialRulesDialogContentProps<Player extends number = number, MaterialType extends number = number, LocationType extends number = number> = {
  helpDisplay: MaterialHelpDisplay<Player, MaterialType, LocationType>
}

const useMaterialNavigation = <P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(helpDisplay: MaterialHelpDisplay<P, M, L>, context: ItemContext<P, M, L, R, V>) => {
  const rules = useRules<MaterialRules<P, M, L, R, V>>()!
  const play = usePlay()
  const helpItem = helpDisplay.item
  const locators = useLocators()!
  const material = useMemo(() => {
    if (!helpItem.location) return
    const itemOnSameLocation = rules
      .material(helpDisplay.itemType)
      .location((location) => isSameLocationArea(location, helpItem.location!))

    const locator = locators[helpItem.location.type] as Locator<P, M, L> | undefined
    const sorts: SortFunction[] = locator?.getNavigationSorts(context) ?? []
    if (!sorts.length) return
    return itemOnSameLocation.sort(...sorts)
  }, [rules.game])

  useKeyDown('ArrowRight', () => nextMove ? play(nextMove, { local: true }) : undefined)
  useKeyDown('ArrowLeft', () => previousMove ? play(previousMove, { local: true }) : undefined)

  const materialIndexes = useMemo(() => material?.getIndexes(), [material])

  if (!material || !materialIndexes) return { previous: undefined, next: undefined, currentIndex: 0, total: 0 }

  const currentIndex = materialIndexes.indexOf(helpDisplay.itemIndex!)
  const previous = material.index(materialIndexes[currentIndex - 1])
  const next = material.index(materialIndexes[currentIndex + 1])
  const previousMove = previous.length ? displayMaterialHelp(helpDisplay.itemType, previous.getItem(), previous.getIndex()) : undefined
  const nextMove = next.length ? displayMaterialHelp(helpDisplay.itemType, next.getItem(), next.getIndex()) : undefined

  return {
    previous: previousMove,
    next: nextMove,
    currentIndex,
    total: materialIndexes.length
  }

}

export const MaterialRulesDialogContent = <P extends number = number, M extends number = number, L extends number = number>(
  { helpDisplay }: MaterialRulesDialogContentProps<P, M, L>
) => {
  const play = usePlay()
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const context = useMaterialContext<P, M, L>()
  const description = useMaterialDescription<P, M, L>(helpDisplay.itemType)
  const itemContext: ItemContext<P, M, L> = { ...context, type: helpDisplay.itemType, index: helpDisplay.itemIndex!, displayIndex: helpDisplay.displayIndex! }
  const { previous, next, currentIndex, total } = useMaterialNavigation<P, M, L>(helpDisplay, itemContext)
  const closeDialog = () => play(displayHelp(undefined), { transient: true })
  if (!description) return null
  const item = helpDisplay.item
  const hasNavigation = previous || next
  // The arrows are drawn on both sides of the dialog: there is no room for them beside a panel
  const Navigation = theme.dialog.navigation ?? (isPortrait ? BottomBarNavigation : undefined)
  const onPrevious = previous ? () => play(previous, { transient: true }) : undefined
  const onNext = next ? () => play(next, { transient: true }) : undefined
  if (hasNavigation && Navigation) {
    return <div css={[navigationWrapper, isPortrait && portraitNavigationWrapper]}>
      <div css={[flex, navigationContent, isPortrait && portraitHelpCss, theme.dialog.helpLayout]}>
        <description.helpDisplay item={item} itemType={helpDisplay.itemType} itemIndex={helpDisplay.itemIndex} displayIndex={helpDisplay.displayIndex} closeDialog={closeDialog}/>
        <div css={[helpDialogContentCss, isPortrait && portraitHelpContentCss, theme.dialog.content]}>
          {description.help && <description.help {...helpDisplay} closeDialog={closeDialog}/>}
        </div>
      </div>
      <Navigation onPrevious={onPrevious} onNext={onNext} currentIndex={currentIndex} total={total}/>
    </div>
  }

  const backdrop = useDialogBackdrop()

  return <>
    <div css={[flex, hasNavigation && fullSize, isPortrait && portraitHelpCss, theme.dialog.helpLayout]}>
      <description.helpDisplay item={item} itemType={helpDisplay.itemType} itemIndex={helpDisplay.itemIndex} displayIndex={helpDisplay.displayIndex} closeDialog={closeDialog}/>
      <div css={[helpDialogContentCss, isPortrait && portraitHelpContentCss, theme.dialog.content]}>
        {description.help && <description.help {...helpDisplay} closeDialog={closeDialog}/>}
      </div>
    </div>
    {hasNavigation && backdrop && createPortal(
      <>
        {previous && <PreviousArrow onPrevious={() => play(previous, { transient: true })}/>}
        {next && <NextArrow onNext={() => play(next, { transient: true })}/>}
      </>,
      backdrop
    )}
  </>
}

type NextArrowProps = {
  onNext: () => void
}
const NextArrow: FC<NextArrowProps> = (props) => {
  const { onNext } = props
  return (
    <div tabIndex={2} css={[navigationArrow, nextArrow]} onClick={onNext}>
      <FontAwesomeIcon icon={faChevronRight}/>
    </div>
  )
}

type PreviousArrowProps = {
  onPrevious: () => void
}
const PreviousArrow: FC<PreviousArrowProps> = (props) => {
  const { onPrevious } = props
  return (
    <div tabIndex={1} css={[navigationArrow, previousArrow]} onClick={onPrevious}>
      <FontAwesomeIcon icon={faChevronLeft}/>
    </div>
  )
}

const navigationArrow = css`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background-color: var(--gp-dialog-bg);
  color: var(--gp-dialog-color);
  font-size: 3.2em;
  display: flex;
  align-items: center;
  border-radius: 1.4em;
  justify-content: center;
  box-shadow: 0 0 0.2em black;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`

const previousAnimation = keyframes`
  70% {
    left: -2.4em
  }
  100% {
    left: -1.7em;
  }
`

const previousArrow = css`
  padding: 0.7em 3em 0.7em 0.7em;
  left: -1.7em;

  &:focus:not(:active) {
    animation: ${previousAnimation} 0.2s forwards;
  }
`
const nextAnimation = keyframes`
  70% {
    right: -2.4em
  }
  100% {
    right: -1.7em;
  }
`

const nextArrow = css`
  padding: 0.7em 0.7em 0.7em 3em;
  right: -1.7em;

  &:focus:not(:active) {
    animation: ${nextAnimation} 0.2s forwards;
  }
`

const navigationWrapper = css`
  display: flex;
  flex-direction: column;
  max-height: 85vh;
  max-height: 85dvh;
  width: 80vw;
  width: 80dvw;
`

const portraitNavigationWrapper = css`
  max-height: inherit;
  width: auto;
`

const navigationContent = css`
  flex: 1;
  min-height: 0;
`

const flex = css`
  display: flex;
  padding: 3em 1em 3em 3em;
  max-width: inherit;
  max-height: inherit;
`

const fullSize = css`
  width: 80vw;
  width: 80dvw;
`
