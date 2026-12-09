
// OBENSGAMES
// 007A - Frontend Configuration
// Fecha: 09/12/2026
// Conexion centralizada con Supabase.

// ========================================
// 1. IMPORTAR BIBLIOTECA
// ========================================

import { createClient } from
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// ========================================
// 2. CONFIGURACION PUBLICA
// ========================================

const SUPABASE_URL =
    'https://bxakwosqlmweunrjvmgo.supabase.co';

const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_y21Tcu6frWtFiJKruHaXKQ_7QyVeX47';

// ========================================
// 3. INICIALIZAR CLIENTE
// ========================================

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false
        }
    }
);
