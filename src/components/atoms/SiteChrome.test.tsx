import { screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { renderWithProviders } from '@/test/render';
import { isStandaloneRoute, SiteChrome } from './SiteChrome';

const mockUsePathname = jest.mocked(usePathname);

describe('SiteChrome', () => {
  const setup = () =>
    renderWithProviders(
      <SiteChrome>
        <header>Site header</header>
      </SiteChrome>
    );

  it('should render the site shell on regular routes', () => {
    mockUsePathname.mockReturnValue('/plans');

    setup();

    expect(screen.getByText('Site header')).toBeInTheDocument();
  });

  it('should not render the site shell on the Christmas card', () => {
    mockUsePathname.mockReturnValue('/christmas/2026');

    setup();

    expect(screen.queryByText('Site header')).not.toBeInTheDocument();
  });

  describe('isStandaloneRoute', () => {
    it.each([
      ['/christmas', true],
      ['/christmas/2026', true],
      ['/christmastime', false],
      ['/', false],
      [null, false]
    ])('should treat %p as standalone: %p', (pathname, expected) => {
      expect(isStandaloneRoute(pathname)).toBe(expected);
    });
  });
});
