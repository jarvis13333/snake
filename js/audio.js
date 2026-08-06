/* 8-bit UI SFX + procedural chiptune BGM */
(function () {
    let ctx = null;
    let master = null;
    let bgmGain = null;
    let sfxGain = null;
    let bgmTimer = null;
    let bgmStep = 0;
    let bgmBpm = 100;
    let bgmMode = "menu";
    let started = false;

    // Simple C-major chiptune patterns (MIDI-ish relative freqs)
    const ROOT = 130.81; // C3
    const SCALE = [0, 2, 4, 5, 7, 9, 11, 12]; // major
    const MELODY = [
        0, 2, 4, 7, 4, 2, 0, 4,
        5, 7, 9, 12, 9, 7, 5, 4,
        0, 4, 7, 4, 2, 5, 4, 2,
        0, 2, 0, -5, 0, 2, 4, 7
    ];
    const BASS = [0, 0, 7, 7, 5, 5, 4, 4, 0, 0, 5, 5, 7, 7, 4, 4];

    function ensure() {
        if (ctx) return ctx;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);

        bgmGain = ctx.createGain();
        bgmGain.gain.value = 0.18;
        bgmGain.connect(master);

        sfxGain = ctx.createGain();
        sfxGain.gain.value = 0.35;
        sfxGain.connect(master);
        return ctx;
    }

    function resume() {
        const c = ensure();
        if (c && c.state === "suspended") c.resume();
        return c;
    }

    function muted() {
        return !!(window.SnakeAudio && window.SnakeAudio.isMuted && window.SnakeAudio.isMuted());
    }

    function freqFromDegree(deg) {
        const octave = Math.floor(deg / 7);
        const idx = ((deg % 7) + 7) % 7;
        const semis = SCALE[idx] + octave * 12;
        return ROOT * Math.pow(2, semis / 12);
    }

    function beep(opts) {
        if (muted()) return;
        const c = resume();
        if (!c) return;
        const {
            freq = 440,
            type = "square",
            dur = 0.08,
            vol = 0.2,
            slide = 0,
            when = c.currentTime
        } = opts;

        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, when);
        if (slide) {
            osc.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), when + dur);
        }
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(g);
        g.connect(sfxGain || master);
        osc.start(when);
        osc.stop(when + dur + 0.02);
    }

    const SFX = {
        boop() {
            beep({ freq: 660, type: "square", dur: 0.045, vol: 0.09 });
        },
        click() {
            beep({ freq: 520, type: "square", dur: 0.05, vol: 0.16 });
            beep({ freq: 780, type: "square", dur: 0.04, vol: 0.1, when: (ensure()?.currentTime || 0) + 0.03 });
        },
        select() {
            beep({ freq: 392, type: "square", dur: 0.06, vol: 0.14 });
            beep({ freq: 523, type: "square", dur: 0.08, vol: 0.12, when: (ensure()?.currentTime || 0) + 0.05 });
            beep({ freq: 784, type: "square", dur: 0.1, vol: 0.1, when: (ensure()?.currentTime || 0) + 0.1 });
        },
        cancel() {
            beep({ freq: 280, type: "triangle", dur: 0.1, vol: 0.14, slide: -80 });
            beep({ freq: 180, type: "square", dur: 0.12, vol: 0.08, when: (ensure()?.currentTime || 0) + 0.04, slide: -40 });
        },
        shutter() {
            beep({ freq: 140, type: "square", dur: 0.08, vol: 0.1 });
            beep({ freq: 90, type: "square", dur: 0.1, vol: 0.08, when: (ensure()?.currentTime || 0) + 0.06 });
        },
        start() {
            beep({ freq: 262, type: "square", dur: 0.07, vol: 0.12 });
            beep({ freq: 330, type: "square", dur: 0.07, vol: 0.12, when: (ensure()?.currentTime || 0) + 0.07 });
            beep({ freq: 392, type: "square", dur: 0.07, vol: 0.12, when: (ensure()?.currentTime || 0) + 0.14 });
            beep({ freq: 523, type: "square", dur: 0.16, vol: 0.14, when: (ensure()?.currentTime || 0) + 0.21 });
        }
    };

    function playNote(freq, type, dur, vol, dest) {
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }

    function tickBgm() {
        if (muted() || !ctx) return;
        const mel = MELODY[bgmStep % MELODY.length];
        const bass = BASS[Math.floor(bgmStep / 2) % BASS.length];
        const beat = 60 / bgmBpm;
        const noteDur = beat * 0.7;

        playNote(freqFromDegree(mel + 7), "square", noteDur, 0.11, bgmGain);
        if (bgmStep % 2 === 0) {
            playNote(freqFromDegree(bass), "triangle", beat * 1.2, 0.14, bgmGain);
        }
        // light hat
        if (bgmStep % 2 === 1) {
            beep({ freq: 2400 + (bgmStep % 4) * 200, type: "square", dur: 0.02, vol: 0.025 });
        }

        bgmStep++;
    }

    function stopBgmLoop() {
        if (bgmTimer) {
            clearInterval(bgmTimer);
            bgmTimer = null;
        }
    }

    function startBgmLoop() {
        stopBgmLoop();
        const beatMs = (60 / bgmBpm) * 1000;
        bgmTimer = setInterval(tickBgm, beatMs);
        tickBgm();
    }

    function setMode(mode) {
        bgmMode = mode || "menu";
        if (bgmMode === "play") bgmBpm = 148;
        else if (bgmMode === "levels") bgmBpm = 124;
        else bgmBpm = 100;
        if (bgmTimer) startBgmLoop();
    }

    window.SnakeAudio = {
        unlock() {
            resume();
            started = true;
        },
        isMuted: () => false, // patched by game.js
        sfx(name) {
            if (typeof SFX[name] === "function") SFX[name]();
        },
        startBgm(mode) {
            if (muted()) return;
            resume();
            started = true;
            setMode(mode);
            if (!bgmTimer) startBgmLoop();
        },
        setBgmMode(mode) {
            setMode(mode);
        },
        stopBgm() {
            stopBgmLoop();
        },
        setMuted(flag) {
            if (!ensure()) return;
            if (flag) {
                stopBgmLoop();
                if (master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
            } else {
                if (master) master.gain.setTargetAtTime(0.55, ctx.currentTime, 0.02);
                if (started) {
                    setMode(bgmMode);
                    startBgmLoop();
                }
            }
        }
    };
})();
