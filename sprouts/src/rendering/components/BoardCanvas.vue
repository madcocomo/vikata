<template>
  <view class="board-wrap paper-panel">
    <view class="canvas-container">
      <canvas
        canvas-id="sprouts-board"
        id="sprouts-board"
        class="board-canvas"
        :style="canvasCSSStyle"
        :width="canvasCSSWidth"
        :height="canvasCSSHeight"
        @touchstart="handlePointerDown"
        @touchmove="handlePointerMove"
        @touchend="handlePointerUp"
        @touchcancel="clearDraft"
      />
    </view>
    <view class="board-toolbar">
      <text class="hint">空闲时拖动/缩放视口；从芽点拖线完成走法。</text>
      <button class="ink-button compact" @click="fitToContent">适应全部</button>
      <button class="ink-button compact" @click="clearDraft">重画</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { recordSproutsDebug } from '@/debug/sproutsDebug'
import { pointsEqual, type MoveDraft, type Point } from '@/rules'
import { contentFitPadding, fitCamera, panCamera, screenToWorld, worldToScreen, zoomCameraAtAnchor } from '../camera/camera'
import type { CameraState, Viewport } from '../camera/types'
import { SCREEN_FIT_PADDING, SCREEN_HIT_RADIUS, SCREEN_LINE_WIDTH, SCREEN_NODE_RADIUS, SCREEN_REPULSION_RADIUS } from '../constants'
import { createFrameScheduler } from '../drawScheduler'
import { mapClientPointToWorld, mapElementPointToWorld, computeCanvasBox } from '../input/boardMapping'
import { appendDraftPoint, createDraftForNodes, pickDraftNode } from '../input/draftController'
import { beginDrawingGesture, createGestureState, endDrawingGesture, updateGestureCamera } from '../input/gestureController'
import { applyBrushAvoidance } from '../input/brushAvoidance'
import { isSafeDraftExtension } from '../input/safeExtension'
import type { BoardScene, BoardSceneNode } from '../scene/types'

const props = defineProps<{ scene: BoardScene; disabled?: boolean }>()
const emit = defineEmits<{ submit: [draft: MoveDraft]; error: [message: string]; 'draft-change': [draft: MoveDraft | null] }>()

const sampled = ref<Point[]>([])
const startNode = ref<BoardSceneNode | null>(null)
const targetNode = ref<BoardSceneNode | null>(null)
const drawing = ref(false)
const canvasCSSWidth = ref(340)
const canvasCSSHeight = ref(510)
const camera = ref<CameraState>({ center: { x: 0, y: 0 }, zoom: 1 })
const gestureState = ref(createGestureState(camera.value))
const isH5 = typeof document !== 'undefined'
const componentInstance = getCurrentInstance()
const viewport = computed<Viewport>(() => ({ width: canvasCSSWidth.value, height: canvasCSSHeight.value }))
const canvasCSSStyle = computed(() => `width:${canvasCSSWidth.value}px;height:${canvasCSSHeight.value}px;`)

let resizeTimer: ReturnType<typeof setTimeout> | undefined
let detachMouseListeners: (() => void) | null = null
let panStart: Point | null = null
const scheduleRender = createFrameScheduler(
  (callback) => isH5 ? window.requestAnimationFrame(callback) : setTimeout(callback, 0),
  renderBoard
)

watch(() => props.scene, drawBoard)
watch(() => props.scene.moveNo, (moveNo, previous) => {
  if (moveNo !== previous) clearDraft()
})

onMounted(setupCanvas)
onUnmounted(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  if (isH5) window.removeEventListener('resize', scheduleResize)
  detachMouseListeners?.()
})

defineExpose({ fitToContent })

function setupCanvas() {
  if (!isH5) {
    const sys = uni.getSystemInfoSync()
    canvasCSSWidth.value = Math.max(1, sys.windowWidth - 16)
    canvasCSSHeight.value = Math.floor(canvasCSSWidth.value * 1.25)
    fitToContent()
    return
  }
  nextTick(() => {
    applyCanvasSize()
    bindH5MouseEvents()
    nextTick(() => requestLayoutFrame(fitToContent))
  })
  window.addEventListener('resize', scheduleResize)
}

