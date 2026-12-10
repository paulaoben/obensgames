// OBENSGAMES
// 012E.3 - Host Interface Adaptation
// Fecha: 09/12/2026

import * as bingo from './bingo-service.js';

import {
    playSong,
    stopPlayback,
    pausePlayback,
    resumePlayback,
    repeatPlayback
} from './player.js';

import { updateHostState } from './host-state.js';
import { getRoom } from '../../assets/js/rooms.js';

let currentRoomId = null;
let currentRoundId = null;
let roomStatus = 'waiting';
let rounds = [];
let cards = [];
let playedSongs = [];
let processing = false;
let lastSong = null;
let playbackState = 'idle';
let playbackVersion = 0;

// ========================================
// 1. PANEL DEL ANFITRION
// ========================================

export async function initializeHost(roomId) {

    currentRoomId = roomId;
    currentRoundId = null;
    lastSong = null;
    playbackState = 'idle';

    document.getElementById('host-panel')?.remove();

    const panel = document.createElement('section');

    panel.id = 'host-panel';

    panel.innerHTML = `

        <style>
            #host-panel {
                max-width: 900px;
                margin: 24px auto;
                padding: 16px;
                font-family: Arial, sans-serif;
            }

            #host-panel [hidden] {
                display: none !important;
            }

            #host-panel section {
                border: 1px solid #ccc;
                padding: 20px;
                margin-bottom: 16px;
                border-radius: 8px;
            }

            #host-panel button {
                padding: 10px 16px;
                margin: 4px;
                cursor: pointer;
            }

            #host-panel button:disabled {
                opacity: .45;
                cursor: not-allowed;
            }

            #host-panel .primary-action {
                background: #222;
                color: white;
                border: 1px solid #222;
                border-radius: 4px;
                font-weight: bold;
            }

            #host-panel input,
            #host-panel select {
                padding: 8px;
                margin: 6px;
            }

            #round-form label {
                display: block;
                margin-top: 12px;
            }

            #host-panel table {
                border-collapse: collapse;
                width: 100%;
                table-layout: fixed;
            }

            #host-panel td {
                border: 1px solid #777;
                padding: 10px;
                height: 65px;
                text-align: center;
                overflow-wrap: anywhere;
            }

            #host-panel .bingo-card {
                margin-bottom: 24px;
            }

            #host-status {
                padding: 12px;
                border: 1px solid #ccc;
                border-radius: 4px;
            }

            #host-stage {
                font-size: 22px;
                font-weight: bold;
            }

            #youtube-player iframe {
                max-width: 100%;
            }

            #current-song {
                font-size: 22px;
                font-weight: bold;
            }

            #playback-status {
                color: #555;
            }

            .playback-controls {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin: 16px 0;
            }

        /* Reproductor e historial */

.playback-layout {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 20px;
    align-items: start;
}

.playback-main {
    min-width: 0;
}

.playback-history {
    border: 1px solid #ccc;
    border-radius: 8px;
    padding: 16px;
    min-width: 0;
}

.playback-history h4 {
    margin: 0 0 12px;
}

#played-songs {
    max-height: 340px;
    overflow-y: auto;
    padding-left: 28px;
    margin: 0;
}

#played-songs li {
    padding: 10px 4px;
    border-bottom: 1px solid #ddd;
    overflow-wrap: anywhere;
}

#played-songs li:first-child {
    font-weight: bold;
    background: #f5f5f5;
}

#youtube-player iframe {
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
}

@media (max-width: 700px) {

    .playback-layout {
        grid-template-columns: 1fr;
    }

    #played-songs {
        max-height: 200px;
    }
}
            
        </style>

        <h2>Panel del anfitrión</h2>

        <p id="host-stage"></p>

        <p id="host-status"
           role="status"
           aria-live="polite">
            Cargando partida...
        </p>

        <section id="configuration-section">

            <h3>Configurar una ronda</h3>

            <form id="round-form">

                <label for="song-count">
                    Cantidad de canciones
                </label>

                <input id="song-count"
                       type="number"
                       min="9"
                       max="100"
                       value="30"
                       required>

                <p>
                    Se podrán incorporar canciones adicionales
                    para generar cartones diferentes.
                </p>

                <label for="clip-seconds">
                    Duración del fragmento (segundos)
                </label>

                <input id="clip-seconds"
                       type="number"
                       min="5"
                       max="60"
                       value="15"
                       required>

                <label for="selection-mode">
                    Selección musical
                </label>

                <select id="selection-mode">

                    <option value="random">
                        Todas las canciones
                    </option>

                    <option value="genres">
                        Por género
                    </option>

                </select>

                <fieldset id="genres-fieldset" hidden>

                    <legend>Géneros musicales</legend>

                    <div id="genres-list"></div>

                </fieldset>

                <p>
                    <button id="create-round"
                            class="primary-action"
                            type="submit">
                        Crear ronda
                    </button>
                </p>

            </form>

        </section>

        <section id="rounds-section">

            <h3>Rondas de la partida</h3>

            <label for="round-selector">
                Ronda seleccionada
            </label>

            <select id="round-selector"></select>

            <button id="delete-round" type="button">
                Eliminar ronda
            </button>

        </section>

        <section id="cards-section" hidden>

            <h3>Preparar cartones</h3>

            <p id="cards-count"></p>

            <label for="card-quantity">
                Cantidad de cartones adicionales
            </label>

            <input id="card-quantity"
                   type="number"
                   min="1"
                   max="50"
                   value="10">

            <button id="generate-cards" type="button">
                Generar cartones
            </button>

            <button id="print-cards" type="button">
                Imprimir cartones
            </button>

            <details>

                <summary>Visualizar cartones</summary>

                <div id="cards-preview"></div>

            </details>

        </section>

        <section id="playback-section" hidden>

            <h3 id="playback-heading">
                Preparar ronda
            </h3>

            <p id="round-progress"></p>

            <button id="start-round"
                    class="primary-action"
                    type="button">
                Iniciar ronda
            </button>

          <div id="player-area" hidden>

    <div class="playback-layout">

        <div class="playback-main">

            <p id="current-song"></p>

            <p id="playback-status"
               role="status">
            </p>

            <div id="youtube-player"></div>

            <div class="playback-controls">

                <button id="repeat-song"
                        type="button"
                        hidden>
                    Repetir canción
                </button>

                <button id="pause-song"
                        type="button"
                        hidden>
                    Pausar canción
                </button>

                <button id="resume-song"
                        class="primary-action"
                        type="button"
                        hidden>
                    Continuar canción
                </button>

                <button id="next-song"
                        class="primary-action"
                        type="button">
                    Reproducir primera canción
                </button>

            </div>

        </div>

        <aside class="playback-history">

            <h4>Historial de canciones</h4>

            <ol id="played-songs"
                reversed
                aria-live="polite">
            </ol>

        </aside>

    </div>

</div>

            </div>

            <button id="finish-round" type="button">
                Finalizar ronda
            </button>

        </section>

        <section id="prizes-section" hidden>

            <h3>Verificar premios</h3>

            <label for="prize-card">
                Número de cartón
            </label>

            <select id="prize-card"></select>

            <button id="claim-line" type="button">
                Verificar línea
            </button>

            <button id="claim-bingo" type="button">
                Verificar bingo
            </button>

            <p id="prize-result"
               role="status"
               aria-live="polite"
               hidden>
            </p>

        </section>

        <section id="game-actions">

            <h3>Administrar partida</h3>

            <button id="reset-game" type="button">
                Reiniciar partida
            </button>

            <button id="finish-game" type="button">
                Finalizar partida
            </button>

            <a href="../../index.html">
                Volver al inicio
            </a>

            <button id="new-game"
                    class="primary-action"
                    type="button"
                    hidden>
                Nueva partida
            </button>

        </section>
    `;

    document.querySelector('main').appendChild(panel);

    bindEvents();

    await execute(async () => {

        await loadGenres();

        await refreshGame();

        message('Partida preparada.');
    });
}

