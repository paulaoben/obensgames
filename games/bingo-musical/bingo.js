
// OBENSGAMES
// 011D.3 - Room Management and Recovery
// Fecha: 09/12/2026

import {
    createRoom,
    joinRoom,
    getRoomPlayers,
    getActiveRooms
} from '../../assets/js/rooms.js';

import { supabase } from '../../assets/js/supabase.js';
import { initializeHost } from './host.js';
import { finishGame } from './bingo-service.js';

// ========================================
// 1. VARIABLES Y REFERENCIAS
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

const storageKey = 'obensgames-bingo-room';

let currentRoom = null;
let isProcessing = false;
let roomChannel = null;
let activeRooms = [];

// ========================================
// 2. UTILIDADES
// ========================================

function showStatus(message) {

    status.textContent = message;
}

function setProcessing(value) {

    isProcessing = value;

    document.querySelectorAll(
        'form button[type="submit"], #active-rooms button'
    ).forEach(button => {

        button.disabled = value;
    });

    if (!value) {

        createForm.querySelector(
            'button[type="submit"]'
        ).disabled = activeRooms.length >= 3;
    }
}

async function execute(action) {

    if (isProcessing) return;

    setProcessing(true);

    try {

        await action();

    } catch (error) {

        showStatus(error.message);

        console.error(error);

    } finally {

        setProcessing(false);
    }
}

// ========================================
// 3. PERSISTENCIA LOCAL
// ========================================

function saveRoom(room, displayName) {

    try {

        sessionStorage.setItem(

            storageKey,

            JSON.stringify({

                code: room.code,

                roomId: room.room_id,

                role: room.role,

                displayName
            })
        );

    } catch (error) {

        console.warn(error);
    }
}

function getSavedRoom() {

    try {

        return JSON.parse(
            sessionStorage.getItem(storageKey)
        );

    } catch {

        return null;
    }
}

function clearSavedRoom() {

    try {

        sessionStorage.removeItem(storageKey);

    } catch (error) {

        console.warn(error);
    }
}

// ========================================
// 4. PANEL DE PARTIDAS ACTIVAS
// ========================================

const activeRoomsPanel =
    document.createElement('section');

activeRoomsPanel.id = 'active-rooms';

activeRoomsPanel.hidden = true;

activeRoomsPanel.style.cssText = `
    max-width: 700px;
    padding: 16px;
    margin: 20px 0;
    border: 1px solid #ccc;
    border-radius: 8px;
    font-family: Arial, sans-serif;
`;

createForm.closest('section').before(
    activeRoomsPanel
);

async function refreshActiveRooms() {

    activeRooms = await getActiveRooms();

    activeRoomsPanel.replaceChildren();

    activeRoomsPanel.hidden =
        activeRooms.length === 0 ||
        Boolean(currentRoom);

    if (!activeRooms.length) return;

    const title = document.createElement('h2');

    title.textContent = 'Tus partidas activas';

    const description = document.createElement('p');

    description.textContent =
        `${activeRooms.length} de 3 salas activas.`;

    activeRoomsPanel.append(
        title,
        description
    );

    activeRooms.forEach(room => {

        const article =
            document.createElement('article');

        article.style.cssText = `
            border: 1px solid #ccc;
            border-radius: 6px;
            padding: 16px;
            margin-bottom: 12px;
        `;

        const heading =
            document.createElement('h3');

        heading.textContent =
            `Partida ${room.code}`;

        const information =
            document.createElement('p');

        const roomStatus =
            room.status === 'playing'
                ? 'En juego'
                : 'En preparación';

        information.textContent =
            `Estado: ${roomStatus}`;

        const date =
            document.createElement('p');

        date.textContent =
            'Creada: ' +
            new Date(room.created_at)
                .toLocaleString('es-AR');

        const resumeButton =
            document.createElement('button');

        resumeButton.type = 'button';

        resumeButton.textContent =
            'Continuar partida';

        resumeButton.style.cssText = `
            background: #222;
            color: white;
            padding: 10px 16px;
            border: 1px solid #222;
            border-radius: 4px;
            margin-right: 8px;
            cursor: pointer;
        `;

        resumeButton.onclick = () => execute(

            async () => {

                await resumeRoom(room);
            }
        );

        const closeButton =
            document.createElement('button');

        closeButton.type = 'button';

        closeButton.textContent =
            'Cerrar partida';

        closeButton.style.padding = '10px 16px';

        closeButton.onclick = () => execute(

            async () => {

                if (!confirm(

                    `¿Cerrar la partida ${room.code}?\n\n` +

                    'No podrás continuar jugando en esta sala.'

                )) return;

                await finishGame(room.id);

                const savedRoom = getSavedRoom();

                if (savedRoom?.roomId === room.id) {

                    clearSavedRoom();
                }

                await refreshActiveRooms();

                showStatus('Partida cerrada.');
            }
        );

        article.append(

            heading,

            information,

            date,

            resumeButton,

            closeButton

        );

        activeRoomsPanel.appendChild(article);
    });

    if (activeRooms.length >= 3) {

        const warning =
            document.createElement('p');

        warning.textContent =

            'Alcanzaste el límite de salas activas. ' +

            'Continuá una partida existente o cerrá una ' +

            'para crear otra.';

        activeRoomsPanel.appendChild(warning);
    }
}

