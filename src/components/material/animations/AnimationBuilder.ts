import { Interpolation, Theme } from '@emotion/react'
import { Animation, AnimationStep } from '@gamepark/react-client'
import { Coordinates, GridBoundaries, ItemMove, MaterialMove, MoveKind } from '@gamepark/rules-api'
import { ItemContext, Locator } from '../../../locators'
import { MaterialSoundConfig } from '../sound'
import { ItemAnimations } from './ItemAnimations'
import { MaterialAnimationContext, MaterialGameAnimationContext } from './MaterialGameAnimations'
import { MaterialAnimations } from './MaterialAnimations'
import { defaultElevation, ElevationConfig, Trajectory, Waypoint } from './Trajectory'

/**
 * Predicate function to determine if an animation configuration applies to a move.
 */
export type AnimationPredicate<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> =
  (move: MaterialMove<P, M, L, R, V>, context: MaterialAnimationContext<P, M, L>) => boolean

/**
 * A duration in milliseconds that depends on the move, for instance on how many items it moves.
 */
export type AnimationDuration<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> =
  (move: MaterialMove<P, M, L, R, V>, context: MaterialAnimationContext<P, M, L, R, V>) => number

/**
 * Fluent builder for configuring animations.
 * Use this to define duration, sound, and trajectory for animations.
 */
