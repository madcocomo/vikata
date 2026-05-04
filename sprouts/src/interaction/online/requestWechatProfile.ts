import type { PlayerProfile } from '../contracts/online'
import { initCloudBase } from './cloudInit'

export async function requestWechatProfile(): Promise<Omit<PlayerProfile, 'openid' | 'side'>> {
  if (!uni.getUserProfile) return { nickName: '玩家', avatarUrl: '' }
  return new Promise((resolve, reject) => {
    uni.getUserProfile?.({
      desc: '用于在好友房间中显示昵称和头像',
      success: (res) => resolve({ nickName: res.userInfo.nickName, avatarUrl: res.userInfo.avatarUrl }),
      fail: reject
    })
  })
}

export async function fetchOpenId(): Promise<string> {
  initCloudBase()
  const result = await callFunction<{ openid?: string }>('getOpenId', {})
  return result.openid ?? ''
}

function callFunction<T>(name: string, data: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!wx.cloud) return reject(new Error('CloudBase 未初始化'))
    wx.cloud.callFunction<T>({ name, data, success: (res) => resolve(res.result), fail: reject })
  })
}
