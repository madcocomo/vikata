import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { PlayerProfile } from '@/core/models'

export const usePlayerStore = defineStore('player', () => {
  const profile = ref<PlayerProfile | null>(null)

  function setProfile(next: PlayerProfile) {
    profile.value = next
  }

  function clearProfile() {
    profile.value = null
  }

  return { profile, setProfile, clearProfile }
})
