'use client';

import React from 'react';
import {
  Ban,
  Box,
  Brush,
  Circle,
  CircleDot,
  Crown,
  Droplet,
  Eye,
  Feather,
  Gem,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  Package,
  Paintbrush,
  Palette,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  Star,
  Triangle,
  Wand2,
  Waves,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
  shield: ShieldCheck,
  layers: Layers,
  feather: Feather,
  gem: Gem,
  wand: Wand2,
  package: Package,
  ban: Ban,
  eye: Eye,
  paintbrush: Paintbrush,
  sliders: SlidersHorizontal,
  droplet: Droplet,
  heart: Heart,
  shapes: Shapes,
  crown: Crown,
  'circle-dot': CircleDot,
  triangle: Triangle,
  circle: Circle,
  link: Link2,
  stamp: Stamp,
  image: ImageIcon,
  waves: Waves,
  box: Box,
  star: Star,
  palette: Palette,
  brush: Brush,
};

export function ServiceIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: string;
  className?: string;
}) {
  const IconComponent = ICON_MAP[iconKey] || Sparkles;
  return <IconComponent className={className} />;
}
