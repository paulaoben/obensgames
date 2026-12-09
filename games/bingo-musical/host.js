
// OBENSGAMES
// 009B - Host Dashboard
// Fecha: 09/12/2026

import * as bingo from './bingo-service.js';
import { playSong, stopPlayback } from './player.js';

let currentRoomId = null;
let currentRoundId = null;

// ========================================
// 1. PANEL DEL ANFITRION
// ========================================

export async function initializeHost(roomId) {

    currentRoomId = roomId;

    const existingPanel =
        document.getElementById('host-panel');

    if (existingPanel) existingPanel.remove();

    const panel = document.createElement('section');

    panel.id = 'host-panel';

    panel.innerHTML = `

        <hr>

        <h2>Panel del anfitrión</h2>

        <section>

            <h3>Configurar ronda</h3>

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

                <label for="clip-seconds">
                    Segundos por canción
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

                <button type="submit">
                    Crear ronda
                </button>

            </form>

        </section>

        <section>

            <h3>Rondas de la partida</h3>

            <select id="round-selector">
                <option value="">
                    Seleccionar ronda
                </option>
            </select>

            <button id="delete-round" type="button">
                Eliminar ronda
            </button>

        </section>

        <section id="cards-section" hidden>

            <h3>Cartones imprimibles</h3>

            <label for="card-quantity">
                Cantidad de cartones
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

            <div id="cards-preview"></div>

        </section>

        <section id="playback-section" hidden>

            <h3>Control de reproducción</h3>

            <button id="start-round" type="button">
                Iniciar ronda
            </button>

            <button id="next-song" type="button">
                Siguiente canción
            </button>

            <button id="finish-round" type="button">
                Finalizar ronda
            </button>

            <p id="current-song"></p>

            <div id="youtube-player"></div>

            <h4>Canciones registradas</h4>

            <ol id="played-songs"></ol>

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

        </section>

        <hr>

        <button id="finish-game" type="button">
            Finalizar partida
        </button>

        <p id="host-status"
           role="status"
           aria-live="polite"></p>

    `;

    document.querySelector('main').appendChild(panel);

    bindEvents();

    await loadGenres();
    await refreshRounds();
}

// ========================================
// 2. UTILIDADES
// ========================================

function element(id) {

    return document.getElementById(id);
}

function message(text) {

    element('host-status').textContent = text;
}

let processing = false;

async function execute(action) {

    if (processing) return;

    processing = true;

    const buttons = [
        ...document.querySelectorAll('#host-panel button')
    ].filter(button => !button.disabled);

    buttons.forEach(button => button.disabled = true);

    try {

        await action();

    } catch (error) {

        message('Error: ' + error.message);
        console.error(error);

    } finally {

        buttons.forEach(button => button.disabled = false);

        processing = false;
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

        container.append(
            label,
            document.createElement('br')
        );

    });
}

// ========================================
// 4. CONFIGURACION DE RONDAS
// ========================================

async function createRound() {

    const genres = [
        ...document.querySelectorAll(
            'input[name="genre"]:checked'
        )
    ].map(input => input.value);

    const selectionMode =
        element('selection-mode').value;

    if (selectionMode === 'genres' && !genres.length) {

        throw new Error('Seleccioná al menos un género.');
    }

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

    currentRoundId = round.round_id;

    await refreshRounds();

    message('Ronda creada correctamente.');
}

async function refreshRounds() {

    const rounds = await bingo.getRounds(currentRoomId);

    const selector = element('round-selector');

    selector.replaceChildren(
        new Option('Seleccionar ronda', '')
    );

    rounds.forEach(round => {

        selector.add(new Option(

            `Ronda ${round.round_number} - ${round.status}`,

            round.id

        ));
    });

    if (!rounds.some(round => round.id === currentRoundId)) {

        currentRoundId = null;
    }

    selector.value = currentRoundId || '';

    await selectRound();
}

async function selectRound() {

    currentRoundId = element('round-selector').value;

    const selected = Boolean(currentRoundId);

    element('cards-section').hidden = !selected;
    element('playback-section').hidden = !selected;
    element('prizes-section').hidden = !selected;

    element('current-song').textContent = '';

    if (!selected) return;

    await refreshCards();
    await refreshPlayedSongs();
}

// ========================================
// 5. CARTONES
// ========================================

async function generateCards() {

    const quantity = Number(
        element('card-quantity').value
    );

    await bingo.generatePrintedCards(
        currentRoundId,
        quantity
    );

    await refreshCards();

    message('Cartones generados correctamente.');
}

