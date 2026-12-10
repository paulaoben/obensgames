
// OBENSGAMES
// 011B.2 - Persistent YouTube Player
// Fecha: 09/12/2026

let apiPromise = null;
let playerPromise = null;
let player = null;
let activePlayback = null;

// ========================================
// 1. CARGAR API DE YOUTUBE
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

            reject(new Error(
                'YouTube no respondió.'
            ));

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
// 2. CREAR REPRODUCTOR PERSISTENTE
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

                        activePlayback?.finish(
                            new Error(
                                'Error de YouTube: ' +
                                event.data
                            )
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
// 3. DETENER SIN DESTRUIR EL REPRODUCTOR
// ========================================

export function stopPlayback() {

    if (activePlayback) {

        activePlayback.finish(
            new Error('Reproducción cancelada.')
        );
    }

    player?.pauseVideo?.();
}

// ========================================
// 4. REPRODUCIR FRAGMENTO
// ========================================

export async function playSong(song, onTick) {

    stopPlayback();

    const ytPlayer = await initializePlayer();

    const start = Number(song.start_seconds);

    const duration = Number(song.clip_seconds);

    const end = start + duration;

    return new Promise((resolve, reject) => {

        let timer = null;
        let settled = false;
        let elapsed = 0;
        let previousTime = null;

        const timeout = setTimeout(() => {

            finish(new Error(
                'No se completó la reproducción.'
            ));

        }, duration * 1000 + 45000);

        function finish(error = null) {

            if (settled) return;

            settled = true;

            clearInterval(timer);
            clearTimeout(timeout);

            activePlayback = null;

            ytPlayer.pauseVideo();

            if (error) {

                reject(error);

            } else {

                onTick?.(0);

                resolve(true);
            }
        }

        function updateTimer() {

            const currentTime =
                ytPlayer.getCurrentTime();

            if (previousTime !== null) {

                const difference =
                    currentTime - previousTime;

                if (difference > 0 &&
                    difference <= 1) {

                    elapsed += difference;
                }
            }

            previousTime = currentTime;

            const remaining = Math.max(
                0,
                duration - elapsed
            );

            onTick?.(Math.ceil(remaining));

            if (remaining <= 0) {

                finish();
            }
        }

        function onStateChange(state) {

            clearInterval(timer);

            if (state === window.YT.PlayerState.PLAYING) {

                previousTime =
                    ytPlayer.getCurrentTime();

                timer = setInterval(
                    updateTimer,
                    200
                );
            }

            if (state === window.YT.PlayerState.ENDED) {

                updateTimer();

                if (elapsed >= duration - 0.5) {

                    finish();

                } else {

                    finish(new Error(
                        'El fragmento terminó antes de tiempo.'
                    ));
                }
            }
        }

        activePlayback = {

            finish,
            onStateChange

        };

        onTick?.(duration);

        // Reutilizar el reproductor existente.

        try {

            ytPlayer.loadVideoById({

                videoId: song.youtube_id,

                startSeconds: start,

                endSeconds: end

            });

        } catch (error) {

            finish(error);
        }
    });
}
