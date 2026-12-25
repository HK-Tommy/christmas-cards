# Personalized 3D Interactive Christmas Cards

A bespoke 3D interactive Christmas card web application built with **React**, **TypeScript**, **Vite**, **Three.js / React Three Fiber**, and **Web Crypto API (AES-256-GCM)**, designed for static hosting on **GitHub Pages**.

## Features

- **3-Scene 3D Experience**:
  1. **Sealed Envelope**: Thick cotton-paper 3D envelope with hinged triangular flap, inner pattern liner, gold ribbon band, wax seal, recipient name, drifting snow, and golden bokeh lights.
  2. **Ceremonial Opening**: Wax seal lifts, flap hinges open along the real crease, golden sparkle burst triggers, and the card smoothly slides out and rotates upright.
  3. **Interactive 3D Card**: Real front cover, back cover, cotton-paper edge thickness, and hinged fold reveal. Supports 360° orbit rotation, zoom, front/back flip, open/close fold, reset view, and replay.
- **Original Handwritten Signature**: Tommy Lam's original signature PNG (with transparent background and preserved proportions) is embedded **inside each encrypted card payload** — never published as a standalone public image asset.
- **Original Festive Audio**: Self-contained Web Audio API music-box chime loop & tactile foley (wax break, paper slide, card fold) — no copyrighted melodies, autoplay-safe, with play/pause, mute, and volume controls.
- **Privacy & Encryption**:
  - Plaintext names, messages, keys, and the raw signature PNG stay in `private-data/` (excluded via `.gitignore`).
  - Only AES-256-GCM encrypted `.enc.json` blobs are emitted to `public/cards/`.
  - Decryption keys live only in the URL fragment (`#/card/<id>?k=<key>`), which browsers decrypt locally and never send to servers.
- **Accessibility & Fallback**: Automatic 2D/CSS fallback when WebGL is unavailable, `prefers-reduced-motion` support, keyboard shortcuts (`Enter`/`Space` to open, `F` to flip, `R` to reset view, `M` to mute), and an accessible plain-text reader modal.

## Security Notice

> **Important**: Random URLs and client-side fragment-key encryption are **not** authentication. Anyone who possesses a recipient's full link can read that card. If you need user-account login or instant access revocation, you would need a backend with authentication.

## Local Management CLI

```bash
# Encrypt all cards in private-data/recipients.json into public/cards/
# and update private-data/share-links.md
npm run cards:build

# List generated local preview links
npm run cards:list

# Add a new recipient
npm run cards:add -- --name "Friend" --message "Merry Christmas!" --theme pine-gold

# Verify no plaintext names, messages, or standalone signatures exist in public/cards/ or dist/
npm run cards:verify
```

## Development & Verification

```bash
npm run dev         # Start local dev server
npm run lint        # Run oxlint
npm run typecheck   # Run TypeScript check
npm run test        # Run Vitest unit tests
npm run build       # Production build to dist/
npm run preview     # Preview built static site locally
```

## Deploying to GitHub Pages

1. Verify `private-data/` is NOT tracked by Git (`git status`).
2. Confirm `CARDS_BASE_URL` (e.g. `https://<username>.github.io/<repo-name>`) and run `npm run cards:build` to generate final share URLs.
3. Run `npm run cards:verify` to confirm no plaintext leaks.
4. Push `main` to GitHub. Enable **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. Share each recipient's unique link from `private-data/share-links.md` privately.