export class AnimationBuilder<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>
  extends ItemAnimations<P, M, L, R, V> {

  /** @internal Predicates to match moves */
  readonly predicates: AnimationPredicate<P, M, L, R, V>[] = []

  /** @internal Duration in milliseconds, or how to compute it */
  private _duration?: number | AnimationDuration<P, M, L, R, V>

  /** @internal Sound configuration */
  private _sound?: string | MaterialSoundConfig | false

  /** @internal Trajectory configuration */
  private _trajectory: Trajectory<P, M, L> | ((context: ItemContext<P, M, L, R, V>, move: MaterialMove<P, M, L, R>) => Trajectory<P, M, L>) = {}

  /** @internal Whether this animation plays after the move is applied */
  private _postMove = false

  /** @internal Custom item animation function */
  private _itemAnimation?: (context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>, boundaries: GridBoundaries) => Interpolation<Theme>

  /** @internal What is added to the item animation */
  private _extraCss?: (context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>) => Interpolation<Theme>

  /**
   * Add a predicate to filter which moves this configuration applies to.
   * All predicates must return true for the configuration to apply.
   */
  filter(predicate: AnimationPredicate<P, M, L, R, V>): this {
    this.predicates.push(predicate)
    return this
  }

  /**
   * Set the animation duration in milliseconds.
   * @param duration Duration in milliseconds, or a function that returns it for each move
   *
   * @example
   * ```ts
   * // The more cards, the longer
   * animations.configure(isMoveItemsAtOnce).duration(move => isMoveItemsAtOnce(move) ? 500 + move.indexes.length * 100 : 500)
   * ```
   */
  duration(duration: number | AnimationDuration<P, M, L, R, V>): this {
    this._duration = duration
    return this
  }

  /**
   * Get the configured duration in seconds. Undefined when it depends on the move: see {@link hasDuration}.
   */
  get durationSeconds(): number | undefined {
    return typeof this._duration === 'number' ? this._duration / 1000 : undefined
  }

  /**
   * Whether a duration is configured, fixed or computed for each move.
   */
  get hasDuration(): boolean {
    return this._duration !== undefined
  }

  /**
   * Set the sound to play during the animation.
   * @param sound Sound file path, configuration object, or false to disable
   */
  sound(sound: string | MaterialSoundConfig | false): this {
    this._sound = sound
    return this
  }

  /**
   * Get the sound configuration.
   */
  get soundConfig(): string | MaterialSoundConfig | false | undefined {
    return this._sound
  }

  /**
   * Set a custom item animation function.
   * This overrides the default position-based animation with fully custom keyframes.
   * @param fn Function that returns CSS animation for each item
   */
  itemAnimation(fn: (context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>, boundaries: GridBoundaries) => Interpolation<Theme>): this {
    this._itemAnimation = fn
    return this
  }

  /**
   * Add some CSS to the animation of each item that the move animates, without replacing its way.
   * It is applied on the wrapper of the item: `> *` is the item that the animation moves, and `> * > *` the wrapper of its content,
   * which can have an animation of its own meanwhile. The other items that the move displaces also receive it: return undefined to leave them as they are.
   * @param fn Function that returns the CSS to add for each item
   *
   * @example
   * ```ts
   * // The cards swing on their way
   * animations.configure(isToLocation(LocationType.Table)).extraCss(() => css`
   *   > * > * {
   *     animation: ${swing} 0.5s infinite;
   *   }
   * `)
   * ```
   */
  extraCss(fn: (context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>) => Interpolation<Theme>): this {
    this._extraCss = fn
    return this
  }

  /**
   * Skip this animation entirely (duration = 0).
   */
  skip(): this {
    this._duration = 0
    return this
  }

  /**
   * Make this animation play after the move is applied (AFTER_MOVE step).
   * By default, animations play before the move (BEFORE_MOVE step).
   * Useful for animating items that become visible only after the move.
   */
  postMove(): this {
    this._postMove = true
    return this
  }

  /**
   * Configure a complete trajectory with elevation and waypoints.
   * @param config Trajectory configuration
   */
  trajectory(config: Trajectory<P, M, L> | ((context: ItemContext<P, M, L, R, V>, move: MaterialMove<P, M, L, R>) => Trajectory<P, M, L>)): this {
    this._trajectory = config
    return this
  }

  /**
   * Get the trajectory configuration.
   */
  get trajectoryConfig(): Trajectory<P, M, L> | ((context: ItemContext<P, M, L, R, V>, move: MaterialMove<P, M, L, R>) => Trajectory<P, M, L>) {
    return this._trajectory
  }

  /**
   * Configure the elevation arc.
   * @param heightOrConfig Height in em, or full configuration object
   */
  arc(heightOrConfig?: number | ElevationConfig): this {
    return this.updateTrajectory(trajectory => {
      if (typeof heightOrConfig === 'number') {
        trajectory.elevation = { ...defaultElevation, height: heightOrConfig }
      } else if (heightOrConfig) {
        trajectory.elevation = heightOrConfig
      } else {
        trajectory.elevation = defaultElevation
      }
    })
  }

  /**
   * Disable elevation (flat movement).
   */
  flat(): this {
    return this.updateTrajectory(trajectory => { trajectory.elevation = false })
  }

  /**
   * Add a waypoint to pass through during the animation.
   * @param locatorOrCoordinates Locator instance or absolute coordinates
   * @param at Position in animation (0-1), default 0.5
   */
  via(locatorOrCoordinates: Locator<P, M, L> | Coordinates, at?: number): this
  via(waypoint: Waypoint<P, M, L>): this
  via(arg1: Locator<P, M, L> | Coordinates | Waypoint<P, M, L>, at: number = 0.5): this {
    return this.updateTrajectory(trajectory => {
      if (!trajectory.waypoints) trajectory.waypoints = []
      if (typeof arg1 === 'object' && 'at' in arg1) {
        // Full waypoint object
        trajectory.waypoints.push(arg1)
      } else if (typeof arg1 === 'object' && 'placeItem' in arg1) {
        // Locator instance
        trajectory.waypoints.push({ at, locator: arg1 as Locator<P, M, L> })
      } else if (typeof arg1 === 'object') {
        // Coordinates
        trajectory.waypoints.push({ at, coordinates: arg1 as Coordinates })
      }
    })
  }

  /**
   * Add multiple waypoints to pass through.
   * @param waypoints Array of waypoints
   */
  through(...waypoints: Waypoint<P, M, L>[]): this {
    return this.updateTrajectory(trajectory => {
      if (!trajectory.waypoints) trajectory.waypoints = []
      trajectory.waypoints.push(...waypoints)
    })
  }

  /**
   * Set the global easing function for the animation.
   * @param easing CSS easing function
   */
  easing(easing: string): this {
    return this.updateTrajectory(trajectory => { trajectory.easing = easing })
  }

  /**
   * Apply a mutation to the trajectory configuration. When the trajectory has
   * been set to a function (dynamic trajectory), the mutation is composed on
   * top of the function's result so chaining `.via()`, `.flat()`, etc. after
   * `.trajectory(fn)` correctly augments the dynamic trajectory instead of
   * silently discarding it.
   */
  private updateTrajectory(mutate: (trajectory: Trajectory<P, M, L>) => void): this {
    if (typeof this._trajectory === 'function') {
      const previous = this._trajectory
      this._trajectory = (context, move) => {
        const trajectory = previous(context, move)
        mutate(trajectory)
        return trajectory
      }
    } else {
      mutate(this._trajectory)
    }
    return this
  }

  /**
   * Check if this configuration matches a move.
   * @internal
   */
  matches(move: MaterialMove<P, M, L, R, V>, context: MaterialAnimationContext<P, M, L, R, V>): boolean {
    return this.predicates.every(predicate => predicate(move, context))
  }

  /**
   * Get the duration for this animation.
   * @internal
   */
  getDuration(move: MaterialMove<P, M, L, R, V>, context: MaterialGameAnimationContext<P, M, L, R, V>): number {
    const duration = typeof this._duration === 'function'
      ? this._duration(move, { ...this.getMaterialContext(context), action: context.action }) / 1000
      : this.durationSeconds
    if (this._postMove) {
      // Post-move animation: only return duration during AFTER_MOVE step
      if (context.step !== AnimationStep.AFTER_MOVE) return 0
      return duration ?? 1
    }
    // A move that is not an item displacement (start rule, custom move, local move…) has no "from" and no
    // "to": it is a pure pause in the timeline. It must be spent once, on the way in — the reducer asks for a
    // duration again at AFTER_MOVE and, on an undo, at BEFORE_UNDO / AFTER_UNDO, and answering the same
    // duration every time would play the pause two to four times over. `postMove()` is how a game asks for
    // that pause on the way out instead.
    if (move.kind !== MoveKind.ItemMove) return context.step === AnimationStep.BEFORE_MOVE ? duration ?? 0 : 0
    const trajectory = typeof this._trajectory === 'function' ? {} : this._trajectory
    return new MaterialAnimationsWithTrajectory<P, M, L, R, V>(duration, trajectory).getDuration(move, context)
  }

  /**
   * Get the item animation CSS.
   * @internal
   */
  getItemAnimation(context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>, boundaries: GridBoundaries): Interpolation<Theme> {
    const itemAnimation = this.getBaseItemAnimation(context, animation, boundaries)
    // An item without any animation keeps none
    const extraCss = itemAnimation && this._extraCss?.(context, animation)
    return extraCss ? [itemAnimation, extraCss] : itemAnimation
  }

  private getBaseItemAnimation(context: ItemContext<P, M, L, R, V>, animation: Animation<MaterialMove<P, M, L, R, V>>, boundaries: GridBoundaries): Interpolation<Theme> {
    if (this._itemAnimation) {
      return this._itemAnimation(context, animation, boundaries)
    }
    const trajectory = typeof this._trajectory === 'function' ? this._trajectory(context, animation.move) : this._trajectory
    return new MaterialAnimationsWithTrajectory<P, M, L>(this.durationSeconds, trajectory).getItemAnimation(context, animation, boundaries)
  }
}

