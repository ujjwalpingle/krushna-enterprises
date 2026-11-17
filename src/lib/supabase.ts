import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True when the app is configured for the cloud database; otherwise it runs on browser storage. */
export const isCloud = Boolean(url && key)
export const supabase = isCloud ? createClient(url as string, key as string) : null
