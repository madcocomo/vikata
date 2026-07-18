<template>
  <view class="badge" :class="{ active }">
    <view class="stone" :style="{ background: stoneColor }" />
    <view class="texts">
      <text class="name">{{ name || sideName }}</text>
      <text class="meta">{{ sideName }}{{ active ? ' · 当前回合' : '' }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { EDGE_COLOR, SIDE_NAME } from '@/rendering/constants'
import type { PlayerSide } from '@/rules'

const props = defineProps<{ side: PlayerSide; name?: string; active?: boolean }>()
const sideName = computed(() => SIDE_NAME[props.side])
const stoneColor = computed(() => EDGE_COLOR[props.side])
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
