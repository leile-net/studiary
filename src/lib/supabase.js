import { createClient } from '@supabase/supabase-js'

const url = 'https://novxlitpvfjqgfnwhasi.supabase.co'
const key = 'sb_publishable_xEZwZiNPu3ju1qfbZsPtcw_guvGjuO1'

export const supabase = createClient(url, key)

export function isMissingTable(error) {
  return error?.code === 'PGRST205' || /schema cache/i.test(error?.message || '')
}
