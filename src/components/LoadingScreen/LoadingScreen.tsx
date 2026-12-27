import { css, Theme } from '@emotion/react'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { faImage } from '@fortawesome/free-solid-svg-icons/faImage'
import { faLaptopCode } from '@fortawesome/free-solid-svg-icons/faLaptopCode'
import { faLightbulb } from '@fortawesome/free-solid-svg-icons/faLightbulb'
import { faMusic } from '@fortawesome/free-solid-svg-icons/faMusic'
import { faPaintbrush } from '@fortawesome/free-solid-svg-icons/faPaintbrush'
import { faWrench } from '@fortawesome/free-solid-svg-icons/faWrench'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useGetBoardGameCredits, useGetBoardGameName } from '@gamepark/react-client'
import { HTMLAttributes, useContext, useEffect, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { BackgroundTheme } from '../../css'
import { gameContext } from '../GameProvider'
import { ImagesProgress } from '../ImagesLoader'
import { Picture } from '../Picture'

export type LoadingScreenProps = {
  /** The box of the game, or several boxes: the one of the game first, then those of the extensions that are played, displayed beside it */
  gameBox?: string | string[]
  display: boolean
  /** What {@link ImagesLoader} reports: displays a progress bar, then a button to load again the images that could not be */
  progress?: ImagesProgress
} & HTMLAttributes<HTMLDivElement>

export const LoadingScreen = ({
                                gameBox = '/box-640.png',
                                display,
                                progress,
                                ...props
                              }: LoadingScreenProps) => {
  const game = useContext(gameContext).game
  const { ready: creditsReady } = useTranslation('credits', { useSuspense: false })
  const query = new URLSearchParams(window.location.search)
  const locale = query.get('locale') || 'en'
  const [box, ...extensionBoxes] = Array.isArray(gameBox) ? gameBox : [gameBox]
  const { name: boardGameName } = useGetBoardGameName(game, locale)
  const { credits } = useGetBoardGameCredits(game)
  const [includeInLayout, setIncludeInLayout] = useState(display)
  useEffect(() => {
    if (display) {
      setIncludeInLayout(true)
    } else {
      const timeout = setTimeout(() => setIncludeInLayout(false), fadeOutDuration)
      return () => clearTimeout(timeout)
    }
  }, [display])
  useEffect(() => {
    if (boardGameName) {
      document.title = boardGameName
    }
  }, [boardGameName])
  if (!includeInLayout) return null
  const authors = credits?.authors ?? []
  const artists = credits?.illustrators ?? []
  const graphicDesigners = credits?.graphics ?? []
  const publishers = credits?.publishers ?? []
  const developers = credits?.developers ?? []
  const musicians = credits?.musicians ?? []
  return (
    <div css={[loadingScreenStyle, !display && hiddenStyle]} {...props}>
      {extensionBoxes.length > 0 ? (
        <div css={[boxesStyle, extensionBoxes.length > 1 && severalStyle]}>
          <Picture css={boxStyle} src={box} alt={boardGameName ?? game}/>
          {extensionBoxes.map((src, index) => <Picture key={src} css={[boxStyle, extensionBoxStyle(index)]} src={src} alt=""/>)}
        </div>
      ) : (
        box && <Picture css={gameBoxStyle} src={box} alt={boardGameName ?? game}/>
      )}
      <h2 css={gameTitle}>{boardGameName ?? ' '}</h2>
      {creditsReady && (
        <p css={gamePeople}>
          <PeopleLine type="authors" people={authors} icon={faLightbulb} locale={locale}/>
          <PeopleLine type="artists" people={artists} icon={faPaintbrush} locale={locale}/>
          <PeopleLine type="graphics" people={graphicDesigners} icon={faImage} locale={locale}/>
          <PeopleLine type="publishers" people={publishers} icon={faWrench} locale={locale}/>
          <PeopleLine type="developers" people={developers} icon={faLaptopCode} locale={locale}/>
          <PeopleLine type="musicians" people={musicians} icon={faMusic} locale={locale}/>
        </p>
      )}
      {progress && <LoadingProgress {...progress} game={game}/>}
    </div>
  )
}

const LoadingProgress = ({ loaded, total, failed, retry, game }: ImagesProgress & { game: string }) => {
  // The texts of the platform, or those of the game when it brings its own
  const { t } = useTranslation(['common', game], { nsMode: 'fallback', useSuspense: false })
  // The other images may still arrive: the button only comes once nothing more is expected
  if (failed > 0 && loaded + failed === total) {
    return (
      <div css={failureStyle} role="alert">
        <p>{t('loading.images-failed', { count: failed, defaultValue: 'Some images could not be loaded.' })}</p>
        <button onClick={retry}>{t('loading.retry', { defaultValue: 'Reload' })}</button>
      </div>
    )
  }
  const percentage = total ? Math.round((100 * loaded) / total) : 0
  return (
    <div css={progressStyle} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
      <div style={{ width: `${percentage}%` }}/>
    </div>
  )
}

const PeopleLine = ({ type, icon, people, locale }: { type: string, icon: IconProp, people: string[], locale: string }) => {
  if (!people.length) return null
  const names = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(people)
  return <>
    <FontAwesomeIcon css={iconStyle} icon={icon}/>
    <Trans ns="credits" i18nKey={`${type}.n`} values={{ names }} components={[<strong/>]}/>
    <br/>
  </>
}

const fadeOutDuration = 2000

const loadingScreenStyle = (theme: Theme) => css`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
  font-size: 1vh;
  font-size: 1dvh;
  @media (max-aspect-ratio: 1) {
    font-size: 1vw;
    font-size: 1dvw;
  }
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: opacity ${fadeOutDuration}ms;
  pointer-events: none;
  ${backgroundCss(theme.root.background)};
  z-index: 1500;

  > * {
    z-index: 1;
  }
`

const gameBoxStyle = css`
  position: relative;
  width: 62em;
  height: 62em;
  margin-top: 7em;
  margin-bottom: 2em;
  filter: drop-shadow(1px 0 white) drop-shadow(0 1px white) drop-shadow(-1px 0 white) drop-shadow(0 -1px white);
`

/** The extensions step in front of the lower corners of the box on a vertical screen, and stand at its sides on a horizontal one */
const boxesStyle = css`
  position: relative;
  flex: none;
  width: 62em;
  height: 62em;
  margin-top: 7em;
  margin-bottom: 2em;
  /* With a single extension, both boxes are centered together */
  @media (min-aspect-ratio: 1) {
    left: 16em;
  }
  @media (max-aspect-ratio: 1) {
    margin-bottom: 26em;
  }
`

const severalStyle = css`
  @media (min-aspect-ratio: 1) {
    left: 0;
  }
`

const boxStyle = css`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center bottom;
  filter: drop-shadow(1px 0 white) drop-shadow(0 1px white) drop-shadow(-1px 0 white) drop-shadow(0 -1px white);
`

const extensionBoxStyle = (index: number) => {
  const row = Math.floor(index / 2)
  const side = index % 2 ? 'right' : 'left'
  return css`
    width: 38em;
    height: 41em;
    left: auto;
    ${side}: ${-39 - row * 20}em;
    @media (max-aspect-ratio: 1) {
      ${side}: ${-14 + row * 12}em;
      bottom: -25em;
    }
  `
}

const gameTitle = css`
  font-size: calc(5em * var(--gp-scale));
  margin: 0;
`

const gamePeople = css`
  font-size: calc(3em * var(--gp-scale));
`

const progressStyle = css`
  flex: none;
  width: 60em;
  height: 1.6em;
  margin-top: 1em;
  border-radius: 1em;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.6);
  padding: 0.3em;
  box-sizing: border-box;

  > div {
    height: 100%;
    border-radius: inherit;
    background: white;
    transition: width 0.3s;
  }
`

const failureStyle = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1em;
  margin-top: 1em;
  padding: 1.6em 2.4em 2em;
  border-radius: 1em;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  /* The screen lets everything through, but this */
  pointer-events: auto;

  > p {
    margin: 0;
    font-size: calc(3em * var(--gp-scale));
  }

  > button {
    padding: 0.4em 1.2em;
    border: 0;
    border-radius: 2em;
    background: white;
    color: black;
    font: inherit;
    font-size: calc(3.2em * var(--gp-scale));
    font-weight: bold;
    cursor: pointer;
  }
`

const iconStyle = css`
  min-width: 6em;
  position: relative;
`

const hiddenStyle = css`
  opacity: 0;
`

const backgroundCss = ({ image, overlay }: BackgroundTheme) => overlay ?
  css`
    background: linear-gradient(${overlay}, ${overlay}), url(${image}) center / cover, black;
  ` :
  css`
    background: url(${image}) center / cover, black;
  `
