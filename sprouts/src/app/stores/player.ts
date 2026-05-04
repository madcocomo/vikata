import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { PlayerProfile } from '@/interaction'

type LocalPlayerProfile = Omit<PlayerProfile, 'openid' | 'side'>

export const usePlayerStore = defineStore('app-player', () => {
  const profile = ref<LocalPlayerProfile | null>(null)

  function setProfile(next: LocalPlayerProfile) {
    profile.value = next
  }

  function clearProfile() {
    profile.value = null
  }

  return { profile, setProfile, clearProfile }
})
