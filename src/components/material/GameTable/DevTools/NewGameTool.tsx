/** @jsxImportSource @emotion/react */
import { faRotateRight } from '@fortawesome/free-solid-svg-icons/faRotateRight'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { legalPlayerCounts, listOptions, optionValueKey, OptionsSpecV2, OptionValue } from '@gamepark/rules-api'
import { css } from '@emotion/react'
import { FC, Fragment, useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gameContext } from '../../../GameProvider/GameContext'
import { GameOption } from './DevToolsHub'
import { selectableValues, withoutStaleChoices } from './newGameOptions'
import {
  checkboxCss, checkLabelCss, goBtnCss, inlineRowCss, numberInputCss, optionsBoxCss, optionsToggleCss, seatGridCss, seatLabelCss, seatNameCss,
  seatsTitleCss, selectCss, stepBtnCss, toggleLabelCss, toggleRowCss, toolBtnCss, toolDescCss, toolIconCss, toolLabelCss, triStateCss
} from './devtools.css'

type NewGameToolProps = {
  exec: (action: () => void, msg: string) => void
  g: any
  gameOptions?: GameOption[]
}

/** What a player may be asked to be. Both are addressed as `players[i].<field>` by the local game API. */
const concepts = ['identities', 'teams'] as const
type Concept = typeof concepts[number]
const conceptField: Record<Concept, 'id' | 'team'> = { identities: 'id', teams: 'team' }

type StoredSetup = { players: number, options: Record<string, any>, seats: Record<string, any>[] }

const storageKey = (game: string) => `devtools.newGame.${game}`

/** Last setup used for this game, so a reload starts the next game the same way. Storage may be unavailable. */
const loadSetup = (game: string): Partial<StoredSetup> => {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(game)) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

/**
 * A boolean has three states here, not two: forced on, forced off, or left to the spec — which draws it.
 * A plain checkbox cannot say "off" without also meaning "draw it".
 */
const TriStateToggle: FC<{ value?: boolean, onChange: (value?: boolean) => void, label: string }> = ({ value, onChange, label }) => (
  <div css={toggleRowCss}>
    <span css={toggleLabelCss}>{label}</span>
    <button type="button" css={triStateCss} data-state={value === undefined ? 'random' : String(value)}
      title={value === undefined ? 'Random' : value ? 'On' : 'Off'} aria-label={`${label}: ${value === undefined ? 'random' : value ? 'on' : 'off'}`}
      onClick={() => onChange(value === undefined ? true : value ? false : undefined)}>
      {value === undefined ? '?' : value ? '✓' : '✗'}
    </button>
  </div>
)

