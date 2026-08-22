import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react-native';
import type { AuthenticatedUser } from '../sdks/mobile-v1/typescript/src/models';
import { renderWithAppearance } from '../test/helpers/render';
import { ProfileSurface } from './ProfileSurface';

const user: AuthenticatedUser = {
  userId: 'u-1',
  name: 'Ana Torres',
  email: 'ana@empresa.com',
  role: 'owner',
  tenantId: 't-1',
};

describe('ProfileSurface', () => {
  it('renders the title and the account information', () => {
    const { getByText } = renderWithAppearance(<ProfileSurface user={user} onLogout={vi.fn()} />);

    expect(getByText('Perfil')).toBeOnTheScreen();
    expect(getByText('Ana Torres')).toBeOnTheScreen();
    expect(getByText('ana@empresa.com')).toBeOnTheScreen();
  });

  it('shows the three appearance options', () => {
    const { getByText } = renderWithAppearance(<ProfileSurface user={user} onLogout={vi.fn()} />);

    expect(getByText('Claro')).toBeOnTheScreen();
    expect(getByText('Oscuro')).toBeOnTheScreen();
    expect(getByText('Sistema')).toBeOnTheScreen();
  });

  it('marks Sistema as selected by default', () => {
    const { getByRole } = renderWithAppearance(<ProfileSurface user={user} onLogout={vi.fn()} />);

    expect(getByRole('radio', { selected: true }).props.accessibilityLabel).toBe('Sistema');
  });

  it('switches the selected appearance to Oscuro', () => {
    const { getByRole } = renderWithAppearance(<ProfileSurface user={user} onLogout={vi.fn()} />);

    fireEvent.press(getByRole('radio', { name: 'Oscuro' }));

    expect(getByRole('radio', { selected: true }).props.accessibilityLabel).toBe('Oscuro');
  });

  it('invokes onLogout from the logout action', () => {
    const onLogout = vi.fn();
    const { getByRole } = renderWithAppearance(<ProfileSurface user={user} onLogout={onLogout} />);

    fireEvent.press(getByRole('button', { name: 'Cerrar sesión' }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});