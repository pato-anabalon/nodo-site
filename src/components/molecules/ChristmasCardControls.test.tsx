import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { ChristmasCardControls } from './ChristmasCardControls';

describe('ChristmasCardControls', () => {
  const defaultProps = {
    status: 'playing' as const,
    sceneId: 'hope' as const,
    onTogglePlay: jest.fn(),
    onReplay: jest.fn(),
    onSkip: jest.fn()
  };

  const setup = (props = {}) => renderWithProviders(<ChristmasCardControls {...defaultProps} {...props} />);

  it('should label the play toggle as pause while playing', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Pause animation' })).toBeInTheDocument();
  });

  it.each([
    ['paused', 'Play animation'],
    ['loading', 'Play animation'],
    ['ended', 'Play the card again']
  ] as const)('should label the play toggle when %s', (status, label) => {
    setup({ status });

    expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
  });

  it('should announce the current scene in the progress bar', () => {
    setup();

    expect(screen.getByRole('progressbar', { name: 'Card progress' })).toHaveAttribute(
      'aria-valuetext',
      'Scene 2 of 5: Hope'
    );
  });

  it('should call each control handler', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    await user.click(screen.getByRole('button', { name: 'Replay from the beginning' }));
    await user.click(screen.getByRole('button', { name: 'Skip to greeting' }));

    expect(defaultProps.onTogglePlay).toHaveBeenCalledTimes(1);
    expect(defaultProps.onReplay).toHaveBeenCalledTimes(1);
    expect(defaultProps.onSkip).toHaveBeenCalledTimes(1);
  });

  it('should disable skipping once the greeting is showing', async () => {
    const user = userEvent.setup();
    setup({ status: 'ended', sceneId: 'celebration' });

    const skipButton = screen.getByRole('button', { name: 'Skip to greeting' });
    await user.click(skipButton);

    expect(skipButton).toHaveAttribute('aria-disabled', 'true');
    expect(defaultProps.onSkip).not.toHaveBeenCalled();
  });
});
