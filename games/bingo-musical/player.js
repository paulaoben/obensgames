
// OBENSGAMES
// 010C - YouTube Player
// Fecha: 09/12/2026

let apiPromise = null;
let player = null;
let cancelPlayback = null;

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

        script.src = 'https://www.youtube.com/iframe_api';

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
// 2. DETENER REPRODUCCION
// ========================================

export function stopPlayback() {

    if (cancelPlayback) {

        cancelPlayback();
    }

    if (player) {

        player.destroy();

        player = null;
    }
}

// ========================================
// 3. REPRODUCIR FRAGMENTO
// ========================================

export async function playSong(song, onTick) {

    stopPlayback();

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

        let timer = null;
        let settled = false;
        let elapsed = 0;
        let previousTime = null;

        const timeout = setTimeout(() => {

            finish(new Error(
                'No se completó la reproducción.'
            ));

        }, song.clip_seconds * 1000 + 45000);

        function finish(error = null) {

            if (settled) return;

            settled = true;

            clearInterval(timer);
            clearTimeout(timeout);

            cancelPlayback = null;

            player?.pauseVideo?.();

            if (error) {

                reject(error);

            } else {

                resolve(true);
            }
        }

        cancelPlayback = () => {

            finish(new Error(
                'Reproducción cancelada.'
            ));
        };

        onTick?.(song.clip_seconds);

        player = new YT.Player(target, {

            width: '100%',
            height: '240',

            videoId: song.youtube_id,

            playerVars: {

                autoplay: 1,
                controls: 1,
                playsinline: 1,
                start: song.start_seconds,
                origin: window.location.origin

            },

            events: {

                onReady: event => {

                    event.target.playVideo();
                },

                onStateChange: event => {

                    clearInterval(timer);

                    if (event.data === YT.PlayerState.PLAYING) {

                        previousTime =
                            event.target.getCurrentTime();

                        timer = setInterval(() => {

                            const currentTime =
                                event.target.getCurrentTime();

                            const difference =
                                currentTime - previousTime;

                            previousTime = currentTime;

                            if (difference > 0 &&
                                difference <= 1) {

                                elapsed += difference;
                            }

                            const remaining = Math.max(

                                0,

                                song.clip_seconds - elapsed

                            );

                            onTick?.(
                                Math.ceil(remaining)
                            );

                            if (remaining <= 0) {

                                finish();
                            }

                        }, 200);
                    }

                    if (event.data === YT.PlayerState.ENDED) {

                        if (elapsed >= song.clip_seconds) {

                            finish();

                        } else {

                            finish(new Error(
                                'El video terminó antes de tiempo.'
                            ));
                        }
                    }
                },

                onError: event => {

                    finish(new Error(

                        'Error de YouTube: ' + event.data

                    ));
                }
            }
        });
    });
}