export const NewGameTool: FC<NewGameToolProps> = ({ exec, g, gameOptions }) => {
  const { game, optionsSpec: gameSpec } = useContext(gameContext)
  // A front built against an older rules package still hands over a v1 spec, which reads nothing like a v2 one
  const optionsSpec = (gameSpec as OptionsSpecV2 | undefined)?.specVersion === 2 ? gameSpec as OptionsSpecV2 : undefined
  const [stored] = useState(() => loadSetup(game))
  const [players, setPlayers] = useState(stored.players ?? 2)
  const [options, setOptions] = useState<Record<string, any>>(stored.options ?? {})
  const [seats, setSeats] = useState<Record<string, any>[]>(stored.seats ?? [])
  const [showOptions, setShowOptions] = useState(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(game), JSON.stringify({ players, options, seats }))
    } catch {
      // Private window or blocked storage: the setup is simply not remembered.
    }
  }, [game, players, options, seats])
  // A v2 spec carries no text: the labels come from the game's own options document, served beside its
  // translations. Never suspend on it — a devtool must open even when that file is missing.
  const { t } = useTranslation('options', { useSuspense: false })

  const label = (key: string, fallback: string) => t(key, { defaultValue: fallback })

  /** Table sizes the spec allows — with teams that is not a range, it is 2, 4, 6. */
  const counts = useMemo<number[]>(() => {
    if (!optionsSpec) return Array.from({ length: 10 }, (_, index) => index + 1)
    const legal = legalPlayerCounts(optionsSpec)
    return legal.length ? legal : [optionsSpec.players.min]
  }, [optionsSpec])

  const specOptions = useMemo(() => (optionsSpec ? listOptions(optionsSpec) : []), [optionsSpec])

  /** The choices that still fit together: picking another expansion drops the scenario of the previous one. */
  const chosenOptions = useMemo(
    () => (optionsSpec ? withoutStaleChoices(optionsSpec, players, options) : options),
    [optionsSpec, players, options]
  )

  /** Only the concepts the spec declares, with the values still available at this table size. */
  const seatChoices = useMemo(() => {
    if (!optionsSpec) return []
    return concepts
      .filter((concept) => optionsSpec[concept])
      .map((concept) => ({
        concept,
        field: conceptField[concept],
        values: (optionsSpec[concept]!.values as any[]).map((value) => (typeof value === 'object' ? value.value : value)) as OptionValue[]
      }))
  }, [optionsSpec])

  const setPlayerCount = (count: number) => {
    setPlayers(count)
    setSeats((previous) => (previous.length > count ? previous.slice(0, count) : previous))
  }

  const step = (direction: 1 | -1) => {
    const index = counts.indexOf(players)
    const next = counts[Math.min(counts.length - 1, Math.max(0, (index < 0 ? 0 : index) + direction))]
    if (next !== undefined) setPlayerCount(next)
  }

  const setSeat = (index: number, field: string, value: any) => {
    setSeats((previous) => {
      const next = [...previous]
      while (next.length <= index) next.push({})
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const parse = (raw: string): OptionValue | undefined => (raw === '' ? undefined : isNaN(Number(raw)) ? raw : Number(raw))

  /**
   * What is handed to `game.new`.
   *
   * Only what was actually chosen: everything omitted is resolved by the spec, so leaving the panel
   * untouched still starts a real game rather than an empty one.
   */
  const buildOptions = () => {
    const chosen = Object.fromEntries(Object.entries(chosenOptions).filter(([, value]) => value !== undefined))
    const wishes = seats.some((seat) => Object.values(seat ?? {}).some((value) => value !== undefined))
    if (!Object.keys(chosen).length && !wishes) return players
    return { ...chosen, players: wishes ? Array.from({ length: players }, (_, index) => seats[index] ?? {}) : players }
  }

  const hasPanel = specOptions.length > 0 || seatChoices.length > 0 || !!gameOptions?.length

  return (
    <div css={toolBtnCss}>
      <span css={toolIconCss}><FontAwesomeIcon icon={faRotateRight}/></span>
      <span css={toolLabelCss}>New Game</span>
      <span css={toolDescCss}>Reset with N players</span>
      <div css={inlineRowCss}>
        <button css={stepBtnCss} aria-label="Fewer players" onClick={() => step(-1)}>-</button>
        <input type="number" min={counts[0]} max={counts[counts.length - 1]} value={players} aria-label="Players"
          onChange={e => setPlayerCount(parseInt(e.target.value) || counts[0])}
          css={numberInputCss} />
        <button css={stepBtnCss} aria-label="More players" onClick={() => step(1)}>+</button>
        {hasPanel && (
          <button css={optionsToggleCss} aria-expanded={showOptions} onClick={() => setShowOptions(o => !o)}>
            {showOptions ? '▾' : '▸'} Options
          </button>
        )}
        <button css={[goBtnCss, pushRightCss]}
          onClick={() => exec(() => g.new(buildOptions()), `New game ${players}p`)}>
          Go
        </button>
      </div>
      {showOptions && <div css={optionsBoxCss}>
        {specOptions.map(({ key, option }) => {
          const name = label(`option.${key}`, key)
          if (option.kind === 'boolean') {
            return <TriStateToggle key={key} label={name} value={chosenOptions[key]}
              onChange={value => setOptions(prev => ({ ...prev, [key]: value }))} />
          }
          const values = selectableValues(option, players, chosenOptions)
          if (option.kind === 'enum-set') {
            // A set is several values at once, so it is a row of checkboxes. The local API reads the
            // array as "these are in" and draws the rest.
            const picked: OptionValue[] = chosenOptions[key] ?? []
            return (
              <div key={key} css={toggleRowCss}>
                <span css={toggleLabelCss}>{name}</span>
                {values.map(value => (
                  <label key={optionValueKey(value)} css={checkLabelCss}>
                    <input type="checkbox" checked={picked.includes(value)} css={checkboxCss}
                      onChange={e => setOptions(prev => ({
                        ...prev,
                        [key]: e.target.checked ? [...picked, value] : picked.filter(entry => entry !== value)
                      }))} />
                    {label(`option.${key}.${optionValueKey(value)}`, optionValueKey(value))}
                  </label>
                ))}
              </div>
            )
          }
          return (
            <div key={key} css={toggleRowCss}>
              <span css={toggleLabelCss}>{name}</span>
              <select value={chosenOptions[key] ?? ''} aria-label={name} css={selectCss}
                onChange={e => setOptions(prev => ({ ...prev, [key]: parse(e.target.value) }))}>
                <option value="">—</option>
                {values.map(value => (
                  <option key={optionValueKey(value)} value={String(value)}>
                    {label(`option.${key}.${optionValueKey(value)}`, optionValueKey(value))}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
        {gameOptions?.map(opt => (
          <TriStateToggle key={opt.key} label={opt.label} value={options[opt.key]}
            onChange={value => setOptions(prev => ({ ...prev, [opt.key]: value }))} />
        ))}
        {seatChoices.map(({ concept, field, values }) => (
          <Fragment key={field}>
            <span css={seatsTitleCss}>{label(concept, concept)}</span>
            <div css={seatGridCss}>
              {Array.from({ length: players }, (_, index) => (
                <label key={index} css={seatLabelCss}>
                  <span css={seatNameCss}>P{index + 1}</span>
                  <select value={seats[index]?.[field] ?? ''} css={selectCss}
                    onChange={e => setSeat(index, field, parse(e.target.value))}>
                    <option value="">—</option>
                    {values.map(value => (
                      <option key={optionValueKey(value)} value={String(value)}>
                        {label(`${concept}.${optionValueKey(value)}`, optionValueKey(value))}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </Fragment>
        ))}
      </div>}
    </div>
  )
}

const pushRightCss = css`
  margin-left: auto;
`
