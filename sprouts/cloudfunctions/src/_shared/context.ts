export interface CloudContext {
  db: any
  openid: string
}

export function getCloudContext(): CloudContext {
  const cloud = require('wx-server-sdk')
  cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
  const wxContext = cloud.getWXContext()
  return { db: cloud.database(), openid: wxContext.OPENID }
}