// ========================================
// 2. UTILIDADES Y ESTADOS
// ========================================

function element(id) {

    return document.getElementById(id);
}

function message(text) {

    element('host-status').textContent = text;
}

function selectedRound() {

    return rounds.find(
        round => round.id === currentRoundId
    ) || null;
}

function clearPrizeResult() {

    const result = element('prize-result');

    if (result) {

        result.hidden = true;

        result.textContent = '';
    }
}

function applyState() {

    const round = selectedRound();

    const activeRound = rounds.find(
        item => item.status === 'playing'
    );

    const printedCards = cards.filter(
        card => card.format === 'printed'
    );

    const finished =
        roomStatus === 'finished';

    const playing =
        round?.status === 'playing' && !finished;

    const waiting =
        round?.status === 'waiting' && !finished;

    const songCount =
        Number(round?.filters?.song_count) || 0;

    const completed =
        songCount > 0 &&
        playedSongs.length >= songCount;

    updateHostState({

        roomStatus,

        roundStatus: round?.status || null,

        hasCards: cards.length > 0,

        hasPrintedCards: printedCards.length > 0,

        hasActiveRound: Boolean(activeRound),

        hasLastSong: Boolean(lastSong),

        allSongsPlayed: completed,

        isProcessing: processing,

        playbackState
    });

    element('rounds-section').hidden =
        rounds.length === 0;

    element('next-song').textContent =
        completed
            ? 'Todas las canciones reproducidas'
            : playbackState === 'error'
                ? 'Reintentar canción'
                : playedSongs.length === 0
                    ? 'Reproducir primera canción'
                    : 'Siguiente canción';

    element('playback-heading').textContent =
        playing
            ? 'Reproducción musical'
            : round?.status === 'finished'
                ? 'Ronda finalizada'
                : 'Preparar ronda';

    element('round-progress').textContent =
        round
            ? `${playedSongs.length} de ${songCount || '?'} canciones reproducidas`
            : '';

    element('cards-count').textContent =
        `${printedCards.length} cartones impresos preparados. ` +
        `${songCount} canciones asignadas a la ronda.`;

    document.querySelectorAll(
        '#round-form input, #round-form select, #round-form button'
    ).forEach(control => {

        control.disabled =
            processing ||
            finished ||
            playbackIsActive();
    });

    element('card-quantity').disabled =
        processing || !waiting;

    if (processing) {

        document.querySelectorAll(
            '#host-panel button'
        ).forEach(button => {

            button.disabled = true;
        });
    }
}

