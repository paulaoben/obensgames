
// OBENSGAMES
// 011E.4 - Playback Stabilization
// Fecha: 09/12/2026

let apiPromise = null;
let playerPromise = null;
let player = null;
let activePlayback = null;
let playbackRequest = 0;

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
// 2. INICIALIZACION DEL REPRODUCTOR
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

                    controls: 1,

                    playsinline: 1,

                    rel: 0,

                    disablekb: 0,

                    origin: window.location.origin
                },

                events: {

                    onReady: event => {

                        clearTimeout(timeout);

                        resolve(event.target);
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
// 3. CONTROLES PUBLICOS
// ========================================

export function stopPlayback() {

    playbackRequest++;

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

    const request = playbackRequest;

    const ytPlayer = await initializePlayer();

    if (request !== playbackRequest) {

        throw new Error('Reproducción cancelada.');
    }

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

        let settled = false;

        let started = false;

        let state = 'loading';

        let elapsed = 0;

        let previousTime = null;

        let previousTick = null;

        let previousWallTime = null;

        let lastProgress = Date.now();

        let lastVideoError = null;

        // ====================================
        // 5. ESTADO Y CONTADOR
        // ====================================

        function setState(value) {

            if (state === value) return;

            state = value;

            onStatus?.(value);
        }

        function updateCountdown() {

            const remaining = Math.max(

                0,

                Math.ceil(duration - elapsed)
            );

            if (remaining !== previousTick) {

                previousTick = remaining;

                onTick?.(remaining);
            }
        }

        function correctVideo() {

            return ytPlayer.getVideoData()?.video_id
                === song.youtube_id;
        }

        function finish(error = null) {

            if (settled) return;

            settled = true;

            clearInterval(timer);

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

        // ====================================
        // 6. MONITOREO DE LA REPRODUCCION
        // ====================================

        function monitorPlayback() {

            if (settled) return;

            const now = Date.now();

            const YT = window.YT.PlayerState;

            const videoState =
                ytPlayer.getPlayerState();

            const currentTime =
                ytPlayer.getCurrentTime();

            const validVideo = correctVideo();

            const validTime =
                Number.isFinite(currentTime);

            // No contabilizar contenido que no
            // corresponda al video seleccionado.

            if (!validVideo || !validTime) {

                previousTime = null;

                previousWallTime = null;

                setState('loading');

            } else if (videoState === YT.PLAYING) {

                if (!started) {

                    // Esperar que el video llegue
                    // al inicio del fragmento.

                    if (

                        currentTime >= start - 0.5 &&

                        currentTime <= start + 2

                    ) {

                        started = true;

                        previousTime = currentTime;

                        previousWallTime = now;

                        lastProgress = now;

                        setState('playing');

                    } else {

                        setState('loading');
                    }

                } else {

                    setState('playing');

                    if (

                        previousTime !== null &&

                        previousWallTime !== null

                    ) {

                        const difference =
                            currentTime - previousTime;

                        const wallDifference =
                            (now - previousWallTime) / 1000;

                        // Ignorar saltos bruscos de
                        // posicion y discontinuidades.

                        if (

                            difference > 0 &&

                            difference <=
                                wallDifference + 0.5 &&

                            currentTime >= start - 0.5 &&

                            currentTime <= end + 1

                        ) {

                            elapsed += difference;

                            lastProgress = now;
                        }
                    }

                    previousTime = currentTime;

                    previousWallTime = now;

                    updateCountdown();

                    if (elapsed >= duration - 0.15) {

                        finish();

                        return;
                    }

                    // Si se adelanta o retrocede
                    // manualmente fuera del fragmento,
                    // volver a la posicion pendiente.

                    if (

                        currentTime < start - 0.5 ||

                        currentTime >= end + 1

                    ) {

                        previousTime = null;

                        previousWallTime = null;

                        ytPlayer.seekTo(
                            start + elapsed,
                            true
                        );
                    }
                }

            } else if (

                videoState === YT.PAUSED &&

                started

            ) {

                previousTime = null;

                previousWallTime = null;

                lastProgress = now;

                // La pausa puede venir de YouTube
                // o de los botones de Obensgames.

                setState('paused');

            } else {

                // Carga, transiciones, buffering
                // o finalizaciones no confirmadas.

                previousTime = null;

                previousWallTime = null;

                setState('loading');
            }

            // Tolerar interrupciones prolongadas
            // sin confirmar canciones incompletas.

            if (

                state !== 'paused' &&

                now - lastProgress > 180000

            ) {

                finish(new Error(

                    lastVideoError

                        ? 'Error de YouTube: ' +
                          lastVideoError

                        : 'No se pudo completar el fragmento. Reintentá la canción.'
                ));
            }
        }

        // ====================================
        // 7. PAUSA Y CONTINUACION
        // ====================================

        function pause() {

            previousTime = null;

            previousWallTime = null;

            lastProgress = Date.now();

            ytPlayer.pauseVideo();

            setState('paused');
        }

        function resume() {

            previousTime = null;

            previousWallTime = null;

            lastProgress = Date.now();

            setState('loading');

            ytPlayer.playVideo();
        }

        // ====================================
        // 8. REPETICION
        // ====================================

        function restart() {

            started = false;

            elapsed = 0;

            previousTime = null;

            previousWallTime = null;

            previousTick = null;

            lastProgress = Date.now();

            lastVideoError = null;

            updateCountdown();

            setState('loading');

            ytPlayer.seekTo(start, true);

            ytPlayer.playVideo();
        }

        // ====================================
        // 9. ERRORES DE YOUTUBE
        // ====================================

        function onError(code) {

            lastVideoError = code;

            if (

                correctVideo() &&

                [2, 100, 101, 150, 153].includes(code)

            ) {

                finish(new Error(
                    'Error de YouTube: ' + code
                ));
            }
        }

        // ====================================
        // 10. INICIAR FRAGMENTO
        // ====================================

        activePlayback = {

            finish,

            pause,

            resume,

            restart,

            onError,

            getState: () => state
        };

        updateCountdown();

        onStatus?.('loading');

        timer = setInterval(() => {

            try {

                monitorPlayback();

            } catch (error) {

                finish(error);
            }

        }, 100);

        try {

            ytPlayer.loadVideoById({

                videoId: song.youtube_id,

                startSeconds: start
            });

        } catch (error) {

            finish(error);
        }
    });
}
