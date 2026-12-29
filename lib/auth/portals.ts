export const portalPaths = {
  PROVIDER: '/provider/dashboard',
  NGO: '/ngo/dashboard',
  ADMIN: '/admin/dashboard',
  CSR: '/csr/dashboard',
} as const

export function getPortalPath(role: string) {
  return portalPaths[role as keyof typeof portalPaths] ?? '/login'
}

export function getAppUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }
  return 'http://localhost:3000'
}
