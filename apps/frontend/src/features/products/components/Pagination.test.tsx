import { fireEvent, render, screen } from '@testing-library/react';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('renders range summary, page buttons, and invokes callbacks on page/limit change', () => {
    const onPageChange = vi.fn();
    const onLimitChange = vi.fn();

    render(
      <Pagination
        meta={{ page: 2, limit: 8, total: 20, totalPages: 3 }}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />,
    );

    expect(screen.getByText('9–16')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Página 3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole('button', { name: /Anterior/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.change(screen.getByLabelText(/Por página/i), {
      target: { value: '12' },
    });
    expect(onLimitChange).toHaveBeenCalledWith(12);
  });

  it('disables Anterior on first page and Siguiente on last page even with 1 page total', () => {
    render(
      <Pagination
        meta={{ page: 1, limit: 8, total: 5, totalPages: 1 }}
        onPageChange={vi.fn()}
        onLimitChange={vi.fn()}
      />,
    );

    expect(screen.getByText('1–5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Siguiente/i })).toBeDisabled();
  });

  it('shows ellipsis when totalPages exceeds 7', () => {
    render(
      <Pagination
        meta={{ page: 5, limit: 8, total: 80, totalPages: 10 }}
        onPageChange={vi.fn()}
        onLimitChange={vi.fn()}
      />,
    );

    expect(screen.getAllByText('…')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Página 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página 5' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getByRole('button', { name: 'Página 10' }),
    ).toBeInTheDocument();
  });
});