function bindH5MouseEvents() {
  detachMouseListeners?.()
  const element = document.getElementById('sprouts-board') as HTMLElement | null
  if (!element) return
  const onMouseDown = (event: MouseEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    const world = toWorldPointFromClient(event)
    if (!props.disabled && pickDraftNode(props.scene.nodes, world, SCREEN_HIT_RADIUS / camera.value.zoom)) beginDraftAt(world)
    else panStart = { x: event.clientX, y: event.clientY }
  }
  const onMouseMove = (event: MouseEvent) => {
    if (drawing.value) extendDraftTo(toWorldPointFromClient(event))
    else if (panStart) {
      const next = { x: event.clientX, y: event.clientY }
      updateCamera(panCamera(camera.value, { x: next.x - panStart.x, y: next.y - panStart.y }))
      panStart = next
      drawBoard()
    }
  }
  const onMouseUp = (event: MouseEvent) => {
    if (drawing.value) finishDraftAt(toWorldPointFromClient(event))
    panStart = null
  }
  const onWheel = (event: WheelEvent) => {
    if (drawing.value) return
    event.preventDefault()
    const rect = element.getBoundingClientRect()
    updateCamera(zoomCameraAtAnchor(camera.value, Math.exp(-event.deltaY * 0.001), { x: event.clientX - rect.left, y: event.clientY - rect.top }, viewport.value))
    drawBoard()
  }
  element.addEventListener('mousedown', onMouseDown)
  element.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
  detachMouseListeners = () => {
    element.removeEventListener('mousedown', onMouseDown)
    element.removeEventListener('wheel', onWheel)
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
  }
}

function scheduleResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    applyCanvasSize()
    bindH5MouseEvents()
    nextTick(() => requestLayoutFrame(drawBoard))
  }, 60)
}

function requestLayoutFrame(callback: () => void) {
  if (isH5) window.requestAnimationFrame(callback)
  else setTimeout(callback, 0)
}

function applyCanvasSize() {
  if (!isH5) return
  const container = document.querySelector('.canvas-container') as HTMLElement | null
  if (!container) return
  const box = computeCanvasBox({ containerWidth: container.clientWidth })
  canvasCSSWidth.value = box.width
  canvasCSSHeight.value = box.height
}

function fitToContent() {
  const points = [
    ...props.scene.nodes.map((node) => node.position),
    ...props.scene.edges.flatMap((edge) => edge.polyline)
  ]
  updateCamera(fitCamera(points, viewport.value, contentFitPadding(viewport.value, props.scene.edges.length > 0)))
  drawBoard()
}

function beginDraftAt(point: Point) {
  if (props.disabled || drawing.value) return
  const node = pickDraftNode(props.scene.nodes, point, SCREEN_HIT_RADIUS / camera.value.zoom)
  if (!node) {
    emit('error', '请选择可用芽点')
    return
  }
  startNode.value = node
  targetNode.value = null
  sampled.value = [{ ...node.position }]
  gestureState.value = beginDrawingGesture(gestureState.value)
  camera.value = gestureState.value.camera
  drawing.value = true
  drawBoard()
}

function extendDraftTo(point: Point) {
  if (!drawing.value || !startNode.value) return
  const target = chooseTargetNode(point)
  targetNode.value = target
  // 精确吸附到目标节点，使终段按合法的端点接触处理。
  const targetPoint = target?.position ?? point
  const checkToId = target?.id
  // 吸附到达目标后，后续同名零长度扩展直接静默忽略（避免误报相交提示）
  if (pointsEqual(sampled.value[sampled.value.length - 1], targetPoint)) return
  if (!isSafeDraftExtension(props.scene, startNode.value.id, sampled.value, targetPoint, checkToId)) {
    recordSproutsDebug('draft-extension-rejected', {
      reason: 'unsafe-extension',
      scene: props.scene,
      fromNodeId: startNode.value.id,
      targetNodeId: checkToId ?? null,
      sampled: sampled.value,
      pointer: point,
      checkedPoint: targetPoint,
      camera: camera.value
    })
    emit('error', '当前位置会与已有几何相交')
    return
  }
  sampled.value = appendDraftPoint(sampled.value, targetPoint, 4 / camera.value.zoom)
  drawBoard()
}

