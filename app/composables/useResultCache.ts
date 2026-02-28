import type { DBRunEntry } from '~/types/db'
import { getAllRuns, saveRun as dbSaveRun, clearResults as dbClearResults } from '~/utils/db'

export function useResultCache() {
  const runs = ref<DBRunEntry[]>([])
  const isLoading = ref(true)

  onMounted(async () => {
    try {
      runs.value = await getAllRuns()
    } catch (err) {
      console.error('Failed to load runs:', err)
    } finally {
      isLoading.value = false
    }
  })

  async function saveRun(entry: DBRunEntry) {
    await dbSaveRun(entry)
    runs.value = await getAllRuns()
  }

  async function clearResults() {
    await dbClearResults()
    runs.value = []
  }

  return { runs, isLoading, saveRun, clearResults }
}
