export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

function notificationApi(): typeof Notification | null {
  if (typeof window === 'undefined') return null
  if (typeof Notification === 'undefined') return null
  return Notification
}

export function notificationSupport(): NotificationPermissionState {
  const api = notificationApi()
  if (!api) return 'unsupported'
  const permission = api.permission
  return permission === 'granted' || permission === 'denied' ? permission : 'default'
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  const api = notificationApi()
  if (!api) return 'unsupported'
  if (api.permission === 'granted' || api.permission === 'denied') return api.permission
  try {
    const result = await api.requestPermission()
    return result === 'granted' || result === 'denied' ? result : 'default'
  } catch {
    return notificationSupport()
  }
}

export function showNotification(title: string, body: string): boolean {
  const api = notificationApi()
  if (!api) return false
  if (api.permission !== 'granted') return false
  try {
    const notification = new api(title, {
      body,
      tag: 'raha-focus-timer',
      icon: '/icon/128.png',
      silent: true,
    })
    notification.onclick = () => {
      try {
        window.focus()
      } catch {
        // Window focus is best-effort inside a browser tab.
      }
      notification.close()
    }
    return true
  } catch {
    return false
  }
}
