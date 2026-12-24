import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import gsap from 'gsap';
import { renderWithProviders } from '@/test/render';
import { ChristmasCard } from './ChristmasCard';

type TimelineMock = Record<string, jest.Mock> & {
  vars: { onComplete?: () => void; onUpdate?: () => void };
};

const mockTimelines: TimelineMock[] = [];

jest.mock('gsap', () => {
  const createTimeline = (vars: TimelineMock['vars']) => {
    const timeline = { vars } as TimelineMock;

    ['fromTo', 'to', 'set', 'play', 'pause', 'restart', 'progress', 'kill'].forEach((method) => {
      timeline[method] = jest.fn(() => timeline);
    });
    timeline.time = jest.fn(() => 0);
    mockTimelines.push(timeline);

    return timeline;
  };

  // Like gsap.matchMedia: run the callback for the matching condition and call its cleanup on revert.
  const createMatchMedia = () => {
    const cleanups: (() => void)[] = [];

    return {
      add: jest.fn((_conditions, callback) => {
        const cleanup = callback({ conditions: { motion: true, reduceMotion: false } });

        if (typeof cleanup === 'function') {
          cleanups.push(cleanup);
        }
      }),
      revert: jest.fn(() => cleanups.splice(0).forEach((cleanup) => cleanup()))
    };
  };

  return {
    __esModule: true,
    default: {
      matchMedia: jest.fn(createMatchMedia),
      registerPlugin: jest.fn(),
      ticker: { add: jest.fn(), remove: jest.fn() },
      timeline: jest.fn(createTimeline)
    }
  };
});

// The shared mock re-runs useGSAP on every render; this card builds one timeline per mount, like the real hook.
jest.mock('@gsap/react', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');

  return {
    useGSAP: (callback: () => void | (() => void)) => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      useEffect(() => callback(), []);
    }
  };
});

describe('ChristmasCard', () => {
  beforeEach(() => {
    mockTimelines.length = 0;
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: Promise.resolve() }
    });
  });

  const setup = async () => {
    const user = userEvent.setup();
    renderWithProviders(<ChristmasCard recipientLine="To our friends at Old Brush" />);

    await act(async () => {
      await Promise.resolve();
    });

    return { user, timeline: mockTimelines[mockTimelines.length - 1] };
  };

  it('should autoplay once the fonts are ready', async () => {
    const { timeline } = await setup();

    expect(timeline.play).toHaveBeenCalled();
    expect(screen.getByTestId('christmas-card')).toHaveAttribute('data-card-status', 'playing');
    expect(screen.getByTestId('christmas-card')).toHaveAttribute('data-card-state', 'enhanced');
  });

  it('should render the personalised greeting in the final scene', async () => {
    await setup();

    expect(screen.getByTestId('christmas-card-recipient')).toHaveTextContent('To our friends at Old Brush');
  });

  it('should pause and resume the timeline', async () => {
    const { user, timeline } = await setup();

    await user.click(screen.getByRole('button', { name: 'Pause animation' }));

    expect(timeline.pause).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Play animation' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Play animation' }));

    expect(timeline.play).toHaveBeenCalledTimes(2);
  });

  it('should toggle playback with the space bar outside the controls', async () => {
    const { user, timeline } = await setup();

    await user.keyboard(' ');

    expect(timeline.pause).toHaveBeenCalled();
  });

  it('should skip to the greeting and allow replaying it', async () => {
    const { user, timeline } = await setup();

    await user.click(screen.getByRole('button', { name: 'Skip to greeting' }));

    expect(timeline.progress).toHaveBeenCalledWith(1);
    expect(screen.getByRole('button', { name: 'Play the card again' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Play the card again' }));

    expect(timeline.restart).toHaveBeenCalled();
  });

  it('should replay from the beginning', async () => {
    const { user, timeline } = await setup();

    await user.click(screen.getByRole('button', { name: 'Replay from the beginning' }));

    expect(timeline.restart).toHaveBeenCalled();
  });

  it('should mark the card as ended when the timeline completes', async () => {
    const { timeline } = await setup();

    act(() => timeline.vars.onComplete?.());

    expect(screen.getByTestId('christmas-card')).toHaveAttribute('data-card-status', 'ended');
    expect(screen.getByTestId('christmas-card')).toHaveAttribute('data-scene', 'celebration');
  });

  it('should drive the sky from the gsap ticker', async () => {
    await setup();

    expect(gsap.ticker.add).toHaveBeenCalledWith(expect.any(Function));
  });
});