async function refreshCards() {

    const cards = await bingo.getCards(currentRoundId);

    const preview = element('cards-preview');

    const prizeSelector = element('prize-card');

    preview.replaceChildren();
    prizeSelector.replaceChildren();

    cards
        .filter(card => card.format === 'printed')
        .forEach(card => {

            prizeSelector.add(new Option(
                `Cartón ${card.card_number}`,
                card.id
            ));

            const article =
                document.createElement('article');

            article.className = 'bingo-card';

            const title = document.createElement('h4');

            title.textContent =
                `Bingo Musical - Cartón ${card.card_number}`;

            const table = document.createElement('table');

            table.style.borderCollapse = 'collapse';

            const cells = [...card.bingo_card_cells]
                .sort((a, b) => a.position - b.position);

            for (let row = 0; row < 3; row++) {

                const tr = table.insertRow();

                for (let column = 0; column < 3; column++) {

                    const cell = cells[row * 3 + column];

                    const td = tr.insertCell();

                    td.style.border = '1px solid black';
                    td.style.padding = '12px';
                    td.style.width = '140px';
                    td.style.height = '70px';
                    td.style.textAlign = 'center';

                    const song = cell?.bingo_songs;

                    const name = document.createElement('strong');

                    name.textContent = song?.title || '';

                    const artist = document.createElement('small');

                    artist.textContent = song?.artist || '';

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
}

function printCards() {

    const preview = element('cards-preview');

    if (!preview.children.length) {

        message('Primero generá los cartones.');
        return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {

        message('Permití las ventanas emergentes.');
        return;
    }

    printWindow.document.write(`

        <!DOCTYPE html>

        <html lang="es">

        <head>

            <meta charset="UTF-8">

            <title>Obensgames - Cartones</title>

            <style>

                body {
                    font-family: Arial, sans-serif;
                    color: black;
                }

                article {
                    break-inside: avoid;
                    margin-bottom: 24px;
                }

                table {
                    width: 100%;
                    table-layout: fixed;
                }

                td {
                    overflow-wrap: anywhere;
                }

                @page {
                    size: A4;
                    margin: 12mm;
                }

            </style>

        </head>

        <body>

            ${preview.innerHTML}

        </body>

        </html>

    `);

    printWindow.document.close();

    printWindow.focus();

    printWindow.print();
}

// ========================================
// 6. CONTROL DE RONDAS
// ========================================

async function refreshPlayedSongs() {

    const songs = await bingo.getPlayedSongs(
        currentRoundId
    );

    const list = element('played-songs');

    list.replaceChildren();

    songs.forEach(item => {

        const li = document.createElement('li');

        const song = item.bingo_songs;

        li.textContent =
            `${song?.title || ''} - ${song?.artist || ''}`;

        list.appendChild(li);

    });
}

// ========================================
// 7. EVENTOS
// ========================================

function bindEvents() {

    element('selection-mode').addEventListener(
        'change',
        event => {

            element('genres-fieldset').hidden =
                event.target.value !== 'genres';

        }
    );

    element('round-form').addEventListener(
        'submit',
        event => {

            event.preventDefault();

            execute(createRound);

        }
    );

    element('round-selector').addEventListener(
        'change',
        () => execute(selectRound)
    );

    element('delete-round').onclick = () => execute(
        async () => {

            if (!currentRoundId) return;

            if (!confirm('¿Eliminar esta ronda?')) return;

            await bingo.deleteRound(currentRoundId);

            currentRoundId = null;

            await refreshRounds();

            message('Ronda eliminada.');
        }
    );

    element('generate-cards').onclick =
        () => execute(generateCards);

    element('print-cards').onclick = printCards;

    element('start-round').onclick = () => execute(
        async () => {

            await bingo.startRound(currentRoundId);

            await refreshRounds();

            message('Ronda iniciada.');
        }
    );

   element('next-song').onclick =
    () => execute(playNextSong);

    element('finish-round').onclick = () => execute(
        async () => {

            if (!confirm('¿Finalizar esta ronda?')) return;

            await bingo.finishRound(currentRoundId);

            await refreshRounds();

            message('Ronda finalizada.');
        }
    );

   element('claim-line').onclick =
    () => execute(() => validatePrize('line'));

   element('claim-bingo').onclick =
    () => execute(() => validatePrize('bingo'));

    element('finish-game').onclick = () => execute(
        async () => {

            if (!confirm('¿Finalizar toda la partida?')) return;

            await bingo.finishGame(currentRoomId);

            await refreshRounds();

            message('Partida finalizada.');
        }
    );
}


// ========================================
// 8. REPRODUCCION MUSICAL
// ========================================

async function playNextSong() {

    if (!currentRoundId) return;

    const roundId = currentRoundId;

    const song = await bingo.nextSong(roundId);

    if (song.completed) {

        message('Todas las canciones fueron reproducidas.');

        return;
    }

    const selector = element('round-selector');

    selector.disabled = true;

    try {

        message('Cargando canción...');

        element('current-song').textContent =
            'Canción ' + song.position;

        await playSong(song, remaining => {

            element('current-song').textContent =
                'Canción ' + song.position +
                ' | ' + remaining + ' segundos';

        });

        await bingo.confirmSong(
            roundId,
            song.song_id
        );

        element('current-song').textContent =
            song.title + ' - ' + song.artist;

        await refreshPlayedSongs();

        message('Canción reproducida correctamente.');

    } catch (error) {

        stopPlayback();

        message(
            'No se confirmó la canción. ' +
            'Podés volver a intentarlo. ' +
            error.message
        );

    } finally {

        selector.disabled = false;
    }
}

// ========================================
// 9. VALIDACION DE PREMIOS
// ========================================

async function validatePrize(claimType) {

    const cardId = element('prize-card').value;

    if (!cardId) {

        message('Seleccioná un cartón.');

        return;
    }

    const result = await bingo.claimPrize(
        cardId,
        claimType
    );

    const prize = claimType === 'line'
        ? 'Línea'
        : 'Bingo';

    if (result.approved) {

        message(prize + ' válido. ¡Felicitaciones!');

        alert('¡' + prize.toUpperCase() + ' VÁLIDO!');

    } else {

        message(
            prize + ' no válido. ' +
            'El cartón todavía no cumple las condiciones.'
        );

        alert(prize + ' no válido.');
    }
}
