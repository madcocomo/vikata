<template>
  <view class="badge" :class="{ active }">
    <view class="stone" :class="side" />
    <view class="texts">
      <text class="name">{{ name || defaultName }}</text>
      <text class="meta">{{ side === 'black' ? '黑方' : '白方' }}{{ active ? ' · 当前回合' : '' }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PlayerSide } from '@/core/models'

const props = defineProps<{ side: PlayerSide; name?: string; active?: boolean }>()
const defaultName = computed(() => (props.side === 'black' ? '玩家 / 黑方' : 'AI / 白方'))
</script>

<style scoped lang="scss">
.badge {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 18rpx;
  border: 2rpx solid #dfcfad;
  border-radius: 20rpx;
  background: rgba(255, 250, 240, 0.78);
}

.active {
  border-color: #2f5d8c;
  box-shadow: 0 0 0 4rpx rgba(47, 93, 140, 0.12);
}

.stone {
  width: 34rpx;
  height: 34rpx;
  border: 3rpx solid #1f2933;
  border-radius: 999rpx;
}

.black {
  background: #1f2933;
}

.white {
  background: #fffaf0;
}

.texts {
  display: flex;
  flex-direction: column;
}

.name {
  font-weight: 700;
}

.meta {
  color: #65727f;
  font-size: 22rpx;
}
</style>
