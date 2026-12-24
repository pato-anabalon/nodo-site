import { screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { renderWithProviders } from '@/test/render';
import RootLayout, { metadata } from './layout';

describe('RootLayout', () => {
  afterEach(() => {
    jest.mocked(usePathname).mockReturnValue('/');
  });

  it('should render the app shell', () => {
    renderWithProviders(
      <RootLayout>
        <main>Page content</main>
      </RootLayout>
    );

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('site-footer')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'en-NZ');
  });

  it('should render standalone routes without the site shell', () => {
    jest.mocked(usePathname).mockReturnValue('/christmas/2026');

    renderWithProviders(
      <RootLayout>
        <main>Christmas card</main>
      </RootLayout>
    );

    expect(screen.getByText('Christmas card')).toBeInTheDocument();
    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument();
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument();
  });

  it('should expose global metadata', () => {
    expect(metadata.metadataBase?.toString()).toBe('https://www.nodo.co.nz/');
    expect(metadata.title).toEqual(expect.objectContaining({ template: '%s | Nodo' }));
  });
});
