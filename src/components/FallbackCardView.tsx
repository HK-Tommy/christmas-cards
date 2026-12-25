import type { CardStage, CardTheme, DecryptedCardPayload, PageViewMode } from '../types/card';

interface FallbackCardViewProps {
  payload: DecryptedCardPayload;
  theme: CardTheme;
  stage: CardStage;
  isCardOpen: boolean;
  pageViewMode: PageViewMode;
  onStartOpen: () => void;
  onToggleCardOpen: () => void;
}

export function FallbackCardView({
  payload,
  theme,
  stage,
  isCardOpen,
  pageViewMode,
  onStartOpen,
  onToggleCardOpen,
}: FallbackCardViewProps) {
  if (stage === 'sealed' || stage === 'opening') {
    return (
      <div className="fallback-stage">
        <button
          type="button"
          className={`fallback-envelope ${stage === 'opening' ? 'is-opening' : ''}`}
          style={{
            backgroundColor: theme.envelopeColor,
            borderColor: theme.foilColor,
            color: theme.coverTextColor,
          }}
          onClick={onStartOpen}
        >
          <div className="fallback-wax" style={{ backgroundColor: theme.waxSealColor, borderColor: theme.foilColor }} />
          <span className="fallback-env-kicker">A Special Christmas Greeting For</span>
          <strong className="fallback-env-name" style={{ color: theme.foilColor }}>
            {payload.recipientName}
          </strong>
          <span className="fallback-env-date">{payload.date}</span>
        </button>
      </div>
    );
  }

  if (!isCardOpen) {
    return (
      <div className="fallback-stage">
        <div
          className="fallback-card"
          onClick={onToggleCardOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleCardOpen();
            }
          }}
          aria-label="Open card"
        >
          <div
            className="fallback-face"
            style={{
              backgroundColor: theme.coverBg,
              borderColor: theme.foilColor,
              color: theme.coverTextColor,
            }}
          >
            <p className="fallback-cover-title" style={{ color: theme.foilColor }}>
              Merry Christmas!
            </p>
            <p className="fallback-cover-sub">For {payload.recipientName}</p>
            <p className="fallback-date">{payload.date}</p>
          </div>
        </div>
      </div>
    );
  }

  const showLeft = pageViewMode === 'left' || pageViewMode === 'both';
  const showRight = pageViewMode === 'right' || pageViewMode === 'both';

  return (
    <div className="fallback-stage">
      <div className={`fallback-spread ${pageViewMode === 'both' ? 'is-both' : ''}`}>
        {showLeft && (
          <div
            className="fallback-face fallback-page-left"
            style={{
              backgroundColor: theme.insidePaperBg,
              borderColor: theme.insideAccentColor,
              color: theme.insideAccentColor,
            }}
          >
            <p className="fallback-left-title">Season&apos;s Greetings</p>
            <p className="fallback-left-sub">PEACE · JOY · WARMTH</p>
            <p className="fallback-left-note">Wishing you bright moments all season long</p>
          </div>
        )}
        {showRight && (
          <div
            className="fallback-face is-inside"
            style={{
              backgroundColor: theme.insidePaperBg,
              borderColor: theme.insideAccentColor,
              color: theme.insideInkColor,
            }}
          >
            <h2 className="reader-greeting">{payload.greeting}</h2>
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
        )}
      </div>
    </div>
  );
}
