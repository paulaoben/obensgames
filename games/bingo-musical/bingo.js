
// OBENSGAMES
// 008C.2 - Bingo Musical Room Integration
// Fecha: 09/12/2026
// Integracion de formularios y salas de espera.

// ========================================
// 1. IMPORTAR DEPENDENCIAS
// ========================================

import {
    createRoom,
    joinRoom,
    getRoomPlayers
} from '../../assets/js/rooms.js';
import { supabase } from '../../assets/js/supabase.js';
import { initializeHost } from './host.js';

// ========================================
// 2. ELEMENTOS DE LA INTERFAZ
// ========================================

const createForm =
    document.getElementById('create-room-form');

const joinForm =
    document.getElementById('join-room-form');

const status =
    document.getElementById('status');

const roomView =
    document.getElementById('room-view');

const playersList =
    document.getElementById('players-list');

const refreshButton =
    document.getElementById('refresh-players');

// ========================================
// 3. ESTADO DE LA PARTIDA
// ========================================

let currentRoom = null;
let isProcessing = false;

// ========================================
// 4. GESTION DE ESTADOS
// ========================================

function setProcessing(value) {

    isProcessing = value;

    document.querySelectorAll(
        'form button[type="submit"]'
    ).forEach(button => {

        button.disabled = value;

    });
}

function showStatus(message) {

    status.textContent = message;
}

// ========================================
// 5. CREAR PARTIDA
// ========================================

createForm.addEventListener('submit', async event => {

    event.preventDefault();

    if (isProcessing) return;

    const name =
        document.getElementById('host-name').value.trim();

    if (!name) {
        showStatus('Ingresá tu nombre.');
        return;
    }

    setProcessing(true);
    showStatus('Creando partida...');

    try {

        const room = await createRoom(
            'bingo-musical',
            name
        );

        await openRoom(room);

    } catch (error) {

        showStatus(
            'No se pudo crear la partida: ' + error.message
        );

        console.error(error);

    } finally {

        setProcessing(false);

    }
});

// ========================================
// 6. UNIRSE A UNA PARTIDA
// ========================================

joinForm.addEventListener('submit', async event => {

    event.preventDefault();

    if (isProcessing) return;

    const name =
        document.getElementById('player-name').value.trim();

    const code =
        document.getElementById('room-code')
            .value.trim().toUpperCase();

    if (!name || !/^[A-F0-9]{6}$/.test(code)) {

        showStatus('Revisá tu nombre y el código.');
        return;

    }

    setProcessing(true);
    showStatus('Buscando partida...');

    try {

        const room = await joinRoom(code, name);

        await openRoom(room);

    } catch (error) {

        showStatus(
            'No se pudo ingresar: ' + error.message
        );

        console.error(error);

    } finally {

        setProcessing(false);

    }
});

// ========================================
// 7. ABRIR SALA DE ESPERA
// ========================================

async function openRoom(room) {

    currentRoom = room;

    document.getElementById(
        'current-room-code'
    ).textContent = room.code;

    document.getElementById(
        'current-role'
    ).textContent =
        room.role === 'host'
            ? 'Anfitrión'
            : 'Participante';

    createForm.closest('section').hidden = true;
    joinForm.closest('section').hidden = true;

    roomView.hidden = false;

    showStatus('Ingresaste correctamente a la partida.');

    await subscribeToRoom(room.room_id);

    await refreshPlayers();

// Mostrar el panel exclusivamente al anfitrion.

if (room.role === 'host') {

    try {

        await initializeHost(room.room_id);

    } catch (error) {

        showStatus(
            'Sala creada, pero no se pudo cargar el panel: '
            + error.message
        );

        console.error(error);
    }
}
}

// ========================================
// 8. ACTUALIZAR PARTICIPANTES
// ========================================

async function refreshPlayers() {

    if (!currentRoom) return;

    refreshButton.disabled = true;

    try {

        const players = await getRoomPlayers(
            currentRoom.room_id
        );

        playersList.replaceChildren();

        players.forEach(player => {

            const item = document.createElement('li');

            item.textContent = player.display_name;

            playersList.appendChild(item);

        });

    } catch (error) {

        showStatus(
            'No se pudieron actualizar los participantes.'
        );

        console.error(error);

    } finally {

        refreshButton.disabled = false;

    }
}

refreshButton.addEventListener(
    'click',
    refreshPlayers
);


// ========================================
// 9. SINCRONIZACION EN TIEMPO REAL
// ========================================

// 008E - Realtime Room Synchronization
// Fecha: 09/12/2026

let roomChannel = null;

async function subscribeToRoom(roomId) {

    if (roomChannel) {

        await supabase.removeChannel(roomChannel);

    }

    roomChannel = supabase
        .channel(`room-players-${roomId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'room_players',
                filter: `room_id=eq.${roomId}`
            },
            () => {
                refreshPlayers();
            }
        )
        .subscribe(subscriptionStatus => {

            if (subscriptionStatus === 'SUBSCRIBED') {

                refreshPlayers();

            }

            if (
                subscriptionStatus === 'CHANNEL_ERROR' ||
                subscriptionStatus === 'TIMED_OUT'
            ) {

                showStatus(
                    'Actualización automática no disponible. ' +
                    'Podés actualizar manualmente.'
                );

            }

        });
}
