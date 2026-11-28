'use client'

import { getSupabaseClient, getActiveOrgId } from './supabase'

// Adds the signed-in user's access token and the active business to every
// same-origin `/api/*` request, so API routes run under the caller's
// row-level-security permissions. Installed once, on the client.
let installed = false

export function installApiAuth() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const nativeFetch = window.fetch.bind(window)

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url || ''
    const isApi = url.startsWith('/api/') || url.startsWith(`${window.location.origin}/api/`)
    if (!isApi) return nativeFetch(input, init)

    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined))
    try {
      const { data } = await getSupabaseClient().auth.getSession()
      const token = data?.session?.access_token
      if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)
    } catch (e) {
      // no session — the API will answer 401
    }
    const orgId = getActiveOrgId()
    if (orgId && !headers.has('x-org-id')) headers.set('x-org-id', orgId)
    return nativeFetch(input, { ...init, headers })
  }
}

installApiAuth()
