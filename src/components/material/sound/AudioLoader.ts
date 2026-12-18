import { MaterialSoundConfig } from './MaterialSoundConfig'

type PlayingSound = { sourceNode?: AudioBufferSourceNode, gainNode: GainNode, volume: number }

export class AudioLoader {
  private audioContext: AudioContext
  private sources: { url: string, id: string }[] = []
  private readonly buffers: { [id: string]: AudioBuffer }
  /** Only the sounds that actually played are here, so every entry has its gain node: mute and unmute rely on it. */
  private sounds: { [id: string]: PlayingSound }
  private muted: boolean = false

  constructor() {
    this.audioContext = createAudioContext()
    this.buffers = {}
    this.sounds = {}
  }

  /**
   * Fetch and decode every sound, and resolve once they have all been tried.
   *
   * A sound that cannot be fetched or decoded is reported and skipped, never rethrown. Callers wait on this
   * promise to take the loading screen down — `onSoundsLoad` — so a rejection here does not degrade the sound,
   * it strands the player on the loading screen forever. One missing file must cost its own sound and nothing
   * else, which matters all the more now that the framework gives materials sounds the game never listed and
   * may not have published yet.
   */
  public async load(sources: (string | MaterialSoundConfig)[]): Promise<any> {
    this.sources = sources.map((s) => typeof s === 'string' ? { id: s, url: s } : { id: s.sound, url: s.sound })
    if (!sources.length) return Promise.resolve()
    return Promise.all(this.sources.map(async source => {
      try {
        const response = await fetch(new Request(source.url))
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        this.buffers[source.id] = await this.audioContext.decodeAudioData(await response.arrayBuffer())
      } catch (error) {
        console.warn(`Could not load sound ${source.url}`, error)
      }
    }))
  }

  public play(soundConfig: string | MaterialSoundConfig) {
    const config = typeof soundConfig === 'string' ? new MaterialSoundConfig(soundConfig) : soundConfig
    const id = config.sound

    // A sound whose file failed to load — or is not decoded yet — has no buffer. Playing on regardless would start
    // a source node with a null buffer, which never fires `ended` and leaks a node per move for the rest of the
    // game. Nothing is recorded for it either: an entry without a gain node is what made mute() throw, and the
    // whole game crash with it.
    if (!this.buffers[id]) return
    // A delayed sound can fall due after its component unmounted, when nobody can mute it any more
    if (this.audioContext.state === 'closed') return

    const volume = config.volume ?? 1
    const sound = this.sounds[id] ??= { gainNode: this.createGainNode(), volume }
    sound.volume = volume
    sound.sourceNode = this.audioContext.createBufferSource()
    sound.sourceNode.buffer = this.buffers[id]
    sound.sourceNode.loop = config.loop ?? false
    sound.sourceNode.playbackRate.value = config.speed ?? 1
    sound.sourceNode.connect(sound.gainNode)
    sound.gainNode.gain.value = this.muted ? 0 : volume

    if (config.duration !== Infinity) {
      sound.sourceNode.start(0, config.startsAt ?? 0, config.duration)
    }
  }

  private createGainNode() {
    const gainNode = this.audioContext.createGain()
    gainNode.connect(this.audioContext.destination)
    return gainNode
  }

  public status() {
    return this.audioContext.state
  }

  public loop(sound: string | MaterialSoundConfig) {
    return this.play(sound)
  }

  public volume(id: string, volume: number) {
    const sound = this.sounds[id]
    if (!sound) return
    sound.volume = volume
    sound.gainNode.gain.value = this.muted ? 0 : volume
  }

  public resume() {
    return this.audioContext.resume()
  }

  /**
   * Mute is a simple volume = 0 because suspending the audio context only create a "pause" on sound
   */
  public mute() {
    this.muted = true
    Object.values(this.sounds).forEach(sound => {
      sound.gainNode.gain.value = 0
    })
  }

  public unmute() {
    this.muted = false
    Object.values(this.sounds).forEach(sound => {
      // The volume itself, not `|| 1`: a sound set to 0 stays silent when the player turns the sound back on
      sound.gainNode.gain.value = sound.volume
    })
  }

  /**
   * Stop every sound and release the audio context, once the component owning this loader unmounts.
   *
   * An unmounted loader no longer hears the mute button, so whatever it still plays — a loop, a delayed sound —
   * would go on whatever the player chooses. Browsers also cap the number of live contexts.
   */
  public close() {
    if (this.audioContext.state === 'closed') return
    this.audioContext.close().catch(() => undefined)
    this.sounds = {}
  }

  /**
   * Give a closed loader a new audio context. React's StrictMode unmounts and remounts the effects of a
   * component while keeping its memoized values, so the very loader that was closed is needed again. The
   * decoded buffers are kept: an AudioBuffer is not tied to the context that decoded it.
   */
  public reopen() {
    if (this.audioContext.state !== 'closed') return
    this.audioContext = createAudioContext()
  }
}

const createAudioContext = (): AudioContext => new (window.AudioContext || (window as any).webkitAudioContext)()
