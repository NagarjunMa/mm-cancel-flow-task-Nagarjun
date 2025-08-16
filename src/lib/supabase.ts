// src/lib/supabase.ts
// Supabase client configuration for database connections
// Does not include authentication setup or advanced features

// Re-export the client-side Supabase instance
export { supabase } from './supabase-client';

// Note: For server-side admin operations, import from './supabase-server'
// This file is kept for backward compatibility 