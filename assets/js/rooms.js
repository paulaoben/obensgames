
// OBENSGAMES
// 008B - Room Management Service
// Fecha: 09/12/2026
// Gestion centralizada de salas multijugador.

// ========================================
// 1. IMPORTAR DEPENDENCIAS
// ========================================

import { supabase } from './supabase.js';
import { ensureSession } from './auth.js';

// ========================================
// 2. CREAR SALA
// ========================================

export async function createRoom(gameSlug, displayName) {

    await ensureSession();

    const { data, error } = await supabase.rpc(
        'create_room',
        {
            p_game_slug: gameSlug,
            p_display_name: displayName.trim()
        }
    );

    if (error) {
        throw error;
    }

    return data;
}

// ========================================
// 3. UNIRSE A UNA SALA
// ========================================

export async function joinRoom(code, displayName) {

    await ensureSession();

    const { data, error } = await supabase.rpc(
        'join_room',
        {
            p_code: code.trim().toUpperCase(),
            p_display_name: displayName.trim()
        }
    );

    if (error) {
        throw error;
    }

    return data;
}

// ========================================
// 4. CONSULTAR SALA
// ========================================

export async function getRoom(roomId) {

    await ensureSession();

    const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

// ========================================
// 5. CONSULTAR PARTICIPANTES
// ========================================

export async function getRoomPlayers(roomId) {

    await ensureSession();

    const { data, error } = await supabase
        .from('room_players')
        .select('id, display_name, joined_at')
        .eq('room_id', roomId)
        .order('joined_at', { ascending: true });

    if (error) {
        throw error;
    }

    return data;
}

// ========================================
// 011D.2 - Active Room Recovery
// Fecha: 09/12/2026
// ========================================

export async function getActiveRooms() {

    const session = await ensureSession();

    const { data, error } = await supabase
        .from('rooms')
        .select('id, code, status, created_at, expires_at, games!inner(slug)')
        .eq('host_id', session.user.id)
        .eq('games.slug', 'bingo-musical')
        .in('status', ['waiting', 'playing'])
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

    if (error) throw error;

    return data;
}
