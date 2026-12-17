import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '../services/api'

interface QrScannerProps {
  active: boolean
  onToken: (token: string) => Promise<void>
}

function QrScanner({ active, onToken }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [manualToken, setManualToken] = useState('')
  const [scanError, setScanError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submitToken = useCallback(async (token: string): Promise<boolean> => {
    setScanError('')
    setSubmitting(true)
    try {
      await onToken(token)
      setManualToken('')
      return true
    } catch (error) {
      setScanError(getErrorMessage(error))
      return false
    } finally {
      setSubmitting(false)
    }
  }, [onToken])

  useEffect(() => {
    if (!active || !videoRef.current) return

    let cancelled = false
    let processing = false
    let stopScanner: (() => void) | undefined

    void import('@zxing/browser')
      .then(async ({ BrowserMultiFormatReader }) => {
        if (cancelled || !videoRef.current) return
        const reader = new BrowserMultiFormatReader()
        const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
          if (!result || cancelled || processing) return
          const token = result.getText().trim()
          if (!token) return
          processing = true
          void submitToken(token).then((wasSigned) => {
            if (wasSigned) {
              cancelled = true
              stopScanner?.()
            } else {
              processing = false
            }
          })
        })
        if (cancelled) {
          controls.stop()
          return
        }
        stopScanner = () => controls.stop()
      })
      .catch((error: unknown) => {
        if (!cancelled) setScanError(getErrorMessage(error))
      })

    return () => {
      cancelled = true
      stopScanner?.()
    }
  }, [active, submitToken])

  function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = manualToken.trim()
    if (token) void submitToken(token)
  }

  return (
    <section className="panel scanner-panel" aria-labelledby="scanner-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Émargement</p>
          <h2 id="scanner-title">Scanner le QR code du cours</h2>
        </div>
        <span className="live-indicator"><span aria-hidden="true" /> Caméra</span>
      </div>
      <p className="muted-copy">
        Autorise l’accès à la caméra, puis place le QR code de l’intervenant dans le cadre.
      </p>
      <div className="scanner-frame">
        <video
          aria-label="Aperçu de la caméra pour scanner le QR code"
          className={active ? undefined : 'scanner-video--inactive'}
          ref={videoRef}
        />
        {!active && <p>Ouvre l’onglet Émargement pour activer le scanner.</p>}
      </div>
      {scanError && <p className="form-message form-message--error" role="alert">{scanError}</p>}
      <form className="token-form" onSubmit={handleManualSubmit}>
        <label htmlFor="qr-token">Ou saisis le code du QR</label>
        <div className="inline-form">
          <input
            autoComplete="off"
            id="qr-token"
            onChange={(event) => setManualToken(event.target.value)}
            placeholder="Code du QR"
            value={manualToken}
          />
          <button className="button button--primary" disabled={submitting || !manualToken.trim()} type="submit">
            {submitting ? 'Validation…' : 'Signer ma présence'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default QrScanner