async function execute(action) {

    if (processing) return;

    processing = true;

    applyState();

    try {

        await action();

    } catch (error) {

        message('Error: ' + error.message);

        console.error(error);

        try {

            await refreshGame();

        } catch (refreshError) {

            console.error(refreshError);
        }

    } finally {

        processing = false;

        applyState();
    }
}

// ========================================
// 3. GENEROS MUSICALES
// ========================================

async function loadGenres() {

    const genres = await bingo.getGenres();

    const container = element('genres-list');

    container.replaceChildren();

    genres.forEach(genre => {

        const label = document.createElement('label');

        const input = document.createElement('input');

        input.type = 'checkbox';
        input.value = genre.slug;
        input.name = 'genre';

        label.append(input, ' ' + genre.name);

        container.appendChild(label);
    });
}

// ========================================
// 4. CONFIGURACION DE RONDAS
// ========================================

async function createRound() {

    if (playbackIsActive()) {

        throw new Error(
            'Esperá a que termine el fragmento musical.'
        );
    }

    const selectionMode =
        element('selection-mode').value;

    const genres = [
        ...document.querySelectorAll(
            'input[name="genre"]:checked'
        )
    ].map(input => input.value);

    if (selectionMode === 'genres' && !genres.length) {

        throw new Error(
            'Seleccioná al menos un género.'
        );
    }

    const activeRound = rounds.find(
        item => item.status === 'playing'
    );

    const round = await bingo.createRound(

        currentRoomId,

        {
            songCount: Number(
                element('song-count').value
            ),

            clipSeconds: Number(
                element('clip-seconds').value
            ),

            selectionMode,

            genres
        }
    );

    if (!activeRound) {

        cancelCurrentPlayback();

        clearPrizeResult();

        currentRoundId = round.round_id;

        lastSong = null;
    }

    await refreshGame();

    message(

        activeRound
            ? `Ronda ${round.round_number} creada. La ronda activa se conserva.`
            : 'Ronda creada. Ahora prepará los cartones.'
    );
}

