import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://phctekdirjagqmozsyah.supabase.co';
const supabaseKey = 'sb_publishable_h6G_ziQ8NWU1YOH-decr0A_RG-ZuHGx';

export const supabase = createClient(supabaseUrl, supabaseKey);