export interface Sprint3RuntimeConfig {
  webBaseUrl: string;
  labBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  managerEmail: string;
  managerPassword: string;
  nutriEmail: string;
  nutriPassword: string;
  stockEmail: string;
  stockPassword: string;
  chefPin: string;
  attendantPin: string;
  managerPin: string;
}

export function getSprint3Config(): Sprint3RuntimeConfig {
  const defaultLabUrl = 'https://lab.gastrocore.cesic.com.br';
  const webBaseUrl =
    process.env.BASE_URL ||
    process.env.PLAYWRIGHT_BASE_URL ||
    process.env.LAB_BASE_URL ||
    defaultLabUrl;
  const labBaseUrl =
    process.env.BASE_URL ||
    process.env.LAB_BASE_URL ||
    defaultLabUrl;

  const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseUrl = rawSupabaseUrl.endsWith('/rest/v1')
    ? rawSupabaseUrl.slice(0, -'/rest/v1'.length)
    : rawSupabaseUrl;

  return {
    webBaseUrl,
    labBaseUrl,
    supabaseUrl,
    supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
    managerEmail: (process.env.QA_MANAGER_EMAIL || '').trim(),
    managerPassword: (process.env.QA_MANAGER_PASSWORD || '').trim(),
    nutriEmail: (process.env.QA_NUTRI_EMAIL || '').trim(),
    nutriPassword: (process.env.QA_NUTRI_PASSWORD || '').trim(),
    stockEmail: (process.env.QA_STOCK_EMAIL || '').trim(),
    stockPassword: (process.env.QA_STOCK_PASSWORD || '').trim(),
    chefPin: (process.env.QA_PIN_CHEF || process.env.QA_CHEF_PIN || '').trim(),
    attendantPin: (process.env.QA_PIN_ATTENDANT || '').trim(),
    managerPin: (process.env.QA_PIN_MANAGER || process.env.QA_CHEF_PIN || '').trim(),
  };
}

export function buildPostgRestHeaders(
  anonKey: string,
  prefer?: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    apikey: anonKey,
  };

  if (anonKey.split('.').length === 3) {
    headers.Authorization = `Bearer ${anonKey}`;
  }

  if (prefer) {
    headers.Prefer = prefer;
  }

  return headers;
}
