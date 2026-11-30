export type ColorSchemePreference = 'system' | 'light' | 'dark'
export type ResolvedColorScheme = 'light' | 'dark'

const STORAGE_KEY = 'devajala-color-scheme'

function readStoredPreference(): ColorSchemePreference {
  if (!import.meta.client) return 'system'
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function useColorScheme() {
  const preference = ref<ColorSchemePreference>(readStoredPreference())
  const systemScheme = ref<ResolvedColorScheme>(
    import.meta.client && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )
  let mql: MediaQueryList | null = null

  const resolved = computed<ResolvedColorScheme>(() =>
    preference.value === 'system' ? systemScheme.value : preference.value
  )

  const metaContent = computed(() => (preference.value === 'system' ? 'light dark' : preference.value))

  useHead({
    meta: [
      { name: 'color-scheme', content: metaContent }
    ]
  })

  function setPreference(next: ColorSchemePreference) {
    preference.value = next
    try {
      if (next === 'system') localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage blocked; head meta still updates for this session.
    }
  }

  function toggle() {
    const target: ResolvedColorScheme = resolved.value === 'dark' ? 'light' : 'dark'
    setPreference(target === systemScheme.value ? 'system' : target)
  }

  const onMediaChange = (e: MediaQueryListEvent) => {
    systemScheme.value = e.matches ? 'dark' : 'light'
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    preference.value = readStoredPreference()
  }

  onMounted(() => {
    mql = window.matchMedia('(prefers-color-scheme: dark)')
    systemScheme.value = mql.matches ? 'dark' : 'light'
    preference.value = readStoredPreference()
    mql.addEventListener('change', onMediaChange)
    window.addEventListener('storage', onStorage)
  })

  onBeforeUnmount(() => {
    mql?.removeEventListener('change', onMediaChange)
    window.removeEventListener('storage', onStorage)
  })

  return {
    preference: readonly(preference),
    resolved,
    setPreference,
    toggle
  }
}
