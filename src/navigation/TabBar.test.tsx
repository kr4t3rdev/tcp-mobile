import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react-native';
import type { JSX } from 'react';
import { setReduceMotion } from '../../test/helpers/accessibility';
import { renderWithAppearance } from '../../test/helpers/render';
import { BUSINESS_TABS } from './definitions';
import { TabBar } from './TabBar';
import type { BusinessTab } from './types';

function Probe({ active, onSelect }: { active: BusinessTab; onSelect?: (tab: BusinessTab) => void }): JSX.Element {
  return <TabBar tabs={BUSINESS_TABS} activeTab={active} onSelect={onSelect ?? vi.fn()} />;
}

function renderTabBar(ui: JSX.Element) {
  return renderWithAppearance(ui);
}

describe('TabBar', () => {
  it('renders every business tab with its label', () => {
    const { getByText } = renderTabBar(<Probe active="dashboard" />);

    for (const tab of BUSINESS_TABS) {
      expect(getByText(tab.label)).toBeOnTheScreen();
    }
  });

  it('marks the active tab as selected for accessibility', () => {
    const { getByRole } = renderTabBar(<Probe active="gestion" />);

    const selected = getByRole('tab', { selected: true });
    expect(selected).toBeOnTheScreen();
    expect(selected.props.accessibilityState.selected).toBe(true);
  });

  it('invokes onSelect with the tab identifier when a tab is pressed', () => {
    const onSelect = vi.fn();
    const { getByText } = renderTabBar(<Probe active="dashboard" onSelect={onSelect} />);

    fireEvent.press(getByText('Acciones'));

    expect(onSelect).toHaveBeenCalledWith('acciones');
  });

  it('renders a stable layout with and without Reduce Motion', () => {
    setReduceMotion(true);
    const reduced = renderTabBar(<Probe active="dashboard" />);
    expect(reduced.getByText('Dashboard')).toBeOnTheScreen();

    setReduceMotion(false);
    const motion = renderTabBar(<Probe active="dashboard" />);
    expect(motion.getByText('Dashboard')).toBeOnTheScreen();
  });

  it('renders five accessible tab targets with touch affordance', () => {
    const { getAllByRole } = renderTabBar(<Probe active="dashboard" />);

    const tabs = getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    for (const tab of tabs) {
      expect(tab.props.hitSlop).toBeDefined();
    }
  });
});
