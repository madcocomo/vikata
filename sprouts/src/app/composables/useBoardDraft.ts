import { ref } from 'vue'
import type { MoveDraft } from '@/rules'

export function useBoardDraft() {
  const draft = ref<MoveDraft | null>(null)
  const error = ref('')

  function setDraft(next: MoveDraft | null) {
    draft.value = next
  }

  function showError(message: string) {
    error.value = message
  }

  function clearDraft() {
    draft.value = null
  }

  function clearError() {
    error.value = ''
  }

  function reset() {
    clearDraft()
    clearError()
  }

  return { draft, error, setDraft, showError, clearDraft, clearError, reset }
}
