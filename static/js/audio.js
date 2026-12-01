/**
 * Audio System for Tic-Tac-Toe Game
 * Generates game sounds using Web Audio API
 * Respects browser audio permissions and localStorage preferences
 */

class GameAudio {
  constructor() {
    this.audioContext = null;
    this.soundsEnabled = this.loadSoundPreference();
    this.hasUserInteraction = false;
    this.isWinSoundPlaying = false;
    this.isLoseSoundPlaying = false;
    this.isDrawSoundPlaying = false;
    this.isRestartSoundPlaying = false;
    
    // Initialize on first user interaction
    if (typeof document !== 'undefined') {
      this.setupUserInteractionListener();
    }
  }

  /**
   * Setup listener for first user interaction to initialize audio context
   */
  setupUserInteractionListener() {
    const initAudio = () => {
      this.initializeAudioContext();
      this.hasUserInteraction = true;
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
    };
    
    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('keydown', initAudio, { once: true });
  }

  /**
   * Initialize Web Audio API context
   */
  initializeAudioContext() {
    if (this.audioContext) return;
    
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContext();
    } catch (error) {
      console.warn('Web Audio API not supported:', error);
    }
  }

  /**
   * Load sound preference from localStorage
   */
  loadSoundPreference() {
    const stored = localStorage.getItem('ticTacToeSoundEnabled');
    return stored !== null ? stored === 'true' : true; // Default to enabled
  }

  /**
   * Save sound preference to localStorage
   */
  saveSoundPreference(enabled) {
    localStorage.setItem('ticTacToeSoundEnabled', enabled);
  }

  /**
   * Toggle sound on/off
   */
  toggleSound() {
    this.soundsEnabled = !this.soundsEnabled;
    this.saveSoundPreference(this.soundsEnabled);
    return this.soundsEnabled;
  }

  /**
   * Helper to play a tone
   * @param {number} frequency - Frequency in Hz
   * @param {number} duration - Duration in seconds
   * @param {number} volume - Volume 0-1
   * @param {string} waveform - 'sine', 'square', 'sawtooth', or 'triangle'
   */
  playTone(frequency, duration, volume = 0.3, waveform = 'sine') {
    if (!this.soundsEnabled || !this.audioContext) return;

    try {
      const ctx = this.audioContext;
      const now = ctx.currentTime;
      
      // Create oscillator
      const osc = ctx.createOscillator();
      osc.type = waveform;
      osc.frequency.value = frequency;
      
      // Create gain node for volume control
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      // Connect and play
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (error) {
      console.warn('Error playing tone:', error);
    }
  }

  /**
   * Helper to play multiple tones in sequence
   * @param {Array} notes - Array of {frequency, duration, volume}
   */
  playSequence(notes) {
    if (!this.soundsEnabled || !this.audioContext) return;

    try {
      let time = this.audioContext.currentTime;
      notes.forEach(note => {
        setTimeout(() => {
          this.playTone(note.frequency, note.duration, note.volume, note.waveform);
        }, (time - this.audioContext.currentTime) * 1000);
        time += note.duration;
      });
    } catch (error) {
      console.warn('Error playing sequence:', error);
    }
  }

  /**
   * MOVE SOUND - Clean click when player clicks a cell
   */
  playMoveSound() {
    // Short, clean click: high-pitched beep
    this.playTone(800, 0.08, 0.25, 'sine');
  }

  /**
   * X PLACEMENT SOUND - Subtle sound when X is placed
   */
  playXSound() {
    // X sound: slightly lower, quick beep
    this.playTone(650, 0.12, 0.2, 'sine');
  }

  /**
   * O PLACEMENT SOUND - Subtle sound when O is placed
   */
  playOSound() {
    // O sound: different tone, slightly longer
    this.playTone(550, 0.15, 0.2, 'sine');
  }

  /**
   * WIN SOUND - Satisfying victory sound
   */
  playWinSound() {
    if (this.isWinSoundPlaying) return;
    this.isWinSoundPlaying = true;
    
    // Ascending triumphant chord: plays 3 notes in quick succession
    const notes = [
      { frequency: 523.25, duration: 0.1, volume: 0.25 }, // C5
      { frequency: 659.25, duration: 0.1, volume: 0.25 }, // E5
      { frequency: 783.99, duration: 0.35, volume: 0.3 },  // G5
    ];
    
    this.playSequence(notes);
    
    setTimeout(() => {
      this.isWinSoundPlaying = false;
    }, 700);
  }

  /**
   * LOSE SOUND - Short losing/failure sound
   */
  playLoseSound() {
    if (this.isLoseSoundPlaying) return;
    this.isLoseSoundPlaying = true;
    
    // Descending sad tones
    const notes = [
      { frequency: 523.25, duration: 0.1, volume: 0.2 }, // C5
      { frequency: 440, duration: 0.2, volume: 0.22 },   // A4
      { frequency: 349.23, duration: 0.25, volume: 0.25 }, // F4
    ];
    
    this.playSequence(notes);
    
    setTimeout(() => {
      this.isLoseSoundPlaying = false;
    }, 700);
  }

  /**
   * DRAW SOUND - Neutral draw sound
   */
  playDrawSound() {
    if (this.isDrawSoundPlaying) return;
    this.isDrawSoundPlaying = true;
    
    // Neutral, balanced tones
    const notes = [
      { frequency: 440, duration: 0.12, volume: 0.22 }, // A4
      { frequency: 440, duration: 0.08, volume: 0.22 }, // A4 (repeat)
      { frequency: 494.88, duration: 0.25, volume: 0.24 }, // B4
    ];
    
    this.playSequence(notes);
    
    setTimeout(() => {
      this.isDrawSoundPlaying = false;
    }, 600);
  }

  /**
   * RESTART SOUND - Subtle restart sound
   */
  playRestartSound() {
    if (this.isRestartSoundPlaying) return;
    this.isRestartSoundPlaying = true;
    
    // Quick refresh sound: two subtle beeps
    const notes = [
      { frequency: 587.33, duration: 0.08, volume: 0.2 }, // D5
      { frequency: 659.25, duration: 0.12, volume: 0.2 }, // E5
    ];
    
    this.playSequence(notes);
    
    setTimeout(() => {
      this.isRestartSoundPlaying = false;
    }, 400);
  }
}

// Create global audio instance
const gameAudio = new GameAudio();
