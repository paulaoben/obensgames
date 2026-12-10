
// OBENSGAMES
// 011E.1 - Playback Controller
// Fecha: 09/12/2026

let apiPromise = null;
let playerPromise = null;
let player = null;
let activePlayback = null;

// ========================================
// 1. API DE YOUTUBE
// ========================================

function loadYouTubeAPI() {

    if (window.YT?.Player) {

        return Promise.resolve(window.YT);
    }

    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve, reject) => {

        const script = document.createElement('script');

        const timeout = setTimeout(() => {

            script.remove();

            reject(new Error('YouTube no respondió.'));

        }, 15000);

        window.onYouTubeIframeAPIReady = () => {

            clearTimeout(timeout);

            resolve(window.YT);
        };

        script.src =
            'https://www.youtube.com/iframe_api';

        script.onerror = () => {

            clearTimeout(timeout);

            script.remove();

            reject(new Error(
                'No se pudo cargar YouTube.'
            ));
        };

        document.head.appendChild(script);

    }).catch(error => {

        apiPromise = null;

        throw error;
    });

    return apiPromise;
}

// ========================================
// 2. REPRODUCTOR PERSISTENTE
// ========================================

async function initializePlayer() {

    if (playerPromise) return playerPromise;

    playerPromise = (async () => {

        const YT = await loadYouTubeAPI();

        const container =
            document.getElementById('youtube-player');

        if (!container) {

            throw new Error(
                'No se encontró el reproductor.'
            );
        }

        container.replaceChildren();

        const target = document.createElement('div');

        container.appendChild(target);

        return new Promise((resolve, reject) => {

            const timeout = setTimeout(() => {

                player?.destroy?.();

                player = null;

                reject(new Error(
                    'El reproductor no respondió.'
                ));

            }, 15000);

            player = new YT.Player(target, {

                width: '100%',

                height: '300',

                playerVars: {

                    controls: 0,

                    playsinline: 1,

                    rel: 0,

                    disablekb: 1,

                    origin: window.location.origin
                },

                events: {

                    onReady: event => {

                        clearTimeout(timeout);

                        resolve(event.target);
                    },

                    onStateChange: event => {

                        activePlayback?.onStateChange(
                            event.data
                        );
                    },

                    onError: event => {

                        activePlayback?.onError(
                            event.data
                        );
                    }
                }
            });
        });

    })().catch(error => {

        playerPromise = null;

        throw error;
    });

    return playerPromise;
}

// ========================================
// 3. CONTROLES DE REPRODUCCION
// ========================================

export function stopPlayback() {

    if (activePlayback) {

        activePlayback.finish(
            new Error('Reproducción cancelada.')
        );
    }

    player?.pauseVideo?.();
}

export function pausePlayback() {

    if (!activePlayback) return false;

    activePlayback.pause();

    return true;
}

export function resumePlayback() {

    if (!activePlayback) return false;

    activePlayback.resume();

    return true;
}

export function repeatPlayback() {

    if (!activePlayback) return false;

    activePlayback.restart();

    return true;
}

export function getPlaybackState() {

    return activePlayback?.getState() || 'idle';
}

// ========================================
// 4. REPRODUCCION DE FRAGMENTOS
// ========================================

export async function playSong(
    song,
    onTick,
    onStatus
) {

    stopPlayback();

    const ytPlayer = await initializePlayer();

    const start = Number(song.start_seconds);

    const duration = Number(song.clip_seconds);

    const end = start + duration;

    if (

        !Number.isFinite(start) ||

        !Number.isFinite(duration) ||

        start < 0 ||

        duration <= 0

    ) {

        throw new Error(
            'El fragmento musical no es válido.'
        );
    }

    return new Promise((resolve, reject) => {

        let timer = null;
        let watchdog = null;
        let settled = false;
        let started = false;
        let paused = false;
        let state = 'loading';

        function setState(value) {

            state = value;

            onStatus?.(value);
        }

        function clearWatchdog() {

            clearTimeout(watchdog);

            watchdog = null;
        }

        function armWatchdog() {

            clearWatchdog();

            watchdog = setTimeout(() => {

                finish(new Error(
                    'YouTube no pudo continuar la reproducción.'
                ));

            }, 45000);
        }

        function correctVideo() {

            return ytPlayer.getVideoData()?.video_id
                === song.youtube_id;
        }

        function finish(error = null) {

            if (settled) return;

            settled = true;

            clearInterval(timer);

            clearWatchdog();

            activePlayback = null;

            ytPlayer.pauseVideo();

            if (error) {

                setState('error');

                reject(error);

            } else {

                onTick?.(0);

                setState('completed');

                resolve(true);
            }
        }

        function updateTimer() {

            if (settled || paused) return;

            if (!correctVideo()) return;

            if (!started) return;

            const currentTime =
                ytPlayer.getCurrentTime();

            if (!Number.isFinite(currentTime)) return;

            const remaining = Math.max(

                0,

                end - currentTime
            );

            onTick?.(

                Math.min(
                    duration,
                    Math.ceil(remaining)
                )
            );

            if (currentTime >= end) {

                finish();
            }
        }

        function onStateChange(value) {

            if (settled || !correctVideo()) return;

            const YT = window.YT.PlayerState;

            if (value === YT.PLAYING) {

                if (paused) {

                    ytPlayer.pauseVideo();

                    return;
                }

                const currentTime =
                    ytPlayer.getCurrentTime();

                // Ignorar eventos de transicion.

                if (

                    currentTime < start - 1 ||

                    currentTime >= end

                ) return;

                started = true;

                clearWatchdog();

                setState('playing');
            }

            if (value === YT.BUFFERING && !paused) {

                setState('loading');

                armWatchdog();
            }

            if (value === YT.PAUSED && started) {

                updateTimer();

                if (settled) return;

                paused = true;

                clearWatchdog();

                setState('paused');
            }

            if (value === YT.ENDED && started) {

                const currentTime =
                    ytPlayer.getCurrentTime();

                if (currentTime >= end - 0.5) {

                    finish();

                } else {

                    finish(new Error(
                        'El video terminó antes del fragmento.'
                    ));
                }
            }
        }

        function pause() {

            paused = true;

            clearWatchdog();

            ytPlayer.pauseVideo();

            setState('paused');
        }

        function resume() {

            paused = false;

            setState('loading');

            armWatchdog();

            ytPlayer.playVideo();
        }

        function restart() {

            started = false;

            paused = false;

            onTick?.(duration);

            setState('loading');

            armWatchdog();

            ytPlayer.seekTo(start, true);

            ytPlayer.playVideo();
        }

        function onError(code) {

            if (!correctVideo()) return;

            finish(new Error(
                'Error de YouTube: ' + code
            ));
        }

        activePlayback = {

            finish,

            pause,

            resume,

            restart,

            onStateChange,

            onError,

            getState: () => state
        };

        onTick?.(duration);

        setState('loading');

        armWatchdog();

        timer = setInterval(updateTimer, 100);

        try {

            // El final del fragmento se controla
            // localmente, no mediante endSeconds.

            ytPlayer.loadVideoById({

                videoId: song.youtube_id,

                startSeconds: start

            });

        } catch (error) {

            finish(error);
        }
    });
}
