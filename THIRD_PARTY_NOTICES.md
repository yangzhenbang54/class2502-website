# Third Party Notices

## React Bits Components

Source: https://reactbits.dev/
Repository: https://github.com/DavidHDev/react-bits
License: MIT
Date Used: 2026-07-27

The following React Bits components were used as design inspiration.
Adapted implementations are in `src/components/ui/animated-*.tsx`
and `src/components/layout/animated-list.tsx`.

| Component | Inspiration | Adapted File | Modified |
|-----------|------------|-------------|:--:|
| Spotlight Card | reactbits.dev/animations/spotlight-card | src/components/ui/animated-card.tsx | Yes - adapted for zinc/blue theme, reduced-motion support |
| Animated List | reactbits.dev/animations/animated-list | src/components/layout/animated-list.tsx | Yes - simplified staggered entrance |
| Specular Button | reactbits.dev/animations/specular-button | src/components/ui/animated-button.tsx | Yes - adapted for shadcn/ui compat, added shimmer |
| Star Border | reactbits.dev/animations/star-border | src/components/ui/animated-border.tsx | Yes - simplified for login card only |

These components use the `motion` library (Framer Motion), already a project dependency.
No additional npm packages were installed for React Bits.

Original React Bits copyright and MIT license terms apply to the design concepts.
