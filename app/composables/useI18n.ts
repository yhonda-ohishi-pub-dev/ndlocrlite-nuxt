import {
  type Language,
  type TranslationParams,
  createTranslator,
  getStoredLang,
  LANG_STORAGE_KEY,
} from '~/i18n'

export function useI18n() {
  const lang = ref<Language>('ja')

  onMounted(() => {
    lang.value = getStoredLang()
  })

  const translator = computed(() => createTranslator(lang.value))

  function t(key: string, params?: TranslationParams): string {
    return translator.value(key, params)
  }

  function toggleLanguage() {
    const next: Language = lang.value === 'ja' ? 'en' : 'ja'
    lang.value = next
    localStorage.setItem(LANG_STORAGE_KEY, next)
  }

  return { lang: readonly(lang), t, toggleLanguage }
}