function chooseTargetNode(point: Point): BoardSceneNode | null {
  const hitRadius = SCREEN_HIT_RADIUS / camera.value.zoom
  const candidates = props.scene.nodes.filter(
    (node) => node.remainingDegree > 0 && node.id !== startNode.value?.id
  )
  let best: BoardSceneNode | null = null
  let bestDist = hitRadius
  for (const node of candidates) {
    const d = Math.hypot(node.position.x - point.x, node.position.y - point.y)
    if (d < bestDist) {
      best = node
      bestDist = d
    }
  }
  return best
}

function finishDraftAt(point: Point) {
  if (!drawing.value) return
  drawing.value = false
  gestureState.value = endDrawingGesture(gestureState.value)
  camera.value = gestureState.value.camera
  const fromNode = startNode.value
  startNode.value = null
  const endNode = targetNode.value ?? pickDraftNode(props.scene.nodes, point, SCREEN_HIT_RADIUS / camera.value.zoom)
  targetNode.value = null
  if (!fromNode || !endNode) {
    sampled.value = []
    emit('draft-change', null)
    drawBoard()
    emit('error', '终点需要落在可用芽点上')
    return
  }
  const rawDraft = createDraftForNodes(fromNode, endNode, sampled.value)
  // Preserve the user's drawn path: only apply cosmetic brush-avoidance points.
  const adjustedPolyline = applyBrushAvoidance(
    rawDraft.polyline, props.scene, fromNode.id, endNode.id,
    camera.value, viewport.value, SCREEN_REPULSION_RADIUS
  )
  const adjustedDraft = createDraftForNodes(fromNode, endNode, adjustedPolyline)
  const submittedDraft = adjustedDraft
  recordSproutsDebug('draft-prepared', {
    scene: props.scene,
    camera: camera.value,
    viewport: viewport.value,
    rawDraft,
    adjustedDraft,
    submittedDraft
  })
  sampled.value = []
  emit('draft-change', submittedDraft)
  emit('submit', submittedDraft)
  drawBoard()
}

function handlePointerDown(event: any) {
  event.preventDefault?.()
  beginDraftAt(toWorldPointFromTouch(event))
}

function handlePointerMove(event: any) {
  extendDraftTo(toWorldPointFromTouch(event))
}

function handlePointerUp(event: any) {
  event.preventDefault?.()
  finishDraftAt(toWorldPointFromTouch(event))
}

function clearDraft() {
  sampled.value = []
  startNode.value = null
  targetNode.value = null
  drawing.value = false
  gestureState.value = endDrawingGesture(gestureState.value)
  camera.value = gestureState.value.camera
  emit('draft-change', null)
  drawBoard()
}

function updateCamera(next: CameraState) {
  gestureState.value = updateGestureCamera(gestureState.value, next)
  camera.value = gestureState.value.camera
}

function toWorldPointFromTouch(event: any): Point {
  const touch = event.changedTouches?.[0] ?? event.touches?.[0]
  if (!touch || (!Number.isFinite(touch.x) && !Number.isFinite(touch.clientX))) return { x: 0, y: 0 }
  return mapElementPointToWorld({ x: touch.x ?? touch.clientX, y: touch.y ?? touch.clientY }, viewport.value, camera.value)
}

