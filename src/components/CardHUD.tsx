import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Music,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { CardStage, CardTheme, DecryptedCardPayload, PageViewMode } from '../types/card';

interface CardHUDProps {
  payload: DecryptedCardPayload;
  theme: CardTheme;
  stage: CardStage;
  isCardOpen: boolean;
  pageViewMode: PageViewMode;
  musicPlaying: boolean;
  muted: boolean;
  volume: number;
  isFallback2D: boolean;
  onStartOpen: () => void;
  onOpenCard: () => void;
  onSelectPage: (mode: PageViewMode) => void;
  onCloseCard: () => void;
  onReplay: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
}

export function CardHUD({
  payload,
  theme,
  stage,
  isCardOpen,
  pageViewMode,
  musicPlaying,
  muted,
  volume,
  isFallback2D,
  onStartOpen,
  onOpenCard,
  onSelectPage,
  onCloseCard,
  onReplay,
  onToggleMusic,
  onToggleMute,
  onVolumeChange,
}: CardHUDProps) {
  const [readerOpen, setReaderOpen] = useState(false);

  return (
    <>
      {/* Minimal Top-Right Controls (no greeting banner text) */}
      <header className="hud-top-minimal" aria-label="Audio and text controls">
        <div className="hud-audio-controls">
          <button
            type="button"
            className={`hud-icon-btn ${musicPlaying ? 'is-active' : ''}`}
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Pause background music' : 'Play background music'}
            title={musicPlaying ? 'Pause music' : 'Play festive music'}
          >
            {musicPlaying ? <Pause size={16} /> : <Music size={16} />}
          </button>

          <button
            type="button"
            className="hud-icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Volume"
            className="hud-volume-slider"
          />

          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setReaderOpen(true)}
            aria-label="Open accessible text view"
            title="Read message in plain view"
          >
            <FileText size={16} />
          </button>

          {stage !== 'sealed' && (
            <button
              type="button"
              className="hud-icon-btn"
              onClick={onReplay}
              aria-label="Replay envelope opening"
              title="Replay envelope opening"
            >
              <RotateCcw size={15} />
            </button>
          )}
        </div>
      </header>

      {/* Floating Interactive Tap Cue right over the 3D Envelope / Card */}
      {stage === 'sealed' && (
        <button
          type="button"
          className="center-tap-cue"
          onClick={onStartOpen}
          aria-label="Tap to open envelope"
        >
          <span className="center-tap-ring" aria-hidden="true" />
          <span className="center-tap-label">Tap to Open Envelope · 點擊拆封</span>
        </button>
      )}

      {stage === 'presenting' && !isCardOpen && (
        <button
          type="button"
          className="center-tap-cue is-card-cue"
          onClick={onOpenCard}
          aria-label="Tap card to open"
        >
          <span className="center-tap-ring" aria-hidden="true" />
          <span className="center-tap-label">Tap Card to Open · 點擊打開賀卡</span>
        </button>
      )}

      {/* Mid-Screen Floating Left/Right Page Navigation Arrows */}
      {stage === 'opened' && isCardOpen && pageViewMode === 'right' && (
        <button
          type="button"
          className="edge-arrow edge-arrow-left"
          onClick={() => onSelectPage('left')}
          aria-label="View left page"
          title="View left page"
        >
          <ChevronLeft size={28} />
        </button>
      )}

      {stage === 'opened' && isCardOpen && pageViewMode === 'left' && (
        <button
          type="button"
          className="edge-arrow edge-arrow-right"
          onClick={() => onSelectPage('right')}
          aria-label="View right page"
          title="View right page"
        >
          <ChevronRight size={28} />
        </button>
      )}

      {/* Bottom Floating Subtle Gesture Cue & Opened Page Switcher */}
      <footer className="hud-bottom">
        {stage === 'sealed' && !isFallback2D && (
          <p className="hud-subtle-cue">Move cursor or tilt to view envelope</p>
        )}

        {stage === 'opening' && (
          <div className="floating-hint">
            <span>Unsealing…</span>
          </div>
        )}

        {stage === 'presenting' && !isCardOpen && !isFallback2D && (
          <p className="hud-subtle-cue">Drag to rotate 360° &amp; view back</p>
        )}

        {stage === 'opened' && isCardOpen && (
          <div className="hud-page-switcher-wrap">
            <div className="page-switcher" role="tablist" aria-label="Choose card page view">
              <button
                type="button"
                role="tab"
                aria-selected={pageViewMode === 'left'}
                className={`page-tab ${pageViewMode === 'left' ? 'is-active' : ''}`}
                onClick={() => onSelectPage('left')}
              >
                Left Page
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pageViewMode === 'both'}
                className={`page-tab ${pageViewMode === 'both' ? 'is-active' : ''}`}
                onClick={() => onSelectPage('both')}
              >
                Both Pages
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pageViewMode === 'right'}
                className={`page-tab ${pageViewMode === 'right' ? 'is-active' : ''}`}
                onClick={() => onSelectPage('right')}
              >
                Right Page
              </button>
              <button
                type="button"
                className="page-tab page-tab-close"
                onClick={onCloseCard}
                aria-label="Close card"
                title="Close card"
              >
                <X size={15} />
              </button>
            </div>
            {!isFallback2D && (
              <p className="hud-subtle-cue">
                Tap a page to zoom in · Drag to rotate 360°
              </p>
            )}
          </div>
        )}
      </footer>

      {/* Accessible High-Contrast Text Reader Modal */}
      {readerOpen && (
        <div
          className="reader-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-title"
          onClick={() => setReaderOpen(false)}
        >
          <div
            className="reader-card"
            style={{
              backgroundColor: theme.insidePaperBg,
              color: theme.insideInkColor,
              borderColor: theme.insideAccentColor,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="reader-close"
              onClick={() => setReaderOpen(false)}
              aria-label="Close text view"
              style={{ color: theme.insideInkColor }}
            >
              <X size={20} />
            </button>

            <p className="reader-kicker" style={{ color: theme.insideAccentColor }}>
              Merry Christmas!
            </p>
            <h2 id="reader-title" className="reader-greeting">
              {payload.greeting}
            </h2>

            <div className="reader-body">
              {payload.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="reader-footer">
              <p className="reader-closing">{payload.closing}</p>
              {payload.signatureDataUrl ? (
                <img
                  src={payload.signatureDataUrl}
                  alt="Tommy Lam signature"
                  className="reader-signature"
                />
              ) : (
                <p className="reader-signature-text">Tommy</p>
              )}
              <p className="reader-date" style={{ color: theme.insideAccentColor }}>
                {payload.date}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
