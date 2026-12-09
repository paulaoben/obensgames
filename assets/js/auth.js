
// OBENSGAMES
// 007A.2 - Authentication
// Fecha: 09/12/2026
// Gestion de identidad y sesiones.

// ========================================
// 1. IMPORTAR CLIENTE DE SUPABASE
// ========================================

import { supabase } from './supabase.js';

// ========================================
// 2. INICIAR O RECUPERAR SESION
// ========================================

let pendingSession = null;

export async function ensureSession() {

    if (!pendingSession) {
        pendingSession = initializeSession()
            .finally(() => {
                pendingSession = null;
            });
    }

    return pendingSession;
}

async function initializeSession() {

    const { data, error } =
        await supabase.auth.getSession();

    if (error) {
        throw error;
    }

    // Recuperar una sesion existente.

    if (data.session) {
        return data.session;
    }

    // Crear una identidad anonima.

    const { data: anonymousData, error: anonymousError } =
        await supabase.auth.signInAnonymously();

    if (anonymousError) {
        throw anonymousError;
    }

    return anonymousData.session;
}

// ========================================
// 3. OBTENER USUARIO ACTUAL
// ========================================

export async function getCurrentUser() {

    const session = await ensureSession();

    return session.user;
}

// ========================================
// 4. CERRAR SESION
// ========================================

export async function signOut() {

    const { error } = await supabase.auth.signOut({
        scope: 'local'
    });

    if (error) {
        throw error;
    }
}
