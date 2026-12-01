const MIN_TICK_INTERVAL_SECONDS = 0.025;
const TICK_FREQUENCY_HZ = 1800;
const TICK_END_FREQUENCY_RATIO = 0.6;
const TICK_DURATION_SECONDS = 0.04;
const TICK_VOLUME = 0.12;
const PITCH_VARIATION = 0.06;
const SILENT_VOLUME = 0.0001;

/** The "tic" of the flapper hitting a peg, synthesized with WebAudio so that no audio file has to be hosted. */
export class TickSound {
	#audioContext = null;
	#isMuted;
	#lastTickSeconds = -Infinity;

	constructor(isMuted) {
		this.#isMuted = isMuted;
	}

	setMuted(isMuted) {
		this.#isMuted = isMuted;
	}

	/** Creates or resumes the audio context: browsers only allow it from a user gesture, such as the click on "Spin". */
	prepare() {
		if (this.#audioContext === null) {
			this.#audioContext = new AudioContext();
		}
		if (this.#audioContext.state === "suspended") {
			this.#audioContext.resume();
		}
	}

	/** Plays one tick, unless muted, not prepared yet, or too soon after the previous one (the wheel can pass hundreds of pegs per second). */
	tick() {
		if (this.#isMuted || this.#audioContext === null) {
			return;
		}
		const now = this.#audioContext.currentTime;
		if (now - this.#lastTickSeconds < MIN_TICK_INTERVAL_SECONDS) {
			return;
		}
		this.#lastTickSeconds = now;
		this.#playTick(now);
	}

	#playTick(startSeconds) {
		const endSeconds = startSeconds + TICK_DURATION_SECONDS;
		const startFrequency = TICK_FREQUENCY_HZ * (1 + (Math.random() * 2 - 1) * PITCH_VARIATION);

		const oscillator = this.#audioContext.createOscillator();
		oscillator.type = "triangle";
		oscillator.frequency.setValueAtTime(startFrequency, startSeconds);
		oscillator.frequency.exponentialRampToValueAtTime(startFrequency * TICK_END_FREQUENCY_RATIO, endSeconds);

		const gain = this.#audioContext.createGain();
		gain.gain.setValueAtTime(TICK_VOLUME, startSeconds);
		gain.gain.exponentialRampToValueAtTime(SILENT_VOLUME, endSeconds);

		oscillator.connect(gain).connect(this.#audioContext.destination);
		oscillator.start(startSeconds);
		oscillator.stop(endSeconds);
	}
}