function toWorldPointFromClient(event: MouseEvent): Point {
  const rect = document.getElementById('sprouts-board')?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return mapClientPointToWorld({ x: event.clientX, y: event.clientY }, { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, camera.value)
}

function drawBoard() {
  if (!isH5 && componentInstance?.proxy) {
    componentInstance?.proxy?.$nextTick(renderBoard)
    return
  }
  scheduleRender()
}

function renderBoard() {
  const ctx = uni.createCanvasContext('sprouts-board', componentInstance)
  drawPaper(ctx)
  props.scene.edges.forEach((edge) => drawPolyline(ctx, edge.polyline, edge.color, SCREEN_LINE_WIDTH))
  drawAnimation(ctx)
  if (sampled.value.length > 1) drawPolyline(ctx, sampled.value, '#b9533f', SCREEN_LINE_WIDTH)
  if (targetNode.value) drawSnapRing(ctx, targetNode.value.position)
  props.scene.nodes.forEach((node) => drawNode(ctx, node))
  ctx.draw()
}

function drawAnimation(ctx: UniCanvasContext) {
  const animation = props.scene.aiAnimation
  if (!animation?.active || animation.polyline.length < 2) return
  const endIndex = Math.max(1, Math.floor((animation.polyline.length - 1) * animation.progress))
  drawPolyline(ctx, animation.polyline.slice(0, endIndex + 1), '#e8923f', SCREEN_LINE_WIDTH)
  if (animation.progress >= 0.98 && animation.sproutPoint) drawNodeCircle(ctx, animation.sproutPoint, '#f97316', '1')
}

function drawPaper(ctx: UniCanvasContext) {
  ctx.setFillStyle('#fbf3df')
  ctx.fillRect(0, 0, viewport.value.width, viewport.value.height)
}

function drawPolyline(ctx: UniCanvasContext, line: Point[], color: string, width: number) {
  if (line.length < 2) return
  ctx.setStrokeStyle(color)
  ctx.setLineWidth(width)
  ctx.setLineCap?.('round')
  ctx.setLineJoin?.('round')
  const first = worldToScreen(line[0], camera.value, viewport.value)
  ctx.beginPath()
  ctx.moveTo(first.x, first.y)
  line.slice(1).forEach((point) => {
    const next = worldToScreen(point, camera.value, viewport.value)
    ctx.lineTo(next.x, next.y)
  })
  ctx.stroke()
}

function drawSnapRing(ctx: UniCanvasContext, world: Point) {
  const point = worldToScreen(world, camera.value, viewport.value)
  ctx.setStrokeStyle('#e8923f')
  ctx.setLineWidth(3)
  ctx.beginPath()
  ctx.arc(point.x, point.y, SCREEN_NODE_RADIUS + 6, 0, Math.PI * 2)
  ctx.stroke()
}

function drawNode(ctx: UniCanvasContext, node: BoardSceneNode) {
  drawNodeCircle(ctx, node.position, node.remainingDegree > 0 ? '#fffaf0' : '#dfcfad', String(node.remainingDegree))
}

function drawNodeCircle(ctx: UniCanvasContext, world: Point, fill: string, label: string) {
  const point = worldToScreen(world, camera.value, viewport.value)
  ctx.setFillStyle(fill)
  ctx.setStrokeStyle('#1f2933')
  ctx.setLineWidth(3)
  ctx.beginPath()
  ctx.arc(point.x, point.y, SCREEN_NODE_RADIUS, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.setFillStyle('#1f2933')
  ctx.setFontSize(14)
  ctx.fillText(label, point.x - 4, point.y + 5)
}
</script>

<style scoped lang="scss">
.board-wrap { overflow-y: auto; padding: 16rpx; }
.canvas-container { width: 100%; display: flex; justify-content: center; }
.board-canvas { display: block; border-radius: 20rpx; flex-shrink: 0; touch-action: none; }
.board-toolbar { display: flex; gap: 12rpx; align-items: center; padding: 18rpx 8rpx 4rpx; }
.hint { flex: 1; color: #65727f; font-size: 24rpx; }
.compact { min-width: 120rpx; font-size: 22rpx; }
</style>
