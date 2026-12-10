// OBENSGAMES
// 012E.4 - Host State Adaptation
// Fecha: 09/12/2026

// ========================================
// 1. UTILIDADES
// ========================================

function element(id) {

    return document.getElementById(id);
}

function setVisible(id, visible) {

    const target = element(id);

    if (target) {

        target.hidden = !visible;
    }
}

function setEnabled(id, enabled) {

    const target = element(id);

    if (target) {

        target.disabled = !enabled;
    }
}

// ========================================
// 2. GESTION DE ESTADOS
// ========================================

export function updateHostState({

    roomStatus = 'waiting',

    roundStatus = null,

    hasCards = false,

    hasActiveRound = false,

    hasPrintedCards = false,

    hasLastSong = false,

    allSongsPlayed = false,

    isPlaying = false,

    isProcessing = isPlaying,

    playbackState = 'idle'

} = {}) {

    const finished =
        roomStatus === 'finished';

    const waiting =
        roundStatus === 'waiting' && !finished;

    const playing =
        roundStatus === 'playing' && !finished;

    const selected =
        roundStatus !== null;

    const busy =
        isProcessing;

    const loading =
        playbackState === 'loading';

    const reproducing =
        playbackState === 'playing';

    const paused =
        playbackState === 'paused';

    const activePlayback =
        loading || reproducing || paused;

    const canConfigure =
        !finished && !busy && !activePlayback;

    // ====================================
    // 3. CONFIGURACION
    // ====================================

    setVisible(
        'configuration-section',
        !finished
    );

    setEnabled(
        'create-round',
        canConfigure
    );

    setEnabled(
        'round-selector',
        !busy &&
        !hasActiveRound &&
        !activePlayback &&
        !finished
    );

    setVisible(
        'delete-round',
        waiting
    );

    setEnabled(
        'delete-round',
        canConfigure && waiting
    );

    // ====================================
    // 4. CARTONES
    // ====================================

    setVisible(
        'cards-section',
        waiting
    );

    setEnabled(
        'generate-cards',
        waiting && canConfigure
    );

    setEnabled(
        'print-cards',
        waiting &&
        hasPrintedCards &&
        !busy
    );

    // ====================================
    // 5. INICIO DE RONDA
    // ====================================

    setVisible(
        'playback-section',
        selected && !finished
    );

    setVisible(
        'start-round',
        waiting && !hasActiveRound
    );

    setEnabled(
        'start-round',
        waiting &&
        hasCards &&
        !hasActiveRound &&
        !busy &&
        !activePlayback
    );

    setVisible(
        'player-area',
        playing
    );

    // ====================================
    // 6. CONTROLES MUSICALES
    // ====================================

    setVisible(
        'next-song',
        playing
    );

    setEnabled(
        'next-song',
        playing &&
        !busy &&
        !activePlayback &&
        !allSongsPlayed
    );

    setVisible(
        'pause-song',
        playing && reproducing
    );

    setEnabled(
        'pause-song',
        playing && reproducing && !busy
    );

    setVisible(
        'resume-song',
        playing && paused
    );

    setEnabled(
        'resume-song',
        playing && paused && !busy
    );

    setVisible(
        'repeat-song',
        playing &&
        (activePlayback || hasLastSong)
    );

    setEnabled(
        'repeat-song',
        playing &&
        !busy &&
        !loading &&
        (reproducing || paused || hasLastSong)
    );

    // ====================================
    // 7. PREMIOS
    // ====================================

    setVisible(
        'prizes-section',
        playing && hasPrintedCards
    );

    setEnabled(
        'prize-card',
        playing && hasPrintedCards && !busy
    );

    setEnabled(
        'claim-line',
        playing && hasPrintedCards && !busy
    );

    setEnabled(
        'claim-bingo',
        playing && hasPrintedCards && !busy
    );

    // ====================================
    // 8. ADMINISTRACION DE PARTIDA
    // ====================================

    setVisible(
        'finish-round',
        playing
    );

    setEnabled(
        'finish-round',
        playing && !busy
    );

    setVisible(
        'reset-game',
        !finished
    );

    setEnabled(
        'reset-game',
        !finished && !busy
    );

    setVisible(
        'finish-game',
        !finished
    );

    setEnabled(
        'finish-game',
        !finished && !busy
    );

    setVisible(
        'new-game',
        finished
    );

    setEnabled(
        'new-game',
        finished && !busy
    );

    // ====================================
    // 9. INDICADOR DE ETAPA
    // ====================================

    const indicator =
        element('host-stage');

    if (indicator) {

        if (finished) {

            indicator.textContent =
                '4. Partida finalizada';

        } else if (playing) {

            indicator.textContent =
                '3. Jugar';

        } else if (waiting) {

            indicator.textContent =
                '2. Preparar cartones';

        } else if (roundStatus === 'finished') {

            indicator.textContent =
                'Ronda finalizada';

        } else {

            indicator.textContent =
                '1. Configurar partida';
        }
    }

    // ====================================
    // 10. INDICADOR DE REPRODUCCION
    // ====================================

    const playbackIndicator =
        element('playback-status');

    const labels = {

        idle: 'Listo para reproducir',

        loading: 'Cargando canción...',

        playing: 'Reproduciendo',

        paused: 'En pausa',

        completed: 'Fragmento completado',

        error: 'Error de reproducción'

    };

    if (playbackIndicator) {

        playbackIndicator.textContent =
            labels[playbackState] || '';
    }
}
