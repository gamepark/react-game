import {
  inRange, listOptions, optionOrder, OptionRequirement, optionValueSpecs, OptionSpecV2, OptionsSpecV2, OptionValue, requirementHolds
} from '@gamepark/rules-api'

type ChosenOptions = Record<string, any>

/**
 * An option left to the spec refuses nothing: it is drawn afterwards, among the values that fit the ones chosen.
 * Neither does a set, since the panel only knows a part of it: the rest is drawn.
 */
const canHold = (requirement: OptionRequirement, chosen: ChosenOptions) => {
  const value = chosen[requirement.option]
  return value === undefined || Array.isArray(value) || requirementHolds(requirement, chosen)
}

/** The values of an option that can still lead to a game, given what is already chosen */
export const selectableValues = (option: OptionSpecV2, players: number, chosen: ChosenOptions): OptionValue[] =>
  optionValueSpecs(option)
    .filter(({ playerCount, requires }) => inRange(playerCount, players) && (requires ?? []).every((requirement) => canHold(requirement, chosen)))
    .map(({ value }) => value)

/** Without the choices that another choice, or the number of players, has made impossible since */
export const withoutStaleChoices = (spec: OptionsSpecV2, players: number, options: ChosenOptions): ChosenOptions => {
  const specOptions = Object.fromEntries(listOptions(spec).map(({ key, option }) => [key, option]))
  // What the spec does not declare belongs to the game's own dev options
  const chosen = Object.fromEntries(Object.entries(options).filter(([key]) => !specOptions[key]))
  for (const key of optionOrder(spec)) {
    const value = options[key]
    if (value === undefined) continue
    const values = selectableValues(specOptions[key], players, chosen)
    if (Array.isArray(value)) chosen[key] = value.filter((entry) => values.includes(entry))
    else if (values.includes(value)) chosen[key] = value
  }
  return chosen
}
