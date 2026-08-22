import { describe, expect, it } from 'vitest';
import { renderWithAppearance } from '../../test/helpers/render';
import { MetricCard } from './MetricCard';

describe('MetricCard', () => {
  it('renders the value and the label', () => {
    const { getByText } = renderWithAppearance(<MetricCard label="Total" value={42} />);

    expect(getByText('42')).toBeOnTheScreen();
    expect(getByText('Total')).toBeOnTheScreen();
  });

  it('shows a placeholder when the value is missing', () => {
    const { getByText } = renderWithAppearance(<MetricCard label="Total" />);

    expect(getByText('—')).toBeOnTheScreen();
  });

  it('exposes the metric through an accessibility label', () => {
    const { getByLabelText } = renderWithAppearance(<MetricCard label="Pendiente" value={7} />);

    expect(getByLabelText('Pendiente: 7')).toBeOnTheScreen();
  });
});