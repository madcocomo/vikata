export const CLOUDBASE_ENV_ID = ''

let initialized = false

export function initCloudBase(envId = CLOUDBASE_ENV_ID): boolean {
  if (initialized) return true
  if (!wx.cloud) return false
  wx.cloud.init(envId ? { env: envId, traceUser: true } : { traceUser: true })
  initialized = true
  return true
}