/**
 * Extended MaterialAnimations that supports trajectory configuration.
 * @internal
 */
class MaterialAnimationsWithTrajectory<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>
  extends MaterialAnimations<P, M, L, R, V> {

  constructor(
    duration: number | undefined,
    trajectory: Trajectory<P, M, L>
  ) {
    // `duration` is forwarded untouched as the shuffle duration and as the create-at-once duration too:
    // undefined keeps each of their defaults, while an explicitly configured duration also applies to the
    // shuffles and to the bulk creations this builder matches. Configuring a duration on a CreateAtOnce move
    // is the only way to see it animated at all, since it animates nothing by default.
    super({ duration, trajectory, shuffleDuration: duration, createAtOnceDuration: duration })
  }
}

// ==========================================
// Predicate helpers
// ==========================================

/**
 * Create a predicate that matches moves by the current player.
 */
export function isMyMove<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(): AnimationPredicate<P, M, L, R, V> {
  return (_, context) => context.player === context.action.playerId
}

/**
 * Create a predicate that matches moves during a specific rule.
 * @param ruleId The rule ID to match
 */
export function isRule<P extends number = number, M extends number = number, L extends number = number>(ruleId: number): AnimationPredicate<P, M, L> {
  return (_, context) => context.rules.game.rule?.id === ruleId
}

/**
 * Create a predicate that matches moves for a specific material type.
 * @param materialType The material type to match
 */
export function isMaterial<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(materialType: M): AnimationPredicate<P, M, L, R, V> {
  return (move) => move.kind === MoveKind.ItemMove && move.itemType === materialType
}

/**
 * Create a predicate that matches a specific item move type.
 * @param moveType The item move type to match
 */
export function isMoveType<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  moveType: ItemMove<P, M, L>['type']
): AnimationPredicate<P, M, L, R, V> {
  return (move) => move.kind === MoveKind.ItemMove && move.type === moveType
}

/**
 * Create a predicate that matches moves from a specific location type.
 * @param locationType The source location type to match
 */
export function isFromLocation<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(locationType: L): AnimationPredicate<P, M, L, R, V> {
  return (move, context) => {
    if (move.kind !== MoveKind.ItemMove) return false
    const item = context.rules.material(move.itemType).getItem('itemIndex' in move ? move.itemIndex : 0)
    return item?.location?.type === locationType
  }
}

/**
 * Create a predicate that matches moves to a specific location type.
 * @param locationType The destination location type to match
 */
export function isToLocation<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(locationType: L): AnimationPredicate<P, M, L, R, V> {
  return (move) => {
    if (move.kind !== MoveKind.ItemMove) return false
    return 'location' in move && move.location?.type === locationType
  }
}

// ==========================================
// Predicate combinators
// ==========================================

/**
 * Combine predicates with AND logic (all must match).
 */
export function and<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  ...predicates: AnimationPredicate<P, M, L, R, V>[]
): AnimationPredicate<P, M, L, R, V> {
  return (move, context) => predicates.every(p => p(move, context))
}

/**
 * Combine predicates with OR logic (any must match).
 */
export function or<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  ...predicates: AnimationPredicate<P, M, L, R, V>[]
): AnimationPredicate<P, M, L, R, V> {
  return (move, context) => predicates.some(p => p(move, context))
}

/**
 * Negate a predicate.
 */
export function not<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  predicate: AnimationPredicate<P, M, L, R, V>
): AnimationPredicate<P, M, L, R, V> {
  return (move, context) => !predicate(move, context)
}
