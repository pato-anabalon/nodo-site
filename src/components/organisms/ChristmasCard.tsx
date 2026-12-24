'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ChristmasCardControls, type ChristmasCardStatus } from '@/components/molecules/ChristmasCardControls';
import {
  christmasCardDuration,
  christmasGreeting,
  christmasStoryScenes,
  getChristmasSceneAt,
  type ChristmasSceneId
} from '@/lib/christmas-2026';
import { createSky, drawSky, getSkyLayout, initialSkyState, type SkyLayout, type SkyState } from '@/lib/christmas-sky';

gsap.registerPlugin(useGSAP);

type ChristmasCardProps = {
  recipientLine: string;
};

// Sky pose held at the end of each scene. The reduced-motion timeline cuts between these poses.
const scenePoses: Record<ChristmasSceneId, SkyState> = {
  connection: { ...initialSkyState, field: 1, links: 1, gather: 1 },
  hope: { ...initialSkyState, field: 1, links: 0.35, gather: 1, star: 1 },
  faith: { ...initialSkyState, field: 1, links: 0.18, gather: 1, star: 1, anchor: 1, nativity: 1 },
  love: { ...initialSkyState, field: 1, links: 0.18, gather: 1, star: 1, ring: 1, warmth: 1 },
  celebration: { ...initialSkyState, field: 1, links: 0.25, gather: 1, star: 1, anchor: 2, warmth: 0.4 }
};

const finalItemClassName = 'christmas-final-item';
const maxDevicePixelRatio = 2;

function waitForFonts() {
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 1800));

  if (!('fonts' in document)) {
    return timeout;
  }

  return Promise.race([document.fonts.ready.then(() => undefined), timeout]);
}

function isInteractiveTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement && Boolean(target.closest('button, a, input, textarea, select, [role="button"]'))
  );
}

function StaticStar() {
  return (
    <svg
      className="christmas-static-star mx-auto mb-6 h-24 w-16 drop-shadow-[0_0_24px_rgba(245,206,134,0.65)]"
      viewBox="0 0 64 96"
      aria-hidden="true"
    >
      <path d="M32 0C33 18 35 26 52 30C35 34 33 42 32 96C31 42 29 34 12 30C29 26 31 18 32 0Z" fill="#f5ce86" />
      <circle cx="32" cy="30" r="5" fill="#fff6de" />
    </svg>
  );
}

