/**
 * Reusable SVG Animation Engine
 * - Deterministic PRNG for procedural pixel arrangements
 * - SVG CSS keyframes with long readable resting states (>= 80% of cycle)
 * - Automatic prefers-reduced-motion support + static mode toggle
 */

export function createRng(seed = 20260160) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildAnimationStyles(staticMode = false) {
  if (staticMode) {
    return `<style>
      .px-assemble, .px-fade, .px-tile, .px-wave, .px-branch, .px-node, .px-num, .px-blink, .px-glow, .px-spark {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .px-shimmer { opacity: 0 !important; }
    </style>`;
  }

  return `<style>
    /* Typography / Pixel assembly: short intro (0-12%), long resting state (12-100%) */
    @keyframes pxAssemble {
      0% { opacity: 0; transform: translateY(-6px) scale(0.75); }
      70% { opacity: 1; transform: translateY(0) scale(1.04); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* Subtle warm shimmer pass across completed elements (~8s cycle, active only 15-28%) */
    @keyframes pxShimmerPass {
      0%, 14% { transform: translateX(-180px); opacity: 0; }
      18% { opacity: 0.45; }
      28% { transform: translateX(920px); opacity: 0.45; }
      32%, 100% { transform: translateX(920px); opacity: 0; }
    }

    /* Ambient twinkling background pixels (calm, low contrast, readable >85% resting) */
    @keyframes pxTwinkle {
      0%, 78%, 100% { opacity: 0.28; }
      88% { opacity: 0.92; }
    }

    /* Left-to-right contribution wave reveal (intro 0-1.6s, stays steady thereafter) */
    @keyframes pxWaveIn {
      0% { opacity: 0.12; transform: scale(0.72); }
      65% { opacity: 1; transform: scale(1.06); }
      100% { opacity: 1; transform: scale(1); }
    }

    /* Controlled opacity reveal (never touches CSS transform so SVG translate() stays intact) */
    @keyframes pxRevealUp {
      0% { opacity: 0; }
      100% { opacity: 1; }
    }

    /* Git branch path draw */
    @keyframes pxDrawBranch {
      0% { stroke-dashoffset: 620; opacity: 0.3; }
      100% { stroke-dashoffset: 0; opacity: 1; }
    }

    /* Gentle cursor blink */
    @keyframes pxCursor {
      0%, 49% { opacity: 0.95; }
      50%, 100% { opacity: 0.15; }
    }

    /* Subtle laptop screen activity bar */
    @keyframes pxScreenBar {
      0%, 80%, 100% { opacity: 0.65; }
      90% { opacity: 1; }
    }

    .px-assemble {
      transform-box: fill-box;
      transform-origin: center;
      opacity: 0;
      animation: pxAssemble 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .px-shimmer {
      animation: pxShimmerPass 10s ease-in-out infinite;
    }
    .px-spark {
      animation: pxTwinkle 7.5s ease-in-out infinite;
    }
    .px-wave {
      transform-box: fill-box;
      transform-origin: center;
      opacity: 0.12;
      animation: pxWaveIn 0.48s ease-out forwards;
    }
    .px-fade {
      opacity: 0;
      animation: pxRevealUp 0.5s ease-out forwards;
    }
    .px-tile {
      opacity: 0;
      animation: pxRevealUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .px-num {
      opacity: 0;
      animation: pxRevealUp 0.55s ease-out forwards;
    }
    .px-branch {
      stroke-dasharray: 620;
      stroke-dashoffset: 620;
      animation: pxDrawBranch 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .px-node {
      opacity: 0;
      transform-box: fill-box;
      transform-origin: center;
      animation: pxAssemble 0.45s ease-out forwards;
    }
    .px-blink {
      animation: pxCursor 1.4s steps(2, start) infinite;
    }
    .px-glow {
      animation: pxScreenBar 6s ease-in-out infinite;
    }

    @media (prefers-reduced-motion: reduce) {
      .px-assemble, .px-fade, .px-tile, .px-wave, .px-branch, .px-node, .px-num, .px-blink, .px-glow, .px-spark {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .px-shimmer { display: none !important; }
    }
  </style>`;
}
