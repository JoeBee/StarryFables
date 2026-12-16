/**
 * Starry Fables — Local Storytelling Audio & Celestial Chimes Engine
 * Uses browser Web Speech API (100% local/offline capable) with sentence-by-sentence
 * narration for reliability across mobile browsers and synchronized read-along highlighting,
 * plus procedural Web Audio API starlight chimes.
 */

const StoryAudio = (() => {
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let audioCtx = null;

  let voices = [];
  let selectedVoiceURI = '';
  let rate = 0.96;
  let chimesEnabled = true;

  // Narration playback state
  let currentConstellation = null;
  let sentences = [];
  let currentIndex = -1;
  let state = 'idle'; // 'idle' | 'playing' | 'paused'
  let sessionId = 0; // Prevents stale callbacks from cancelled utterances
  let nextTimer = null;

  let onSentenceCallback = null;
  let onStateCallback = null;
  let onVoicesCallback = null;

  /**
   * Split a story into readable sentences while keeping intro line warm.
   */
  function splitSentences(text) {
    const cleaned = (text || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    const matches = cleaned.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
    return (matches || [cleaned]).map((s) => s.trim()).filter(Boolean);
  }

  /**
   * Score voices to pick a pleasant, warm English storyteller by default.
   */
  function pickBestVoice(list) {
    if (!list || !list.length) return null;
    if (selectedVoiceURI) {
      const exact = list.find((v) => v.voiceURI === selectedVoiceURI);
      if (exact) return exact;
    }

    const english = list.filter((v) => /^en/i.test(v.lang));
    const pool = english.length ? english : list;

    const preferredNames = [
      /natural/i,
      /aria|jenny|guy|samantha|karen|moira|daniel|serena|tessa/i,
      /google us english|google uk english/i,
      /zira|david|mark/i,
    ];

    for (const pattern of preferredNames) {
      const match = pool.find((v) => pattern.test(v.name));
      if (match) return match;
    }
    return pool.find((v) => v.localService) || pool[0];
  }

  function loadVoices() {
    if (!synth) return [];
    const list = synth.getVoices();
    if (list && list.length) {
      voices = list;
      if (onVoicesCallback) onVoicesCallback(voices);
    }
    return voices;
  }

  if (synth) {
    loadVoices();
    if (typeof synth.onvoiceschanged !== 'undefined') {
      synth.onvoiceschanged = loadVoices;
    }
  }

  function setState(newState) {
    state = newState;
    if (onStateCallback) {
      onStateCallback({
        state,
        constellation: currentConstellation,
        sentenceIndex: currentIndex,
        totalSentences: sentences.length,
      });
    }
  }

  function speakCurrentSentence(activeSession) {
    if (activeSession !== sessionId || state !== 'playing') return;
    if (currentIndex >= sentences.length) {
      currentIndex = -1;
      setState('idle');
      if (onSentenceCallback) onSentenceCallback(-1, sentences);
      return;
    }

    const text = sentences[currentIndex];
    if (onSentenceCallback) onSentenceCallback(currentIndex, sentences);

    if (!synth) {
      // Fallback visual read-along pacing if browser has no TTS
      const readMs = Math.max(2600, Math.min(7000, text.length * 62 / rate));
      nextTimer = setTimeout(() => {
        if (activeSession !== sessionId || state !== 'playing') return;
        currentIndex++;
        speakCurrentSentence(activeSession);
      }, readMs);
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickBestVoice(voices.length ? voices : loadVoices());
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = 'en-US';
    }
    utter.rate = rate;
    utter.pitch = 1.02;
    utter.volume = 1.0;

    utter.onend = () => {
      if (activeSession !== sessionId || state !== 'playing') return;
      nextTimer = setTimeout(() => {
        if (activeSession !== sessionId || state !== 'playing') return;
        currentIndex++;
        speakCurrentSentence(activeSession);
      }, 210);
    };

    utter.onerror = (err) => {
      if (activeSession !== sessionId) return;
      if (err && (err.error === 'interrupted' || err.error === 'canceled')) return;
      // Advance gracefully or finish
      currentIndex++;
      if (currentIndex < sentences.length && state === 'playing') {
        speakCurrentSentence(activeSession);
      } else {
        setState('idle');
      }
    };

    try {
      synth.speak(utter);
    } catch {
      setState('idle');
    }
  }

  /**
   * Begin reading a constellation's ancient fable aloud.
   */
  function play(constellation, callbacks = {}) {
    stop();
    if (!constellation) return;

    onSentenceCallback = callbacks.onSentence || onSentenceCallback;
    onStateCallback = callbacks.onState || onStateCallback;

    currentConstellation = constellation;
    const intro = `${constellation.name}, ${constellation.meaning}.`;
    sentences = [intro, ...splitSentences(constellation.story)];
    currentIndex = 0;
    sessionId++;

    playStoryChime();
    setState('playing');
    speakCurrentSentence(sessionId);
  }

  /**
   * Pause narration (cancels current utterance cleanly and resumes on same sentence
   * because native speechSynthesis.pause() is buggy on many mobile browsers).
   */
  function pause() {
    if (state !== 'playing') return;
    sessionId++;
    if (nextTimer) {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
    if (synth) synth.cancel();
    setState('paused');
  }

  /**
   * Resume from the current sentence.
   */
  function resume() {
    if (state !== 'paused' || !currentConstellation) return;
    if (currentIndex < 0 || currentIndex >= sentences.length) {
      currentIndex = 0;
    }
    sessionId++;
    setState('playing');
    speakCurrentSentence(sessionId);
  }

  /**
   * Toggle play/pause for a given constellation.
   */
  function toggle(constellation, callbacks = {}) {
    if (
      currentConstellation &&
      constellation &&
      currentConstellation.id === constellation.id
    ) {
      if (state === 'playing') {
        pause();
        return;
      }
      if (state === 'paused') {
        onSentenceCallback = callbacks.onSentence || onSentenceCallback;
        onStateCallback = callbacks.onState || onStateCallback;
        resume();
        return;
      }
    }
    play(constellation, callbacks);
  }

  function stop() {
    sessionId++;
    if (nextTimer) {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // Ignore browser quirks
      }
    }
    currentIndex = -1;
    setState('idle');
    if (onSentenceCallback) onSentenceCallback(-1, sentences);
  }

  /**
   * Jump to a specific sentence (e.g. if user taps a sentence while reading along).
   */
  function jumpToSentence(idx) {
    if (!currentConstellation || idx < 0 || idx >= sentences.length) return;
    sessionId++;
    if (nextTimer) clearTimeout(nextTimer);
    if (synth) synth.cancel();
    currentIndex = idx;
    setState('playing');
    speakCurrentSentence(sessionId);
  }

  function setRate(newRate) {
    rate = Math.max(0.7, Math.min(1.35, Number(newRate) || 0.96));
    if (state === 'playing' && currentIndex >= 0) {
      jumpToSentence(currentIndex);
    }
  }

  function setVoiceURI(uri) {
    selectedVoiceURI = uri || '';
    if (state === 'playing' && currentIndex >= 0) {
      jumpToSentence(currentIndex);
    }
  }

  function setChimesEnabled(enabled) {
    chimesEnabled = !!enabled;
  }

  function getState() {
    return {
      state,
      constellation: currentConstellation,
      sentences,
      sentenceIndex: currentIndex,
      rate,
      voiceURI: selectedVoiceURI,
      chimesEnabled,
      supported: !!synth,
    };
  }

  function getVoices() {
    return voices.length ? voices : loadVoices();
  }

  function onVoicesReady(cb) {
    onVoicesCallback = cb;
    const v = getVoices();
    if (v.length && cb) cb(v);
  }

  function onStateChange(cb) {
    onStateCallback = cb;
  }

  /**
   * Unlock Web Audio API on first user gesture.
   */
  function unlockAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playNote(freq, startOffset, duration, peakGain = 0.055) {
    if (!chimesEnabled) return;
    unlockAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  /**
   * Gentle starry pentatonic chime when revealing a constellation guide.
   */
  function playRevealChime() {
    // C5, E5, G5, B5, D6 shimmering harp
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => playNote(f, i * 0.075, 0.9, 0.045));
  }

  /**
   * Warm two-note sparkle when starting a fable.
   */
  function playStoryChime() {
    playNote(587.33, 0, 0.6, 0.04);    // D5
    playNote(880.0, 0.09, 0.75, 0.04); // A5
  }

  return {
    splitSentences,
    play,
    pause,
    resume,
    toggle,
    stop,
    jumpToSentence,
    setRate,
    setVoiceURI,
    setChimesEnabled,
    getState,
    getVoices,
    onVoicesReady,
    onStateChange,
    unlockAudio,
    playRevealChime,
    playStoryChime,
  };
})();
