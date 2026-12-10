
// OBENSGAMES
// 009A - Bingo Musical Service
// Fecha: 09/12/2026

import { supabase } from '../../assets/js/supabase.js';
import { ensureSession } from '../../assets/js/auth.js';

// ========================================
// 1. COMUNICACION CON SUPABASE
// ========================================

async function rpc(functionName, parameters = {}) {

    await ensureSession();

    const { data, error } = await supabase.rpc(
        functionName,
        parameters
    );

    if (error) throw error;

    return data;
}

async function read(query) {

    await ensureSession();

    const { data, error } = await query();

    if (error) throw error;

    return data;
}

// ========================================
// 2. BIBLIOTECA MUSICAL
// ========================================

export function getSongs() {

    return read(() => supabase
        .from('bingo_songs')
        .select('*')
        .eq('active', true)
        .order('title')
    );
}

export function getGenres() {

    return read(() => supabase
        .from('bingo_genres')
        .select('id, slug, name')
        .order('name')
    );
}

// ========================================
// 3. GESTION DE RONDAS
// ========================================

export function createRound(roomId, options = {}) {

    return rpc('bingo_create_round', {

        p_room_id: roomId,

        p_song_count: options.songCount ?? 30,

        p_clip_seconds: options.clipSeconds ?? 15,

        p_selection_mode: options.selectionMode ?? 'random',

        p_genres: options.genres ?? [],

        p_song_ids: options.songIds ?? []

    });
}

export function getRounds(roomId) {

    return read(() => supabase
        .from('bingo_rounds')
        .select('*')
        .eq('room_id', roomId)
        .order('round_number')
    );
}

export function deleteRound(roundId) {

    return rpc('bingo_delete_round', {
        p_round_id: roundId
    });
}

// ========================================
// 4. GENERACION DE CARTONES
// ========================================

export function generatePrintedCards(roundId, quantity) {

    return rpc('bingo_generate_printed_cards', {

        p_round_id: roundId,

        p_quantity: quantity

    });
}

export function getDigitalCard(roundId) {

    return rpc('bingo_get_digital_card', {
        p_round_id: roundId
    });
}

export function getCards(roundId) {

    return read(() => supabase
        .from('bingo_cards')
        .select(`
            id,
            card_number,
            format,
            bingo_card_cells (
                id,
                position,
                marked,
                song_id,
                bingo_songs (
                    title,
                    artist
                )
            )
        `)
        .eq('round_id', roundId)
        .order('card_number')
    );
}

// ========================================
// 5. CONTROL DE LA PARTIDA
// ========================================

export function startRound(roundId) {

    return rpc('bingo_start_round', {
        p_round_id: roundId
    });
}

export function nextSong(roundId) {

    return rpc('bingo_next_song', {
        p_round_id: roundId
    });
}

export function finishRound(roundId) {

    return rpc('bingo_finish_round', {
        p_round_id: roundId
    });
}

export function finishGame(roomId) {

    return rpc('bingo_finish_game', {
        p_room_id: roomId
    });
}

export function getPlayedSongs(roundId) {

    return read(() => supabase
        .from('bingo_round_songs')
        .select(`
            position,
            played_at,
            bingo_songs (
                id,
                title,
                artist,
                youtube_id,
                start_seconds
            )
        `)
        .eq('round_id', roundId)
        .not('played_at', 'is', null)
        .order('position')
    );
}

// ========================================
// 6. VALIDACION DE PREMIOS
// ========================================

export function claimPrize(cardId, claimType) {

    return rpc('bingo_claim_prize', {

        p_card_id: cardId,

        p_claim_type: claimType

    });
}

export function markCell(cellId, marked) {

    return rpc('bingo_mark_cell', {

        p_cell_id: cellId,

        p_marked: marked

    });
}

// Confirmar una cancion reproducida.

export function confirmSong(roundId, songId) {

    return rpc('bingo_confirm_song', {

        p_round_id: roundId,

        p_song_id: songId

    });
}

// Reiniciar la partida conservando los cartones.

export function resetGame(roomId) {

    return rpc('bingo_reset_game', {

        p_room_id: roomId

    });
}