async function refreshGame() {

    const previousRoundId = currentRoundId;

    const [room, updatedRounds] = await Promise.all([

        getRoom(currentRoomId),

        bingo.getRounds(currentRoomId)
    ]);

    roomStatus = room.status;

    rounds = updatedRounds;

    const activeRound = rounds.find(
        round => round.status === 'playing'
    );

    const waitingRound = rounds.find(
        round => round.status === 'waiting'
    );

    if (activeRound) {

        currentRoundId = activeRound.id;

    } else if (!selectedRound()) {

        currentRoundId =
            waitingRound?.id ||
            rounds[0]?.id ||
            null;
    }

    if (
        previousRoundId !== currentRoundId ||
        selectedRound()?.status !== 'playing' ||
        roomStatus === 'finished'
    ) {

        cancelCurrentPlayback();

        clearPrizeResult();

        lastSong = null;

        element('current-song').textContent = '';
    }

    const selector = element('round-selector');

    const labels = {

        waiting: 'Preparación',

        playing: 'En juego',

        finished: 'Finalizada'
    };

    selector.replaceChildren();

    rounds.forEach(round => {

        selector.add(new Option(

            `Ronda ${round.round_number} — ${labels[round.status]}`,

            round.id
        ));
    });

    selector.value = currentRoundId || '';

    if (currentRoundId) {

        await refreshCards();

        await refreshPlayedSongs();

    } else {

        cards = [];

        playedSongs = [];

        element('cards-preview').replaceChildren();

        element('prize-card').replaceChildren();

        element('played-songs').replaceChildren();
    }

    applyState();
}

// ========================================
// 5. CARTONES
// ========================================

async function generateCards() {

    const quantity = Number(
        element('card-quantity').value
    );

    if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
    ) {

        throw new Error(
            'Ingresá entre 1 y 50 cartones.'
        );
    }

    if (selectedRound()?.status !== 'waiting') {

        throw new Error(
            'La ronda debe estar en preparación.'
        );
    }

    const previousSongCount =
        Number(selectedRound()?.filters?.song_count) || 0;

    await bingo.generatePrintedCards(

        currentRoundId,

        quantity
    );

    await refreshGame();

    const updatedSongCount =
        Number(selectedRound()?.filters?.song_count) || 0;

    const extraSongs =
        Math.max(0, updatedSongCount - previousSongCount);

    if (extraSongs > 0) {

        message(
            `Se generaron ${quantity} cartones. ` +
            `Se incorporaron ${extraSongs} canciones adicionales ` +
            `para evitar cartones idénticos. ` +
            `Total de canciones: ${updatedSongCount}.`
        );

    } else {

        message(
            `Se generaron ${quantity} cartones. ` +
            'Podés imprimirlos o iniciar la ronda.'
        );
    }
}

