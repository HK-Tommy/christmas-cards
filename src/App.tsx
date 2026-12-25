import { useCallback, useEffect, useRef, useState } from 'react';
import { isWebGLSupported, SceneCanvas } from './3d/SceneCanvas';
import { soundEngine } from './audio/soundEngine';
import { CardHUD } from './components/CardHUD';
import { ErrorState } from './components/ErrorState';
import { FallbackCardView } from './components/FallbackCardView';
import { decryptCardEnvelope, parseCardHash } from './crypto/cardCrypto';
import { getTheme } from './themes/cardThemes';
import type {
  CardStage,
  DecryptedCardPayload,
  EncryptedCardEnvelope,
  PageViewMode,
} from './types/card';

const PUBLIC_DEAR_ALL_CARD: DecryptedCardPayload = {
  v: 1,
  id: 'public-dear-all',
  recipientName: 'All',
  greeting: 'Dear All,',
  paragraphs: [
    'Merry Christmas! Wishing everyone a wonderful holiday filled with warmth, laughter, good health and peace. May the coming year bring you happiness, smooth progress and many bright memories.',
  ],
  closing: 'Best regards,',
  date: '25 December 2026',
  themeId: 'pine-gold',
  backNote: 'From Tommy',
};

type LoadStatus =
  | { state: 'loading' }
  | { state: 'ready'; payload: DecryptedCardPayload }
  | { state: 'error'; title: string; message: string };

