import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import QrScanner from './QrScanner'

describe('QrScanner', () => {
  it('nettoie le code manuel et l’efface après une signature réussie', async () => {
    const onToken = vi.fn().mockResolvedValue(undefined)
    render(<QrScanner active={false} onToken={onToken} />)

    const input = screen.getByLabelText('Ou saisis le code du QR')
    fireEvent.change(input, { target: { value: '  fake-qr-token  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Signer ma présence' }))

    expect(onToken).toHaveBeenCalledWith('fake-qr-token')
    await waitFor(() => expect(input).toHaveValue(''))
  })

  it('affiche une erreur et conserve le code afin de permettre une nouvelle tentative', async () => {
    const onToken = vi.fn().mockRejectedValue(new Error('Code QR expiré.'))
    render(<QrScanner active={false} onToken={onToken} />)

    const input = screen.getByLabelText('Ou saisis le code du QR')
    fireEvent.change(input, { target: { value: 'expired-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Signer ma présence' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Code QR expiré.')
    expect(input).toHaveValue('expired-token')
  })
})
