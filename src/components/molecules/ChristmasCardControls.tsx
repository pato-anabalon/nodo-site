import type { CSSProperties, Ref } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { christmasSceneMarkers, type ChristmasSceneId } from '@/lib/christmas-2026';
import { cn } from '@/lib/utils';

export type ChristmasCardStatus = 'loading' | 'playing' | 'paused' | 'ended';

type ChristmasCardControlsProps = {
  status: ChristmasCardStatus;
  sceneId: ChristmasSceneId;
  progressRef?: Ref<HTMLDivElement>;
  onTogglePlay: () => void;
  onReplay: () => void;
  onSkip: () => void;
  className?: string;
};

const sceneLength = 5;

const controlButtonClassName =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/72 transition duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nodo-lavender aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent';

function getPlayLabel(status: ChristmasCardStatus) {
  if (status === 'playing') {
    return 'Pause animation';
  }

  return status === 'ended' ? 'Play the card again' : 'Play animation';
}

export function ChristmasCardControls({
  status,
  sceneId,
  progressRef,
  onTogglePlay,
  onReplay,
  onSkip,
  className
}: ChristmasCardControlsProps) {
  const sceneIndex = Math.max(
    christmasSceneMarkers.findIndex((scene) => scene.id === sceneId),
    0
  );
  const scene = christmasSceneMarkers[sceneIndex];
  const isEnded = status === 'ended';
  const PlayIcon = status === 'playing' ? Pause : Play;

  return (
    <div
      role="group"
      aria-label="Christmas card controls"
      data-testid="christmas-card-controls"
      className={cn(
        'flex w-full max-w-[34rem] items-center gap-1 rounded-full border border-white/12 bg-[rgba(8,5,16,0.58)] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md sm:gap-2',
        className
      )}
    >
      <button
        type="button"
        data-testid="christmas-card-play-toggle"
        className={controlButtonClassName}
        aria-label={getPlayLabel(status)}
        aria-keyshortcuts="Space"
        onClick={onTogglePlay}
      >
        <PlayIcon aria-hidden="true" className="size-[1.1rem]" />
      </button>

      <div
        ref={progressRef}
        role="progressbar"
        data-testid="christmas-card-progress"
        aria-label="Card progress"
        aria-valuemin={1}
        aria-valuemax={christmasSceneMarkers.length}
        aria-valuenow={sceneIndex + 1}
        aria-valuetext={`Scene ${sceneIndex + 1} of ${christmasSceneMarkers.length}: ${scene.label}`}
        className="flex min-w-0 flex-1 flex-col gap-1.5 px-1.5"
      >
        <span
          data-testid="christmas-card-scene-label"
          className="truncate text-[0.62rem] font-black uppercase tracking-[0.26em] text-[#e9c98b]/90"
        >
          {scene.label}
        </span>
        <span className="flex gap-1" aria-hidden="true">
          {christmasSceneMarkers.map((marker) => (
            <span key={marker.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/14">
              <span
                className="christmas-progress-fill block h-full origin-left rounded-full bg-[#e9c98b]"
                style={
                  { '--christmas-scene-start': marker.start, '--christmas-scene-length': sceneLength } as CSSProperties
                }
              />
            </span>
          ))}
        </span>
      </div>

      <button
        type="button"
        data-testid="christmas-card-replay-button"
        className={controlButtonClassName}
        aria-label="Replay from the beginning"
        onClick={onReplay}
      >
        <RotateCcw aria-hidden="true" className="size-[1.05rem]" />
      </button>

      <button
        type="button"
        data-testid="christmas-card-skip-button"
        className={cn(controlButtonClassName, 'w-auto gap-2 px-3.5 text-[0.8rem] font-bold sm:px-4')}
        aria-disabled={isEnded || undefined}
        onClick={isEnded ? undefined : onSkip}
      >
        <SkipForward aria-hidden="true" className="size-4" />
        <span>
          Skip<span className="sr-only sm:not-sr-only"> to greeting</span>
        </span>
      </button>
    </div>
  );
}
