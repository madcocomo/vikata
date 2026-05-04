<template>
  <view v-if="enabled" class="debug-panel">
    <text>Debug: {{ message || 'draft/grid candidates enabled' }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{ enabled?: boolean; message?: string }>()
</script>

<style scoped lang="scss">
.debug-panel {
  margin-top: 16rpx;
  padding: 16rpx;
  border: 2rpx dashed #b9533f;
  border-radius: 16rpx;
  color: #b9533f;
  font-size: 24rpx;
}
</style>