export function App() {
  const [hash, setHash] = useState<string>(() => window.location.hash);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>({ state: 'loading' });
  const [stage, setStage] = useState<CardStage>('sealed');
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [pageViewMode, setPageViewMode] = useState<PageViewMode>('both');
  const [resetSignal, setResetSignal] = useState(0);
  const autoZoomTimerRef = useRef<number | null>(null);

  const clearAutoZoomTimer = useCallback(() => {
    if (autoZoomTimerRef.current !== null) {
      window.clearTimeout(autoZoomTimerRef.current);
      autoZoomTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAutoZoomTimer, [clearAutoZoomTimer]);
  const [useFallback2D, setUseFallback2D] = useState<boolean>(() => !isWebGLSupported());

  const [musicPlaying, setMusicPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.35);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  const lowPower =
    typeof navigator !== 'undefined' &&
    ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadStatus({ state: 'loading' });
    setStage('sealed');
    setIsCardOpen(false);
    setPageViewMode('both');

    const trimmedHash = hash.replace(/^#\/?/, '').trim();
    // Public homepage (no card route): display the festive "Dear All" 3D Christmas card
    // with NO private recipient data and NO standalone signature asset.
    if (!trimmedHash) {
      setLoadStatus({ state: 'ready', payload: PUBLIC_DEAR_ALL_CARD });
      return;
    }

    const route = parseCardHash(hash);
    if (!route) {
      setLoadStatus({
        state: 'error',
        title: 'Unable to Open Card',
        message:
          'This card link is incomplete or invalid. Please check the exact link you received, or return to the main greeting card.',
      });
      return;
    }

    (async () => {
      try {
        const res = await fetch(`./cards/${encodeURIComponent(route.cardId)}.enc.json`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error('Card not found');
        }
        const envelope = (await res.json()) as EncryptedCardEnvelope;
        const payload = await decryptCardEnvelope(envelope, route.keyBase64Url);
        if (!cancelled) {
          setLoadStatus({ state: 'ready', payload });
        }
      } catch {
        if (!cancelled) {
          setLoadStatus({
            state: 'error',
            title: 'Unable to Open Card',
            message:
              'This card link is incomplete, expired, or has an invalid decryption key. Please check the exact link you received.',
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hash]);

  const handleStartOpen = useCallback(() => {
    if (stage !== 'sealed') return;
    soundEngine.playWaxBreak();
    setTimeout(() => soundEngine.playPaperSlide(), 260);
    setStage('opening');
  }, [stage]);

  const handleOpenComplete = useCallback(() => {
    setStage('presenting');
  }, []);

  const handleToggleCardOpen = useCallback(() => {
    if (stage === 'sealed' || stage === 'opening') return;
    clearAutoZoomTimer();
    soundEngine.playCardFold();
    setIsCardOpen((prev) => {
      const next = !prev;
      setStage(next ? 'opened' : 'presenting');
      if (next) {
        // First reveal BOTH pages gracefully, then smoothly glide-zoom into the right message page!
        setPageViewMode('both');
        const started = soundEngine.startMusic();
        if (started) setMusicPlaying(true);
        autoZoomTimerRef.current = window.setTimeout(() => {
          setPageViewMode('right');
          autoZoomTimerRef.current = null;
        }, reducedMotion ? 350 : 1200);
      }
      return next;
    });
  }, [stage, reducedMotion, clearAutoZoomTimer]);

  const handleCloseCard = useCallback(() => {
    if (!isCardOpen) return;
    clearAutoZoomTimer();
    soundEngine.playCardFold();
    setIsCardOpen(false);
    setPageViewMode('both');
    setStage('presenting');
    setResetSignal((n) => n + 1);
  }, [isCardOpen, clearAutoZoomTimer]);

  const handleSelectPage = useCallback(
    (mode: PageViewMode) => {
      clearAutoZoomTimer();
      setPageViewMode(mode);
    },
    [clearAutoZoomTimer],
  );

  const handleReplay = useCallback(() => {
    clearAutoZoomTimer();
    setIsCardOpen(false);
    setPageViewMode('both');
    setResetSignal((n) => n + 1);
    setStage('sealed');
  }, [clearAutoZoomTimer]);

  const handleToggleMusic = useCallback(() => {
    const playing = soundEngine.toggleMusic();
    setMusicPlaying(playing);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  }, [muted]);

  const handleVolumeChange = useCallback(
    (v: number) => {
      setVolume(v);
      soundEngine.setVolume(v);
      if (v > 0 && muted) {
        soundEngine.setMuted(false);
        setMuted(false);
      }
    },
    [muted],
  );

  // Keyboard accessibility shortcuts
  useEffect(() => {
    if (loadStatus.state !== 'ready') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === 'Enter' || e.key === ' ') && stage === 'sealed') {
        e.preventDefault();
        handleStartOpen();
      } else if (e.key === 'Escape' && isCardOpen) {
        handleCloseCard();
      } else if (e.key === '1' && isCardOpen) {
        setPageViewMode('left');
      } else if (e.key === '2' && isCardOpen) {
        setPageViewMode('both');
      } else if (e.key === '3' && isCardOpen) {
        setPageViewMode('right');
      } else if (e.key === 'ArrowLeft' && isCardOpen) {
        setPageViewMode('left');
      } else if (e.key === 'ArrowRight' && isCardOpen) {
        setPageViewMode('right');
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loadStatus.state, stage, isCardOpen, handleStartOpen, handleCloseCard, handleToggleMute]);

  if (loadStatus.state === 'loading') {
    return (
      <main className="loading-shell">
        <div className="loading-spinner" aria-hidden="true" />
        <p>Unsealing your personal card…</p>
      </main>
    );
  }

  if (loadStatus.state === 'error') {
    return <ErrorState title={loadStatus.title} message={loadStatus.message} />;
  }

  const { payload } = loadStatus;
  const theme = getTheme(payload.themeId);

  return (
    <div
      className="stage-root"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${theme.ambientGlow} 0%, #090e17 68%, #04070c 100%)`,
      }}
    >
      {useFallback2D ? (
        <FallbackCardView
          payload={payload}
          theme={theme}
          stage={stage}
          isCardOpen={isCardOpen}
          pageViewMode={pageViewMode}
          onStartOpen={handleStartOpen}
          onToggleCardOpen={handleToggleCardOpen}
        />
      ) : (
        <SceneCanvas
          payload={payload}
          theme={theme}
          stage={stage}
          isCardOpen={isCardOpen}
          pageViewMode={pageViewMode}
          resetSignal={resetSignal}
          reducedMotion={reducedMotion}
          lowPower={lowPower}
          onStartOpen={handleStartOpen}
          onOpenComplete={handleOpenComplete}
          onToggleCardOpen={handleToggleCardOpen}
          onSelectPage={handleSelectPage}
          onWebGLFallback={() => setUseFallback2D(true)}
        />
      )}

      <CardHUD
        payload={payload}
        theme={theme}
        stage={stage}
        isCardOpen={isCardOpen}
        pageViewMode={pageViewMode}
        musicPlaying={musicPlaying}
        muted={muted}
        volume={volume}
        isFallback2D={useFallback2D}
        onStartOpen={handleStartOpen}
        onOpenCard={handleToggleCardOpen}
        onSelectPage={handleSelectPage}
        onCloseCard={handleCloseCard}
        onReplay={handleReplay}
        onToggleMusic={handleToggleMusic}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
      />
    </div>
  );
}

export default App;
