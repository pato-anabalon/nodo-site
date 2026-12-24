import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import ChristmasCardRoute, { generateMetadata } from './page';

jest.mock('@/components/organisms/ChristmasCard', () => ({
  ChristmasCard: ({ recipientLine }: { recipientLine: string }) => (
    <div data-testid="christmas-card">{recipientLine}</div>
  )
}));

const renderRoute = async (client?: string | string[]) => {
  renderWithProviders(await ChristmasCardRoute({ searchParams: Promise.resolve({ client }) }));
};

describe('Christmas card route', () => {
  it('should greet a registered client by name', async () => {
    await renderRoute('plasterpro-solution');

    expect(screen.getByTestId('christmas-card')).toHaveTextContent('To our friends at PlasterPro Solution');
    expect(screen.getByRole('heading', { level: 1, name: 'Merry Christmas & a Blessed 2027' })).toBeInTheDocument();
  });

  it('should fall back to the generic greeting without a client', async () => {
    await renderRoute();

    expect(screen.getByTestId('christmas-card')).toHaveTextContent('To all our friends');
  });

  it('should not render values that are not in the client list', async () => {
    await renderRoute('Evil Corp');

    expect(screen.queryByText(/Evil Corp/)).not.toBeInTheDocument();
    expect(screen.getByTestId('christmas-card')).toHaveTextContent('To all our friends');
  });

  it('should keep the full message available to assistive technology', async () => {
    await renderRoute('innertech');

    const transcript = screen.getByTestId('christmas-card-transcript');

    expect(transcript).toHaveTextContent('The greatest gift was never under a tree.');
    expect(transcript).toHaveTextContent('Thanks be to God for his indescribable gift!');
    expect(transcript).toHaveTextContent('To our friends at Innertech');
  });

  describe('generateMetadata', () => {
    it('should keep the card out of search results', async () => {
      const metadata = await generateMetadata({ searchParams: Promise.resolve({}) });

      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(metadata.alternates?.canonical).toBe('https://www.nodo.co.nz/christmas/2026');
    });

    it('should personalise the description for a registered client', async () => {
      const metadata = await generateMetadata({ searchParams: Promise.resolve({ client: 'life-painting' }) });

      expect(metadata.description).toBe('A Christmas card for Life Painting, with warmest wishes from the Nodo Team.');
    });
  });
});
