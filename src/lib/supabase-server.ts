import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
console.log(supabaseServiceRoleKey)
if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('Missing required environment variables for Supabase admin client');
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