async function refreshCards() {

    cards = await bingo.getCards(currentRoundId);

    const preview = element('cards-preview');

    const prizeSelector = element('prize-card');

    const previousCard = prizeSelector.value;

    preview.replaceChildren();

    prizeSelector.replaceChildren();

    const round = selectedRound();

    cards.filter(
        card => card.format === 'printed'
    ).forEach(card => {

        prizeSelector.add(new Option(

            `Cartón ${card.card_number}`,

            card.id
        ));

        const article =
            document.createElement('article');

        article.className = 'bingo-card';

        const title =
            document.createElement('h4');

        title.textContent =
            `Bingo Musical — Ronda ${round.round_number} — Cartón ${card.card_number}`;

        const table =
            document.createElement('table');

        const cells = [...card.bingo_card_cells]
            .sort((a, b) => a.position - b.position);

        for (let row = 0; row < 3; row++) {

            const tr = table.insertRow();

            for (let column = 0; column < 3; column++) {

                const cell = cells[row * 3 + column];

                const td = tr.insertCell();

                const name =
                    document.createElement('strong');

                name.textContent =
                    cell?.bingo_songs?.title || '';

                const artist =
                    document.createElement('small');

                artist.textContent =
                    cell?.bingo_songs?.artist || '';

                td.append(

                    name,

                    document.createElement('br'),

                    artist
                );
            }
        }

        article.append(title, table);

        preview.appendChild(article);
    });

    if ([...prizeSelector.options].some(
        option => option.value === previousCard
    )) {

        prizeSelector.value = previousCard;
    }

    applyState();
}

function printCards() {

    const preview = element('cards-preview');

    if (!preview.children.length) {

        message('Primero generá los cartones.');

        return;
    }

    element('print-area')?.remove();

    element('print-styles')?.remove();

    const printArea = document.createElement('div');

    printArea.id = 'print-area';

    printArea.innerHTML = preview.innerHTML;

    const styles = document.createElement('style');

    styles.id = 'print-styles';

    styles.textContent = `

        #print-area {
            display: none;
        }

        @media print {

            @page {
                size: A4;
                margin: 12mm;
            }

            body > *:not(#print-area) {
                display: none !important;
            }

            body {
                margin: 0;
                padding: 0;
                background: white;
            }

            #print-area {
                display: block !important;
                color: black;
                background: white;
                font-family: Arial, sans-serif;
            }

            #print-area article {
                break-inside: avoid;
                page-break-inside: avoid;
                margin-bottom: 24px;
            }

            #print-area table {
                width: 100%;
                border-collapse: collapse;
                table-layout: fixed;
            }

            #print-area td {
                border: 1px solid black;
                padding: 12px;
                height: 65px;
                text-align: center;
                overflow-wrap: anywhere;
            }
        }
    `;

    document.head.appendChild(styles);

    document.body.appendChild(printArea);

    window.addEventListener('afterprint', () => {

        printArea.remove();

        styles.remove();

    }, { once: true });

    window.print();
}

// ========================================
// 6. HISTORIAL MUSICAL
// ========================================

async function refreshPlayedSongs() {

    const roundId = currentRoundId;

    const songs = await bingo.getPlayedSongs(roundId);

    if (roundId !== currentRoundId) return;

    playedSongs = songs;

    const list = element('played-songs');

    list.replaceChildren();

    [...playedSongs].reverse().forEach(item => {

        const li = document.createElement('li');

        const song = item.bingo_songs;

        li.textContent =
            `${song?.title || ''} — ${song?.artist || ''}`;

        list.appendChild(li);
    });

    const last = playedSongs.at(-1);

    if (last?.bingo_songs) {

        lastSong = {

            ...last.bingo_songs,

            song_id: last.bingo_songs.id,

            position: last.position,

            clip_seconds: selectedRound()?.clip_seconds
        };

    } else {

        lastSong = null;
    }

    applyState();
}

// ========================================
// 7. CONTROL DE REPRODUCCION
// ========================================

function playbackIsActive() {

    return [

        'loading',

        'playing',

        'paused'

    ].includes(playbackState);
}

function cancelCurrentPlayback() {

    playbackVersion++;

    stopPlayback();

    playbackState = 'idle';

    applyState();
}

