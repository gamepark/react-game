import { css, useTheme } from '@emotion/react'
import { MaterialMoveBuilder, RulesHelpDisplay } from '@gamepark/rules-api'
import { useContext } from 'react'
import { usePlay } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { gameContext } from '../../GameProvider'
import displayHelp = MaterialMoveBuilder.displayHelp

export type RulesHelpDialogContentProps = {
  helpDisplay: RulesHelpDisplay
}

export const RulesHelpDialogContent = (
  { helpDisplay }: RulesHelpDialogContentProps
) => {
  const play = usePlay()
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const context = useContext(gameContext)
  const RulesHelp = context.rulesHelp?.[helpDisplay.ruleId]
  return <div css={[helpDialogCss, isPortrait && portraitHelpCss, theme.dialog.helpLayout]}>
    <div css={[helpDialogContentCss, isPortrait && portraitHelpContentCss, theme.dialog.content]}>
      {RulesHelp ?
        <RulesHelp close={() => play(displayHelp(undefined), { transient: true })}/>
        : <>
          <h2>Missing help</h2>
          <p>Please provide some text to explain rule #{helpDisplay.ruleId}</p>
        </>
      }
    </div>
  </div>
}

const helpDialogCss = css`
  display: flex;
  padding: 3em;
  max-width: inherit;
  max-height: inherit;
`

/** A vertical screen: the picture above the text. Both scroll together */
export const portraitHelpCss = css`
  flex-direction: column;
  align-items: center;
  gap: 1.2em;
  padding: 3em 1.5em 1.6em;
  overflow-y: auto;
`

export const portraitHelpContentCss = css`
  flex: none;
  width: 100%;
  margin: 0;
  overflow: visible;
`

export const helpDialogContentCss = css`
  margin: 0 0.5em;
  padding: 0 0.5em;
  font-size: 2.4em;
  overflow: auto;
  flex: 1;

  > h2 {
    margin: 0 1em;
    text-align: center;
  }

  > p {
    white-space: break-spaces;
  }
`
