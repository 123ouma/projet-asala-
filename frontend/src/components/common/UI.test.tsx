import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button, Confirm, Pagination } from './UI';
describe('Interactions partagées', () => {
  it('empêche une seconde soumission pendant l’enregistrement', () => {
    const onClick = vi.fn();
    render(
      <Button busy disabled={false} onClick={onClick}>
        Enregistrer
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Enregistrer' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
  it('désactive les changements de page hors limites', () => {
    const change = vi.fn();
    render(
      <Pagination
        data={{ content: [], page: 0, size: 10, totalElements: 15, totalPages: 2 }}
        onChange={change}
      />,
    );
    expect(screen.getByRole('button', { name: 'Page précédente' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Page suivante' }));
    expect(change).toHaveBeenCalledWith(1);
  });
  it('demande une confirmation avant une action destructive', () => {
    const confirm = vi.fn();
    render(
      <Confirm
        title="Supprimer ?"
        description="Action définitive"
        action="Supprimer"
        busy={false}
        onClose={vi.fn()}
        onConfirm={confirm}
      />,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(confirm).toHaveBeenCalledOnce();
  });
});