async function playNextSong() {

    if (

        processing ||

        playbackIsActive() ||

        selectedRound()?.status !== 'playing'

    ) return;

    const roundId = currentRoundId;

    const version = ++playbackVersion;

    let song;

    playbackState = 'loading';

    processing = true;

    applyState();

    try {

        song = await bingo.nextSong(roundId);

        if (song.completed) {

            playbackState = 'completed';

            await refreshPlayedSongs();

            message(
                'Todas las canciones fueron reproducidas.'
            );

            return;
        }

    } catch (error) {

        playbackState = 'error';

        message(error.message);

        return;

    } finally {

        processing = false;

        applyState();
    }

    if (version !== playbackVersion) return;

    await reproduceSong(

        song,

        roundId,

        version,

        true
    );
}

async function reproduceSong(
    song,
    roundId,
    version,
    registerSong
) {

    try {

        message('Cargando fragmento musical...');

        await playSong(

            song,

            remaining => {

                if (version !== playbackVersion) return;

                element('current-song').textContent =
                    `Canción ${song.position} | ${remaining} segundos`;
            },

            state => {

                if (version !== playbackVersion) return;

                playbackState =
                    state === 'completed'
                        ? 'loading'
                        : state;

                applyState();
            }
        );

        if (version !== playbackVersion) return;

        if (registerSong) {

            while (processing) {

                await new Promise(
                    resolve => setTimeout(resolve, 100)
                );

                if (version !== playbackVersion) return;
            }

            processing = true;

            applyState();

            try {

                await bingo.confirmSong(

                    roundId,

                    song.song_id
                );

                if (version !== playbackVersion) return;

                lastSong = song;

                await refreshPlayedSongs();

            } finally {

                processing = false;
            }
        }

        if (version !== playbackVersion) return;

        playbackState = 'completed';

        element('current-song').textContent =
            `${song.title} — ${song.artist}`;

        message(

            registerSong
                ? 'Fragmento completado.'
                : 'Repetición finalizada. Historial sin cambios.'
        );

    } catch (error) {

        if (version !== playbackVersion) return;

        playbackState = 'error';

        message(

            'No se pudo completar el fragmento. ' +

            error.message
        );

        console.error(error);

    } finally {

        if (version === playbackVersion) {

            applyState();
        }
    }
}

async function repeatSong() {

    if (processing) return;

    if (

        playbackState === 'playing' ||

        playbackState === 'paused'

    ) {

        repeatPlayback();

        return;
    }

    if (!lastSong || playbackIsActive()) return;

    const version = ++playbackVersion;

    playbackState = 'loading';

    applyState();

    await reproduceSong(

        lastSong,

        currentRoundId,

        version,

        false
    );
}

// ========================================
// 8. VALIDACION DE PREMIOS
// ========================================

async function validatePrize(claimType) {

    const cardId = element('prize-card').value;

    const resultElement = element('prize-result');

    const cardNumber =
        element('prize-card').selectedOptions[0]?.textContent;

    resultElement.hidden = false;

    resultElement.style.padding = '12px';

    resultElement.style.borderRadius = '4px';

    resultElement.style.background = '#f5f5f5';

    resultElement.style.color = '#333';

    if (!cardId) {

        resultElement.textContent =
            'Seleccioná un cartón.';

        return;
    }

    resultElement.textContent =
        'Verificando premio...';

    try {

        const result = await bingo.claimPrize(
            cardId,
            claimType
        );

        const prize =
            claimType === 'line' ? 'Línea' : 'Bingo';

        if (result.approved) {

            resultElement.textContent =
                `${cardNumber}: ¡${prize} válido!`;

            resultElement.style.background = '#e8f5e9';

            resultElement.style.color = '#1b5e20';

        } else {

            resultElement.textContent =
                `${cardNumber}: ${prize} no válido.`;

            resultElement.style.background = '#ffebee';

            resultElement.style.color = '#b71c1c';
        }

    } catch (error) {

        resultElement.textContent =
            'No se pudo verificar el premio. ' +
            error.message;

        resultElement.style.background = '#ffebee';

        resultElement.style.color = '#b71c1c';
    }
}