// ========================================
// 5. RECUPERACION DE PARTIDAS
// ========================================

async function resumeRoom(room) {

    const players = await getRoomPlayers(room.id);

    const { data, error } =
        await supabase.auth.getUser();

    if (error) throw error;

    const { data: membership, error: membershipError } =
        await supabase
            .from('room_players')
            .select('id, display_name')
            .eq('room_id', room.id)
            .eq('user_id', data.user.id)
            .single();

    if (membershipError) throw membershipError;

    await openRoom(

        {
            room_id: room.id,

            code: room.code,

            role: 'host',

            player_id: membership.id
        },

        membership.display_name
    );
}

// ========================================
// 6. CREAR PARTIDA
// ========================================

createForm.addEventListener(

    'submit',

    event => {

        event.preventDefault();

        execute(async () => {

            const name =
                document.getElementById('host-name')
                    .value.trim();

            if (!name) {

                throw new Error(
                    'Ingresá tu nombre.'
                );
            }

            await refreshActiveRooms();

            if (activeRooms.length >= 3) {

                throw new Error(

                    'Alcanzaste el límite de salas. ' +

                    'Continuá o cerrá una partida existente.'
                );
            }

            showStatus('Creando partida...');

            const room = await createRoom(

                'bingo-musical',

                name
            );

            await openRoom(room, name);
        });
    }
);

// ========================================
// 7. UNIRSE A UNA PARTIDA
// ========================================

joinForm.addEventListener(

    'submit',

    event => {

        event.preventDefault();

        execute(async () => {

            const name =
                document.getElementById('player-name')
                    .value.trim();

            const code =
                document.getElementById('room-code')
                    .value.trim().toUpperCase();

            if (!name || !/^[A-F0-9]{6}$/.test(code)) {

                throw new Error(
                    'Revisá tu nombre y el código.'
                );
            }

            showStatus('Buscando partida...');

            const room = await joinRoom(

                code,

                name
            );

            await openRoom(room, name);
        });
    }
);

// ========================================
// 8. ABRIR SALA
// ========================================

async function openRoom(room, displayName) {

    currentRoom = room;

    saveRoom(room, displayName);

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

    activeRoomsPanel.hidden = true;

    roomView.hidden = false;

    showStatus(
        'Ingresaste correctamente a la partida.'
    );

    await subscribeToRoom(room.room_id);

    await refreshPlayers();

    if (room.role === 'host') {

        await initializeHost(room.room_id);
    }
}

// ========================================
// 9. PARTICIPANTES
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

            const item =
                document.createElement('li');

            item.textContent =
                player.display_name;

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
// 10. SINCRONIZACION EN TIEMPO REAL
// ========================================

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

            () => refreshPlayers()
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

// ========================================
// 11. INICIALIZACION Y RECUPERACION
// ========================================

async function initialize() {

    setProcessing(true);

    showStatus('Buscando partidas activas...');

    try {

        await refreshActiveRooms();

        const savedRoom = getSavedRoom();

        if (savedRoom?.role === 'host') {

            const existingRoom = activeRooms.find(

                room => room.id === savedRoom.roomId
            );

            if (existingRoom) {

                await resumeRoom(existingRoom);

                showStatus(
                    'Partida recuperada correctamente.'
                );

                return;
            }

            clearSavedRoom();
        }

        showStatus('');

    } catch (error) {

        showStatus(

            'No se pudieron recuperar las partidas: ' +

            error.message
        );

        console.error(error);

    } finally {

        setProcessing(false);
    }
}

initialize();
