
// OBENSGAMES
// 011C.3 - Host State Management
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
// 2. ESTADOS DE LA PARTIDA
// ========================================

export function updateHostState({

    roomStatus = 'waiting',

    roundStatus = null,

    hasCards = false,

    hasActiveRound = false,

    hasPrintedCards = false,

    isPlaying = false

} = {}) {

    const finished = roomStatus === 'finished';

    const waiting = roundStatus === 'waiting';

    const playing = roundStatus === 'playing';

    const selected = roundStatus !== null;

    const canConfigure =
        roomStatus === 'waiting' && !isPlaying;

    // Configuracion.

    setVisible(
        'configuration-section',
        canConfigure
    );

    setEnabled(
        'round-selector',
        !isPlaying
    );

    setEnabled(
        'delete-round',
        canConfigure && waiting
    );

    // Cartones.

    setVisible(
        'cards-section',
        selected && waiting && !finished
    );

    setEnabled(
        'generate-cards',
        waiting && !finished && !isPlaying
    );

    setEnabled(
        'print-cards',
        hasPrintedCards && !isPlaying
    );

    // Reproduccion.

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
        waiting && hasCards &&
        !hasActiveRound && !isPlaying
    );

    setVisible(
        'next-song',
        playing
    );

    setEnabled(
        'next-song',
        playing && !isPlaying
    );

    setVisible(
        'finish-round',
        playing
    );

    setEnabled(
        'finish-round',
        playing && !isPlaying
    );

    // Premios.

    setVisible(
        'prizes-section',
        playing && hasPrintedCards && !finished
    );

    setEnabled(
        'claim-line',
        playing && !isPlaying
    );

    setEnabled(
        'claim-bingo',
        playing && !isPlaying
    );

    // Administracion de partida.

    setVisible(
        'reset-game',
        !finished
    );

    setEnabled(
        'reset-game',
        !finished && !isPlaying
    );

    setEnabled(
        'finish-game',
        !finished && !isPlaying
    );

    setVisible(
        'new-game',
        finished
    );

    // Indicador de etapa.

    const indicator = element('host-stage');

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
}
