import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabaseClient'

type SharingStatus = {
  status?: string
  enrollmentKind?: string
  reason?: string
  lastSyncAt?: string | null
  lastError?: string | null
}

const PAIRING_CODE = /^AHNR-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/

/**
 * Production Athlete Houze sharing. Hidden until the server reports that
 * enrolled sharing is configured, so the card never shows a dead form.
 * Linking lets NIL Roster send opportunity activity for this athlete. It does
 * not grant premium access or a trial.
 */
export default function AthleteHouzeSharingCard() {
  const [status, setStatus] = useState<SharingStatus | null>(null)
  const [code, setCode] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function accessToken(): Promise<string | null> {
    if (!supabase) return null
    const { data, error } = await supabase.auth.getSession()
    if (error) return null
    return data.session?.access_token ?? null
  }

  async function refresh() {
    const token = await accessToken()
    if (!token) return setStatus(null)
    try {
      const response = await fetch('/api/integrations/athlete-houze/status', {
        headers: { authorization: 'Bearer ' + token },
      })
      setStatus(response.ok ? ((await response.json()) as SharingStatus) : null)
    } catch {
      setStatus(null)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  if (!supabase || !status || status.status === 'disabled' || status.enrollmentKind === 'canary') {
    return null
  }

  const linked = status.enrollmentKind === 'production'

  async function onConnect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const connectCode = code.trim().toUpperCase()
    if (busy || !consent || !PAIRING_CODE.test(connectCode)) {
      setMessage('Enter the AHNR code from Athlete Houze and confirm consent.')
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const token = await accessToken()
      if (!token) {
        setMessage('Sign in again before connecting.')
        return
      }
      const response = await fetch('/api/integrations/athlete-houze/connect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({ connectCode, athleteConsent: true }),
        redirect: 'error',
      })
      if (!response.ok) {
        setMessage(
          response.status === 503
            ? 'Athlete Houze sharing is not available right now. Try again later.'
            : 'The code could not be confirmed. Codes last 15 minutes, so request a new one in Athlete Houze if needed.',
        )
        return
      }
      setCode('')
      setConsent(false)
      setMessage('Linked. Your next opportunity update will be shared with Athlete Houze.')
      await refresh()
    } catch {
      setMessage('Sharing is temporarily unavailable. Nothing was linked.')
    } finally {
      setBusy(false)
    }
  }

  async function onDisconnect() {
    setBusy(true)
    setMessage(null)
    try {
      const token = await accessToken()
      if (!token) return
      const response = await fetch('/api/integrations/athlete-houze/disconnect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({}),
      })
      setMessage(response.ok ? 'Sharing stopped.' : 'Could not stop sharing. Try again.')
      await refresh()
    } catch {
      setMessage('Could not stop sharing. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className="space-y-3 rounded-lg border border-border bg-mid/30 p-4"
      data-testid="athlete-houze-sharing"
    >
      <div>
        <h3 className="font-semibold text-white">Athlete Houze sharing</h3>
        <p className="mt-1 text-sm text-gray-300">
          {linked
            ? 'This account is linked to your Athlete Houze athlete. Opportunity activity is shared; private deal amounts, contracts and business contacts stay in NIL Roster.'
            : 'Link this account to your athlete in Athlete Houze. In Athlete Houze, request a NIL Roster pairing code (it lasts 15 minutes) and enter it here. A parent or guardian must authorize this for athletes under 18.'}
        </p>
        {status.lastSyncAt ? (
          <p className="mt-1 text-xs text-gray-400">
            Last shared {new Date(status.lastSyncAt).toLocaleString()}
          </p>
        ) : null}
      </div>
      {linked ? (
        <button
          type="button"
          onClick={() => void onDisconnect()}
          disabled={busy}
          className="rounded-md border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          {busy ? 'Working…' : 'Stop sharing'}
        </button>
      ) : (
        <form onSubmit={onConnect} className="space-y-3">
          <label className="block space-y-1 text-sm text-gray-200">
            Pairing code
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              autoComplete="off"
              maxLength={14}
              placeholder="AHNR-ABCD-2345"
              aria-label="Athlete Houze pairing code"
              className="block w-full rounded-md border border-border bg-background px-3 py-2 text-white"
            />
          </label>
          <label className="flex items-start gap-2 text-sm text-gray-200">
            <input
              type="checkbox"
              checked={consent}
              onChange={e => setConsent(e.target.checked)}
              className="mt-1"
            />
            I authorize NIL Roster to share this account's opportunity activity
            with the Athlete Houze athlete I selected. I can stop sharing at any time.
          </label>
          <button
            type="submit"
            disabled={busy || !consent || !code.trim()}
            className="rounded-md border border-white/20 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? 'Connecting…' : 'Connect'}
          </button>
        </form>
      )}
      {message && <p role="status" className="text-sm text-gray-300">{message}</p>}
    </section>
  )
}
