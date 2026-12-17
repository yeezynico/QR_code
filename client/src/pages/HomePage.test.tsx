import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import HomePage from './HomePage'

describe('HomePage', () => {
  it('met à jour le profil et transmet le rôle choisi à la connexion', () => {
    const onChooseRole = vi.fn()
    render(<HomePage onChooseRole={onChooseRole} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Intervenant' }))
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Illustration d’un intervenant')
    expect(screen.getByRole('heading', { name: 'Intervenant' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(onChooseRole).toHaveBeenCalledWith('teacher')
  })
})
