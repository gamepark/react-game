import { css, keyframes, useTheme } from '@emotion/react'
import { faChessPawn } from '@fortawesome/free-solid-svg-icons/faChessPawn'
import { faTrophy } from '@fortawesome/free-solid-svg-icons/faTrophy'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { GameMode, PLATFORM_URI, useGameSelector } from '@gamepark/react-client'
import { isCompetitive } from '@gamepark/rules-api'
import { CSSProperties, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { usePlayerIds, usePlayerName, useRankedPlayers, useRules } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { Avatar } from '../../Avatar'
import { GamePoints } from '../../GamePoints'
import { gameContext } from '../../GameProvider'
import { Medal } from '../../menus'
import { REVEAL_LINE_DURATION, REVEAL_SLIDE_DURATION, revealLineTime, ResultReveal, ResultText, useResultReveal } from '../../Scoring'
import { NavButton } from '../../menus/Menu/NavButton'
import { playUrl, usePlayAgainUrl } from '../../menus/Menu/usePlayUrl'
import { RestartTutorialButton } from '../../menus/RestartTutorialButton'
import { DialogProps } from '../Dialog'
import { DialogTitle } from '../DialogHeader'
import { RulesDialog } from '../RulesDialog'
import { helpDialogContentCss } from '../RulesDialog/RulesHelpDialogContent'
import { RematchSection } from './RematchSection'
import { usePlayerScoring, useScoringHeader, useScoringRevealLines } from './useScoringTable'

type Props = DialogProps & {
  openDialog: () => void
  close: () => void
}

const query = new URLSearchParams(window.location.search)
const locale = query.get('locale') || 'en'
const gameId = query.get('game')


export const ResultDialog = ({ openDialog, close, ...props }: Props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const rankedPlayers = useRankedPlayers()
  const context = useContext(gameContext)
  const rules = useRules()!
  const gameMode = useGameSelector((state) => state.gameMode)
  const tournament = useGameSelector((state) => state.tournament)
  const scoringCells = useScoringHeader()
  const playAgainUrl = usePlayAgainUrl()
  const reveal = useResultReveal()
  const revealLines = useScoringRevealLines()
  const seats = usePlayerIds()
  let row = (gameMode === GameMode.TOURNAMENT ? 3 : gameMode === GameMode.COMPETITIVE ? 2 : 1) + (scoringCells?.length ?? 0)

  const getButtons = (isSecondary: boolean) => {
    const buttonCss = [theme.dialog.buttons, isSecondary && theme.dialog.secondaryButtons]
    return <>
      {gameMode === GameMode.TOURNAMENT && tournament ?
        <NavButton css={buttonCss} url={`${PLATFORM_URI}/${locale}/board-games/${context.game}/tournaments/${tournament.number}`}>
          {t('result.tournament.link')}
        </NavButton>
        :
        <NavButton css={buttonCss} url={`${PLATFORM_URI}/${locale}/board-games/${context.game}`}>{t('Back to Game Park')}</NavButton>
      }
      {gameMode === GameMode.COMPETITIVE &&
        <NavButton css={buttonCss} url={playAgainUrl}>
          {t('Play again')}
        </NavButton>
      }
      {gameMode === GameMode.COMPETITIVE &&
        <NavButton css={buttonCss} url={`${PLATFORM_URI}/${locale}/board-games/${context.game}/ranking`}>
          {t('See overall ranking')}
        </NavButton>
      }
    </>
  }

  const tutorialButtons = <>
    <RestartTutorialButton css={theme.dialog.buttons}/>
    <NavButton css={theme.dialog.buttons} url={playUrl(locale, context.game)}>
      <FontAwesomeIcon icon={faChessPawn}/>{t('Play')}
    </NavButton>
  </>

  return (
    // RulesDialog wraps Dialog with the standard close button slot (theme.dialog.closeButton)
    // so the result popup shares the same chrome — and the same font-size context — as
    // the rules / extension dialogs. No more font-size: calc(3.2em * var(--gp-scale))
    // override here; the inherited theme.dialog.container handles sizing.
    <RulesDialog close={close} css={[style, isPortrait && portraitStyle, theme.result?.container]} {...props}>
      <div css={[helpDialogContentCss, scrollableContent, isPortrait && portraitContent, theme.dialog.content, theme.result?.content]}>
        <DialogTitle css={theme.result?.header}><ResultText dialog/></DialogTitle>
        <div css={[gridCss, row > 1 ? multiRows(rankedPlayers.length, row) : singleRow(rankedPlayers.length), isPortrait && portraitGrid, theme.result?.table]}>
          {row > 1 && <div css={stickyHeader}/>}
          {gameMode === GameMode.TOURNAMENT && <div css={[borderTopCss, left]}>{t('Tournament')}</div>}
          {(gameMode === GameMode.TOURNAMENT || gameMode === GameMode.COMPETITIVE) && <div css={[borderTopCss, left]}>{t('Ranking')}</div>}
          {scoringCells.map((cell, index) => {
            const line = revealLineProps(reveal, revealLines[index])
            return (
              <div css={[borderTopCss, left, line.css]} style={line.style} key={index}>
                {cell}
              </div>
            )
          })}
          {rankedPlayers.map((player, index) =>
            <PlayerDisplay key={index}
                           playerId={player.id}
                           gameMode={gameMode}
                           rank={isCompetitive(rules) && player.rank <= 3 ? player.rank : undefined}
                           border={row > 1}
                           reveal={reveal}
                           revealLines={revealLines}
                           shift={reveal.ranked ? 0 : seats.indexOf(player.id) - index}
            />)
          }
        </div>
        {gameMode === GameMode.TUTORIAL &&
          <p css={css`white-space: break-spaces;`}>{t('tuto.over')}</p>
        }
      </div>
      <footer css={[buttonLine, theme.dialog.footer, theme.result?.buttons, isPortrait && panelButtonsCss]}>
        {gameId === null ? getButtons(false) : <RematchSection openDialog={openDialog}>{getButtons}</RematchSection>}
        {gameMode === GameMode.TUTORIAL && tutorialButtons}
      </footer>
    </RulesDialog>
  )
}

const PlayerDisplay = ({ gameMode, playerId, rank, border, reveal, revealLines, shift }: {
  gameMode?: GameMode,
  playerId: any,
  rank?: number,
  border: boolean,
  reveal: ResultReveal,
  revealLines: (number | undefined)[],
  shift: number
}) => {
  const playerName = usePlayerName(playerId)
  const tournamentPoints = useGameSelector((state) => state.players.find(p => p.id === playerId)?.tournamentPoints ?? undefined)
  const playerData = usePlayerScoring(playerId)
  // During the reveal, the column stays at the place of the player in the turn order until the players are ranked
  const column = reveal.start === undefined ? undefined : { css: slideCss, style: { translate: `${shift * 100}% 0` } }
  return <>
    <div css={[relative, border && borderLeftCss, stickyHeader, column?.css]} style={column?.style}>
      <div css={avatarContainer}>
        <Avatar playerId={playerId} css={avatarCss}/>
        {rank !== undefined && <Medal rank={rank} css={[medalCss, reveal.start !== undefined && medalRevealCss(reveal)]}/>}
      </div>
      <span>{playerName}</span>
    </div>
    {gameMode === GameMode.TOURNAMENT &&
      <div css={[borderLeftCss, borderTopCss, centered, column?.css]} style={column?.style}>
        {tournamentPoints !== undefined && <><FontAwesomeIcon icon={faTrophy} css={trophyIconCss}/><span>+{tournamentPoints}</span></>}
      </div>
    }
    {(gameMode === GameMode.TOURNAMENT || gameMode === GameMode.COMPETITIVE) &&
      <div css={[borderLeftCss, borderTopCss, centered, column?.css]} style={column?.style}>
        <GamePoints playerId={playerId}/>
      </div>
    }
    {playerData.map((cell, index) => {
      const line = revealLineProps(reveal, revealLines[index])
      return (
        <div css={[borderLeftCss, borderTopCss, column?.css, line.css]} style={{ ...column?.style, ...line.style }} key={index}>
          {cell}
        </div>
      )
    })}
  </>
}

/**
 * A cell of a scoring line during the reveal: hidden until its line comes. The delay is counted from the start of the reveal,
 * so that a dialog opened again during the count shows the lines already revealed at once.
 */
const revealLineProps = (reveal: ResultReveal, line?: number): { css?: ReturnType<typeof css>, style?: CSSProperties } => {
  if (reveal.start === undefined || line === undefined) return {}
  const delay = revealLineTime(line) - (Date.now() - reveal.start)
  if (delay < -REVEAL_LINE_DURATION) return {}
  return { css: revealLineCss, style: { animationDelay: `${delay}ms` } }
}

const revealLine = keyframes`
  from {
    opacity: 0;
    transform: translateY(0.3em);
  }
  to {
    opacity: 1;
    transform: none;
  }
`

const revealLineCss = css`
  animation: ${revealLine} ${REVEAL_LINE_DURATION}ms ease-out both;
`

/** The columns slide from the turn order to the rank with the CSS translate property, which leaves transform to the lines */
const slideCss = css`
  transition: translate ${REVEAL_SLIDE_DURATION}ms ease-in-out;
`

/** The medals appear once the columns are in place */
const medalRevealCss = ({ ranked, slide }: ResultReveal) => css`
  opacity: ${ranked ? 1 : 0};
  transition: opacity 400ms ${ranked ? slide : 0}ms;
`

const centered = css`
  > * {
    justify-content: center;
  }
`

const style = css`
  text-align: center;
  max-height: 90vh;
  max-height: 90dvh;
  display: flex;
  flex-direction: column;
  /* Match the RulesDialog vertical padding: helpDialogCss in
     RulesHelpDialogContent wraps its content in a 3em-padding box,
     which is what gives every rules popup its consistent top breathing
     room. Mirroring it here keeps the ResultDialog visually aligned
     with the rest of the dialog family. The line of buttons brings
     its own space under it. */
  padding: 3em 3em 0;
`

const portraitStyle = css`
  max-height: calc(90vh - 4em);
  max-height: calc(90dvh - 4em);
  padding: 4em 0.8em 0;
`

/**
 * With many players, the table slides sideways and the rest of the result stays in place.
 * The same element scrolls both ways: a table with a scroll of its own would take its sticky header away with it.
 */
const portraitContent = css`
  margin: 0;
  font-size: 2.1em;
  overflow: auto;
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(min-content, 100%);
  align-content: start;

  > * {
    position: sticky;
    left: 0;
    width: 100cqw;
    min-width: 0;
  }

  > h2 {
    margin: 0 0 0.5em;
  }
`

const portraitGrid = css`
  && {
    position: static;
    width: auto;
    min-width: auto;
  }

  padding: 0.5em 0;

  > div {
    padding: 0.4em;
  }
`

const scrollableContent = css`
  overflow-y: auto;
  flex: 1;
  min-height: 0;

  > h2 {
    margin: 0 1em 0.5em;
    text-align: center;
  }
`

const stickyHeader = css`
  position: sticky;
  top: 0;
  background-color: var(--gp-dialog-bg);
  z-index: 1;
  padding-top: 0.3em;
  padding-bottom: 0.3em;
`

/** The table scrolls above the buttons, which are always visible. Same size as the content */
const buttonLine = css`
  flex: none;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5em 1em;
  padding: 0.6em 1em 0.8em;
  font-size: 2.4em;

  && > * {
    margin: 0;
  }

  /* The offer of a rematch is over the other buttons. It does not make the dialog wider */
  && > div[data-rematch] {
    flex: 1 0 100%;
    width: 0;
    margin-bottom: 0.5em;
  }
`

/**
 * On a vertical screen, the buttons are under the thumb and the table scrolls above them, as in the {@link MessageDialog}. They fill
 * their line. From the bottom up: the one that only leaves the game is the lowest.
 */
const panelButtonsCss = css`
  && {
    flex: none;
    box-sizing: border-box;
    display: flex;
    flex-wrap: wrap-reverse;
    gap: 0.6em;
    margin: 0;
    padding: 0.8em 1em calc(1em + env(safe-area-inset-bottom));
    font-size: calc(2.5em * var(--gp-scale));
  }

  && > * {
    flex: 1 1 auto;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
    min-height: 2.6em;
    margin: 0;
    font-size: 1.05em;
    touch-action: manipulation;
  }

  /* The rematch is over the other buttons, as wide as the dialog */
  && > [data-rematch] {
    order: 1;
    flex: 1 0 100%;
  }

  && > div[data-rematch] {
    flex-direction: column;
    gap: 0.6em;
    margin-bottom: 0.4em;

    > div {
      align-self: stretch;
    }

    button {
      flex: 1 1 0;
      min-height: 2.6em;
      font-size: 1em;
      touch-action: manipulation;
    }
  }
`

const gridCss = css`
  display: grid;
  grid-auto-flow: column;
  padding: 0.5em;

  > div {
    padding: 0.6em;
    /* A number beside a higher icon */
    align-content: center;
  }
`

const multiRows = (players: number, rows: number) => css`
  grid-template-columns: auto repeat(${players}, 1fr);
  grid-template-rows: repeat(${rows}, auto);
`

const singleRow = (players: number) => css`
  grid-template-columns: repeat(${players}, 1fr);
  justify-items: center;
`

const avatarContainer = css`
  position: relative;
  width: 3em;
  height: 3em;
  margin: auto auto 0.5em;
`

const avatarCss = css`
  position: relative;
  width: 3em;
  height: 3em;
`

const medalCss = css`
  width: 1.3em;
  height: 1.6em;
  fill: var(--gp-result-icon);
  position: absolute;
  top: -0.5em;
  left: -0.8em;
`

const relative = css`
  position: relative;
`

const borderLeftCss = css`
  border-left: 0.1em solid var(--gp-result-border);
`

const borderTopCss = css`
  border-top: 0.1em solid var(--gp-result-border);
`

const trophyIconCss = css`
  color: var(--gp-result-border);
`

const left = css`
  text-align: left;
`