// ========================================
// 9. REINICIO DE PARTIDA
// ========================================

async function resetGame() {

    const confirmed = confirm(

        '¿Reiniciar toda la partida?\n\n' +

        'Se borrarán las canciones reproducidas, ' +

        'las marcas y los premios obtenidos.\n\n' +

        'Se conservarán los cartones, las rondas ' +

        'y los participantes.'
    );

    if (!confirmed) return;

    cancelCurrentPlayback();

    await bingo.resetGame(currentRoomId);

    clearPrizeResult();

    lastSong = null;

    currentRoundId = null;

    element('current-song').textContent = '';

    await refreshGame();

    message(
        'Partida reiniciada. Los cartones se conservaron.'
    );
}

// ========================================
// 10. EVENTOS
// ========================================

function bindEvents() {

    element('selection-mode').onchange = event => {

        element('genres-fieldset').hidden =
            event.target.value !== 'genres';
    };

    element('round-form').onsubmit = event => {

        event.preventDefault();

        execute(createRound);
    };

    element('round-selector').onchange = event => {

        const nextRoundId = event.target.value;

        if (playbackIsActive()) {

            event.target.value = currentRoundId;

            return;
        }

        execute(async () => {

            cancelCurrentPlayback();

            clearPrizeResult();

            currentRoundId = nextRoundId;

            lastSong = null;

            element('current-song').textContent = '';

            await refreshGame();
        });
    };

    element('delete-round').onclick = () => execute(

        async () => {

            if (!currentRoundId) return;

            if (selectedRound()?.status !== 'waiting') {

                throw new Error(
                    'Solo se pueden eliminar rondas pendientes.'
                );
            }

            if (!confirm(

                '¿Eliminar esta ronda y sus cartones?'

            )) return;

            await bingo.deleteRound(currentRoundId);

            currentRoundId = null;

            lastSong = null;

            clearPrizeResult();

            await refreshGame();

            message('Ronda eliminada.');
        }
    );

    element('generate-cards').onclick =
        () => execute(generateCards);

    element('print-cards').onclick = printCards;

    element('start-round').onclick = () => execute(

        async () => {

            await bingo.startRound(currentRoundId);

            clearPrizeResult();

            await refreshGame();

            message(
                'Ronda iniciada. Reproducí la primera canción.'
            );
        }
    );

    element('next-song').onclick = playNextSong;

    element('repeat-song').onclick = repeatSong;

    element('pause-song').onclick = () => {

        pausePlayback();
    };

    element('resume-song').onclick = () => {

        resumePlayback();
    };

    element('prize-card').onchange = clearPrizeResult;

    element('claim-line').onclick =
        () => execute(() => validatePrize('line'));

    element('claim-bingo').onclick =
        () => execute(() => validatePrize('bingo'));

    element('finish-round').onclick = () => execute(

        async () => {

            if (!confirm(
                '¿Finalizar esta ronda?'
            )) return;

            cancelCurrentPlayback();

            await bingo.finishRound(currentRoundId);

            clearPrizeResult();

            lastSong = null;

            await refreshGame();

            message(
                'Ronda finalizada. Seleccioná la siguiente ronda o finalizá la partida.'
            );
        }
    );

    element('reset-game').onclick =
        () => execute(resetGame);

    element('finish-game').onclick = () => execute(

        async () => {

            if (!confirm(

                '¿Finalizar toda la partida? ' +

                'Después no podrás reiniciarla.'

            )) return;

            cancelCurrentPlayback();

            await bingo.finishGame(currentRoomId);

            clearPrizeResult();

            lastSong = null;

            await refreshGame();

            message('Partida finalizada.');
        }
    );

    element('new-game').onclick = () => {

        sessionStorage.removeItem(
            'obensgames-bingo-room'
        );

        window.location.reload();
    };
}
