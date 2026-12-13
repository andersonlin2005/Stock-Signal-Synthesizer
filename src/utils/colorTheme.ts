import { MarketColorMode, PriceDirection } from '../types/stock';

export interface SemanticPalette {
  /** Positive / Bullish (TW = Red/Rose, US = Emerald/Green) */
  upText: string;
  upBgSoft: string;
  upBorderSoft: string;
  upDot: string;
  upHex: string;
  upGradientStart: string;
  /** Negative / Bearish (TW = Emerald/Green, US = Red/Rose) */
  downText: string;
  downBgSoft: string;
  downBorderSoft: string;
  downDot: string;
  downHex: string;
  downGradientStart: string;
  /** Neutral */
  neutralText: string;
  neutralBgSoft: string;
  neutralBorderSoft: string;
  neutralHex: string;
}

const US_PALETTE: SemanticPalette = {
  upText: 'text-emerald-400',
  upBgSoft: 'bg-emerald-500/10',
  upBorderSoft: 'border-emerald-500/25',
  upDot: 'bg-emerald-400',
  upHex: '#10B981',
  upGradientStart: 'rgba(16, 185, 129, 0.30)',
  downText: 'text-rose-400',
  downBgSoft: 'bg-rose-500/10',
  downBorderSoft: 'border-rose-500/25',
  downDot: 'bg-rose-400',
  downHex: '#F43F5E',
  downGradientStart: 'rgba(244, 63, 94, 0.30)',
  neutralText: 'text-amber-400',
  neutralBgSoft: 'bg-amber-500/10',
  neutralBorderSoft: 'border-amber-500/25',
  neutralHex: '#F59E0B',
};

const TW_PALETTE: SemanticPalette = {
  upText: 'text-rose-400',
  upBgSoft: 'bg-rose-500/10',
  upBorderSoft: 'border-rose-500/25',
  upDot: 'bg-rose-400',
  upHex: '#F43F5E',
  upGradientStart: 'rgba(244, 63, 94, 0.30)',
  downText: 'text-emerald-400',
  downBgSoft: 'bg-emerald-500/10',
  downBorderSoft: 'border-emerald-500/25',
  downDot: 'bg-emerald-400',
  downHex: '#10B981',
  downGradientStart: 'rgba(16, 185, 129, 0.30)',
  neutralText: 'text-amber-400',
  neutralBgSoft: 'bg-amber-500/10',
  neutralBorderSoft: 'border-amber-500/25',
  neutralHex: '#F59E0B',
};

export function getSemanticPalette(mode: MarketColorMode): SemanticPalette {
  return mode === 'TW' ? TW_PALETTE : US_PALETTE;
}

export function getSentimentTone(score: number): PriceDirection {
  if (score >= 60) return 'bullish';
  if (score <= 40) return 'bearish';
  return 'neutral';
}

export function getDirectionClasses(
  direction: PriceDirection,
  mode: MarketColorMode
) {
  const palette = getSemanticPalette(mode);
  if (direction === 'bullish') {
    return {
      text: palette.upText,
      bg: palette.upBgSoft,
      border: palette.upBorderSoft,
      hex: palette.upHex,
    };
  }
  if (direction === 'bearish') {
    return {
      text: palette.downText,
      bg: palette.downBgSoft,
      border: palette.downBorderSoft,
      hex: palette.downHex,
    };
  }
  return {
    text: palette.neutralText,
    bg: palette.neutralBgSoft,
    border: palette.neutralBorderSoft,
    hex: palette.neutralHex,
  };
}