export function ChristmasCard({ recipientLine }: ChristmasCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const statusRef = useRef<ChristmasCardStatus>('loading');
  const [status, setStatusState] = useState<ChristmasCardStatus>('loading');
  const [sceneId, setSceneId] = useState<ChristmasSceneId>('connection');
  const [isEnhanced, setIsEnhanced] = useState(false);

  const setStatus = useCallback((nextStatus: ChristmasCardStatus) => {
    statusRef.current = nextStatus;
    setStatusState(nextStatus);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // GSAP only runs the callback when a condition matches, so both preferences are listed.
      mm.add(
        { motion: '(prefers-reduced-motion: no-preference)', reduceMotion: '(prefers-reduced-motion: reduce)' },
        (context) => {
          const reduceMotion = Boolean(context.conditions?.reduceMotion);
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d') ?? null;
          const sky = createSky();
          const skyState: SkyState = { ...initialSkyState };
          let layout: SkyLayout | null = null;
          let ambientTime = 0;
          let currentScene: ChristmasSceneId | null = null;
          let needsRender = true;
          let cancelled = false;

          const resize = () => {
            if (!canvas || !ctx) {
              return;
            }

            const { width, height } = canvas.getBoundingClientRect();
            const ratio = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio);
            canvas.width = Math.max(1, Math.round(width * ratio));
            canvas.height = Math.max(1, Math.round(height * ratio));
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            layout = getSkyLayout(width, height);
            needsRender = true;
          };

          const render = (_time: number, deltaTime: number) => {
            const isAmbient = !reduceMotion && statusRef.current !== 'paused';

            if (!ctx || !layout || (!isAmbient && !needsRender)) {
              return;
            }

            if (isAmbient) {
              ambientTime += Math.min(deltaTime, 64) / 1000;
            }

            needsRender = false;
            drawSky(ctx, sky, layout, skyState, ambientTime, { motion: !reduceMotion });
          };

          const syncProgress = (time: number) => {
            const scene = getChristmasSceneAt(time);

            needsRender = true;
            progressRef.current?.style.setProperty('--christmas-progress', time.toFixed(3));

            if (scene !== currentScene) {
              currentScene = scene;
              setSceneId(scene);
            }
          };

          const tl = gsap.timeline({
            paused: true,
            onUpdate: () => syncProgress(tl.time()),
            onComplete: () => {
              syncProgress(christmasCardDuration);
              setStatus('ended');
            }
          });

          const lineIn = reduceMotion
            ? { from: { autoAlpha: 0 }, to: { autoAlpha: 1, duration: 0.9, ease: 'none' } }
            : {
                from: { autoAlpha: 0, y: 18, filter: 'blur(8px)' },
                to: { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.25, ease: 'power3.out' }
              };
          const lineOut = reduceMotion
            ? { autoAlpha: 0, duration: 0.5, ease: 'none' }
            : { autoAlpha: 0, y: -10, filter: 'blur(6px)', duration: 0.6, ease: 'power2.in', stagger: 0.06 };

          christmasStoryScenes.forEach((scene) => {
            const selector = `.christmas-scene-${scene.id}`;

            tl.fromTo(
              `${selector} .christmas-eyebrow`,
              lineIn.from,
              { ...lineIn.to, duration: 0.9 },
              scene.start + 0.35
            )
              .fromTo(`${selector} .christmas-lead`, lineIn.from, lineIn.to, scene.start + 0.6)
              .fromTo(`${selector} .christmas-follow`, lineIn.from, lineIn.to, scene.start + 1.5)
              .to(`${selector} .christmas-line`, lineOut, scene.start + 4.3);
          });

          tl.fromTo('.christmas-final', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 20.2).fromTo(
            `.${finalItemClassName}`,
            lineIn.from,
            { ...lineIn.to, stagger: reduceMotion ? 0.35 : 0.48 },
            20.4
          );

          if (reduceMotion) {
            // No travelling stars or morphing: the sky cuts between still poses behind a soft fade.
            tl.set(skyState, scenePoses.connection, 0).fromTo(
              canvas ?? {},
              { opacity: 0 },
              { opacity: 1, duration: 1.2, ease: 'none' },
              0
            );

            christmasStoryScenes.slice(1).forEach((scene) => {
              tl.to(canvas ?? {}, { opacity: 0, duration: 0.45, ease: 'none' }, scene.start - 0.45)
                .set(skyState, scenePoses[scene.id], scene.start)
                .to(canvas ?? {}, { opacity: 1, duration: 0.8, ease: 'none' }, scene.start);
            });

            tl.to(canvas ?? {}, { opacity: 0, duration: 0.45, ease: 'none' }, 19.55)
              .set(skyState, scenePoses.celebration, 20)
              .to(canvas ?? {}, { opacity: 1, duration: 0.8, ease: 'none' }, 20);
          } else {
            tl.to(skyState, { field: 1, duration: 1.6, ease: 'power1.inOut' }, 0)
              .to(skyState, { links: 1, duration: 3, ease: 'sine.inOut' }, 0.6)
              .to(skyState, { gather: 1, duration: 2.4, ease: 'power2.inOut' }, 2.3)
              .to(skyState, { star: 1, duration: 3, ease: 'power2.inOut' }, 5.1)
              .to(skyState, { links: 0.35, duration: 2.2, ease: 'sine.inOut' }, 5.4)
              .to(skyState, { anchor: 1, duration: 1.9, ease: 'power2.inOut' }, 10)
              .to(skyState, { links: 0.18, duration: 2, ease: 'sine.inOut' }, 10)
              .to(skyState, { nativity: 1, duration: 2.6, ease: 'power1.inOut' }, 10.7)
              .to(skyState, { nativity: 0, duration: 1.6, ease: 'power1.inOut' }, 15)
              .to(skyState, { warmth: 1, duration: 2.2, ease: 'sine.inOut' }, 15.1)
              .to(skyState, { anchor: 0, duration: 2.2, ease: 'power2.inOut' }, 15.4)
              .to(skyState, { ring: 1, duration: 2.8, ease: 'power2.inOut' }, 15.6)
              .to(skyState, { ring: 0, duration: 1.8, ease: 'power2.inOut' }, 20)
              .to(skyState, { warmth: 0.4, links: 0.25, duration: 2.4, ease: 'sine.inOut' }, 20)
              .to(skyState, { anchor: 2, duration: 2.2, ease: 'power2.inOut' }, 20.1);
          }

          // Pin the running time to the campaign length so the progress bar maps 1:1 to seconds.
          tl.set({}, {}, christmasCardDuration);
          timelineRef.current = tl;
          resize();
          syncProgress(0);
          gsap.ticker.add(render);
          window.addEventListener('resize', resize);
          setIsEnhanced(true);

          waitForFonts().then(() => {
            if (!cancelled && statusRef.current === 'loading') {
              tl.play();
              setStatus('playing');
            }
          });

          return () => {
            cancelled = true;
            gsap.ticker.remove(render);
            window.removeEventListener('resize', resize);
            tl.kill();
            timelineRef.current = null;
            // A motion preference change rebuilds the timeline; the new one autoplays from the start.
            statusRef.current = 'loading';
          };
        }
      );

      return () => mm.revert();
    },
    { scope: root }
  );

  const togglePlay = useCallback(() => {
    const tl = timelineRef.current;

    if (!tl) {
      return;
    }

    if (statusRef.current === 'playing') {
      tl.pause();
      setStatus('paused');
      return;
    }

    if (statusRef.current === 'ended') {
      tl.restart();
    } else {
      tl.play();
    }

    setStatus('playing');
  }, [setStatus]);

  const replay = useCallback(() => {
    timelineRef.current?.restart();
    setStatus('playing');
  }, [setStatus]);

  const skip = useCallback(() => {
    const tl = timelineRef.current;

    if (!tl) {
      return;
    }

    tl.progress(1);
    setStatus('ended');
  }, [setStatus]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || isInteractiveTarget(event.target)) {
        return;
      }

      event.preventDefault();
      togglePlay();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  return (
    <div
      ref={root}
      data-testid="christmas-card"
      data-card-state={isEnhanced ? 'enhanced' : 'pending'}
      data-card-status={status}
      data-scene={sceneId}
      className="christmas-card absolute inset-0 overflow-hidden bg-[radial-gradient(120%_85%_at_50%_10%,#1f1238_0%,#0c0717_48%,#040307_100%)]"
    >
      {/* `.nodo-noise` sets `position: relative`, so it lives on its own in-flow, full-size layer. */}
      <div className="nodo-noise pointer-events-none size-full opacity-70" aria-hidden="true" />
      <div data-testid="christmas-card-stage" className="absolute inset-0" aria-hidden="true">
        <canvas ref={canvasRef} data-testid="christmas-card-canvas" className="absolute inset-0 size-full" />

        <div className="christmas-story absolute inset-x-0 top-[61%] grid px-6 text-center [@media(max-height:560px)]:top-[57%]">
          {christmasStoryScenes.map((scene) => (
            <div
              key={scene.id}
              data-testid={`christmas-card-scene-${scene.id}`}
              className={`christmas-scene christmas-scene-${scene.id} mx-auto max-w-3xl [grid-area:1/1]`}
            >
              <p className="christmas-line christmas-eyebrow flex items-center justify-center gap-3 text-[0.66rem] font-black uppercase tracking-[0.34em] text-[#e9c98b]">
                <span className="h-px w-6 bg-[#e9c98b]/45" />
                {scene.label}
                <span className="h-px w-6 bg-[#e9c98b]/45" />
              </p>
              <p className="christmas-line christmas-lead mt-4 text-balance font-[family-name:var(--font-christmas-serif)] text-[clamp(2rem,min(5.4vw,7.4vh),4.25rem)] font-medium leading-[1.04] text-white">
                {scene.lead}
              </p>
              <p className="christmas-line christmas-follow mx-auto mt-4 max-w-2xl text-balance font-[family-name:var(--font-christmas-serif)] text-[clamp(1.15rem,min(2.3vw,3.6vh),1.7rem)] italic leading-snug text-white/74">
                {scene.follow}
              </p>
            </div>
          ))}
        </div>

        <div
          data-testid="christmas-card-final-scene"
          className="christmas-final absolute inset-0 flex flex-col items-center overflow-y-auto px-6 pb-32 pt-[max(9.5rem,23vh)] text-center [@media(max-height:560px)]:pt-24"
        >
          <div className="my-auto flex flex-col items-center">
            <StaticStar />
            <Image
              src="/brand/nodo-logo-transparent.png"
              alt=""
              width={763}
              height={322}
              priority
              className={`${finalItemClassName} h-9 w-auto sm:h-11`}
            />
            <p
              data-testid="christmas-card-recipient"
              className={`${finalItemClassName} mt-8 text-[0.7rem] font-black uppercase tracking-[0.3em] text-[#e9c98b] sm:text-xs`}
            >
              {recipientLine}
            </p>
            <p
              className={`${finalItemClassName} mt-4 text-balance font-[family-name:var(--font-christmas-serif)] text-[clamp(2.5rem,min(6.6vw,9vh),5.25rem)] font-medium leading-[0.98] text-white`}
            >
              Merry Christmas <span className="italic text-[#f0d49a]">&amp;</span> a Blessed 2027
            </p>
            <p
              className={`${finalItemClassName} mt-5 max-w-xl text-balance font-[family-name:var(--font-christmas-serif)] text-[clamp(1.15rem,min(2.3vw,3.4vh),1.6rem)] italic leading-snug text-white/78`}
            >
              {christmasGreeting.blessing}
            </p>
            <p className={`${finalItemClassName} mt-6 text-sm font-semibold text-white/72`}>
              {christmasGreeting.signature}
            </p>
            <p
              className={`${finalItemClassName} mt-7 text-[0.66rem] font-black uppercase tracking-[0.34em] text-[#e9c98b]`}
            >
              {christmasGreeting.motto}
            </p>
            <figure className={`${finalItemClassName} mt-7 max-w-md`}>
              <blockquote className="font-[family-name:var(--font-christmas-serif)] text-lg italic leading-snug text-white/64">
                “{christmasGreeting.verse.text}”
              </blockquote>
              <figcaption className="mt-2 text-[0.66rem] font-bold uppercase tracking-[0.22em] text-white/46">
                {christmasGreeting.verse.reference}
              </figcaption>
            </figure>
          </div>
        </div>
      </div>

      <noscript>
        <style>{`.christmas-card .christmas-final{opacity:1!important;visibility:visible!important;animation:none!important}.christmas-card .christmas-static-star{display:block!important}.christmas-controls{display:none}`}</style>
      </noscript>

      <div className="christmas-controls absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] flex justify-center px-4">
        <ChristmasCardControls
          status={status}
          sceneId={sceneId}
          progressRef={progressRef}
          onTogglePlay={togglePlay}
          onReplay={replay}
          onSkip={skip}
        />
      </div>
    </div>
  );
}
