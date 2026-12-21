export const KEY = 'heck-arena-key'
export const LAST = 'heck-arena-last'
export async function request<T>(
  action: string,
  data: object = {},
  key = localStorage.getItem(KEY),
): Promise<T> {
  const response = await fetch('/api/arena', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: JSON.stringify({ ...data, action }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('The live server is offline. Try again shortly.')
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Try again')
  return result
}

let creating: Promise<string> | undefined
export async function guest() {
  const existing = localStorage.getItem(KEY)
  if (existing) return existing
  creating ??= request<{ key: string }>('register', { name: 'Imp-' + crypto.randomUUID().slice(0, 6) })
    .then(({ key }) => {
      localStorage.setItem(KEY, key)
      return key
    })
    .finally(() => {
      creating = undefined
    })
  return creating
}
