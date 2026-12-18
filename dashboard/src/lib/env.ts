function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Set ${name} in .env. See .env.example`)
  return value.replace(/\/+$/, '')
}

export const env = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
  supabaseUrl: required('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY', import.meta.env.VITE_SUPABASE_ANON_KEY),
}
