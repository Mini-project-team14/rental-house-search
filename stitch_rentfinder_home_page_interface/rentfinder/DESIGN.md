---
name: RentFinder
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#45464d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#006a61'
  on-secondary: '#ffffff'
  secondary-container: '#86f2e4'
  on-secondary-container: '#006f66'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#111c2d'
  on-tertiary-container: '#79849a'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#89f5e7'
  secondary-fixed-dim: '#6bd8cb'
  on-secondary-fixed: '#00201d'
  on-secondary-fixed-variant: '#005049'
  tertiary-fixed: '#d8e3fb'
  tertiary-fixed-dim: '#bcc7de'
  on-tertiary-fixed: '#111c2d'
  on-tertiary-fixed-variant: '#3c475a'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-hero:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.025em
  display-hero-mobile:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  price-badge:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an architectural, confidence-inspiring environment tailored for urban property discovery and residential tenancy. Merging strict modern minimalism with refined corporate clarity, the visual language avoids frivolous ornament in favor of data legibility, structural balance, and seamless spatial orientation. 

The aesthetic centers on precision and understated sophistication: crisp alpine whites, deep slate navy foundations, surgical teal accents, and warm off-white utility surfaces. The interface evokes trust, operational efficiency, and calm reassurance—countering the chaos often associated with property hunting. Information hierarchy favors scan-friendly metrics, structured property specifications, and clear transaction signals.

## Colors

The palette balances deep naval structure with high-visibility kinetic highlights:

- **Primary (`#0F172A`)**: Slate Navy 900. Anchors key interactive drivers, primary typography, high-priority icons, and major page headers.
- **Secondary (`#0D9488`)**: Deep Teal 600. Reserved for actionable conversions, active filter toggles, verified badges, interactive map pins, and directional highlights. Transitions to `#14B8A6` (Teal 500) on active hover states.
- **Tertiary (`#1E293B`)**: Slate Navy 800. Applied to secondary headings, structural table bars, modal headers, and dense meta panels.
- **Neutrals & Surfaces**:
  - Base Canvas: `#FFFFFF` pure white for maximum spatial contrast.
  - Surface Muted: `#F8FAFC` (Slate 50) for background sections, alternating list rows, and recessed input wells.
  - Surface Subdued: `#F1F5F9` (Slate 100) for card borders, dividers, chip backgrounds, and disabled control states.
  - Text Muted: `#64748B` (Slate 500) for tertiary descriptors, micro-copy, unit metrics, and helper captions.
  - Text Regular: `#334155` (Slate 700) for long-form property descriptions and readable body content.

## Typography

The typographic hierarchy uses Inter across all viewports to deliver absolute geometric balance, high tabular numeric legibility, and uniform rendering.

- **Tabular Numerics**: Rental rates, metric surface areas (sq.ft.), deposit values, and Indian Rupee (₹) amounts must apply `font-feature-settings: "tnum" 1` to ensure aligned numeric comparisons across property tables and summary cards.
- **Rhythm & Line Length**: Long-form property overviews and neighborhood reviews must cap at 68 characters per line using `body-md`.
- **Price Hierarchy**: Property prices use `price-badge` or `headline-md` paired with a lighter unit indicator (`/month` rendered in `label-sm` with slate neutral styling).

## Layout & Spacing

The layout operates on an 8-point baseline grid within a fluid-responsive responsive frame.

- **Desktop (1280px+)**: 12-column layout with `2rem` outer margins and `1.5rem` gutters. Maximum layout container bound to `1440px`. Split-screen views (Map on right, listings on left) lock at 55% listing stream and 45% sticky viewport map.
- **Tablet (768px - 1023px)**: 8-column layout with `1.5rem` outer margins and `1rem` gutters. Map transitions to a persistent sticky toggle sheet or docked modal.
- **Mobile (Below 768px)**: 4-column layout with `1rem` margins and `1rem` gutters. Horizontal scrolling overflow is strictly restricted to tag chips, amenities carousels, and visual gallery rails.

## Elevation & Depth

Elevation employs subtle, diffuse ambient shadowing layered on precise 1px structural borders rather than heavy blur artifacts:

- **Level 0 (Flat Surface)**: Border `1px solid #F1F5F9`, no shadow. Used for passive containers, nested feature sections, and data tables.
- **Level 1 (Card & Module Resting)**: `box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04);` bounded by `border: 1px solid #F1F5F9`. Applied to property cards and horizontal search filters.
- **Level 2 (Hover & Active Elevation)**: `box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.06), 0 8px 10px -6px rgba(15, 23, 42, 0.04);` with a border transition to `#E2E8F0`. Provides an elevated focus state for cards and floating map control buttons.
- **Level 3 (Overlays & Dialogs)**: `box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 10px 10px -5px rgba(15, 23, 42, 0.04);` applied over a backdrop blur overlay (`backdrop-filter: blur(4px); background: rgba(15, 23, 42, 0.4)`).

## Shapes

The design system uses a deliberate hierarchy of corner curvature to distinguish cards from interactive utility controls:

- **Large Modules (`rounded-2xl` / 1.5rem)**: Root property detail containers, search hero panels, and modal shells.
- **Standard Modules (`rounded-xl` / 1rem)**: Property search result cards, lead capture drawers, floor plan preview units, and gallery viewframes.
- **Interactive Controls (`rounded-lg` / 0.5rem)**: Text inputs, dropdown menus, button assemblies, filter drawers, and amenity chips.
- **Status & Metric Pills (`rounded-full`)**: Availability tags, "Verified" badges, pricing labels, and map pin icons.

## Components

### Buttons
- **Primary**: Background `#0F172A`, text `#FFFFFF`, border `none`, corner radius `0.5rem`, padding `0.75rem 1.5rem`. Hover switches to `#1E293B`.
- **Accent/Action**: Background `#0D9488`, text `#FFFFFF`, corner radius `0.5rem`. Used for "Schedule Tour" or "Book Now". Hover shifts to `#14B8A6`.
- **Secondary/Outline**: Background `#FFFFFF`, text `#0F172A`, border `1px solid #E2E8F0`. Hover shifts background to `#F8FAFC`.
- **Tertiary/Ghost**: Background `transparent`, text `#64748B`. Hover text shifts to `#0F172A` with `#F1F5F9` background.

### Input Fields & Search Bars
- **Base Style**: Background `#FFFFFF`, border `1px solid #E2E8F0`, padding `0.75rem 1rem`, typography `body-md`, radius `0.5rem`.
- **Focus State**: Border color `#0D9488`, outline `2px solid rgba(13, 148, 136, 0.15)`.
- **Inline Filter Units**: Compact inputs with prepended slate icons (`#64748B`), clear buttons, and trailing unit micro-text (`BHK`, `Sq Ft`).

### Chips & Badges
- **Filter Chips**: Background `#F8FAFC`, border `1px solid #E2E8F0`, text `#334155`, font `label-md`. When selected: Background `#0F172A`, text `#FFFFFF`, border `1px solid #0F172A`.
- **Rupee Price Badges**: Background `#F0FDFA` (Teal 50), text `#0D9488`, border `1px solid #CCFBF1`, font `price-badge`, padding `0.25rem 0.625rem`, radius `rounded-full`. Always format with standardized glyphs: `₹24,500/mo`.
- **Verification Badges**: Solid `#0D9488` check icon with accompanying neutral text `#0F172A` set in `label-sm`.

### Property Cards
- **Structure**: Outer wrap uses `rounded-xl`, background `#FFFFFF`, border `1px solid #F1F5F9`, level 1 elevation.
- **Media Area**: Aspect ratio 16:10, radius `0.75rem 0.75rem 0 0` with an overlay containing an image counter pill and favorite heart button on the top-right.
- **Content Block**: Internal padding `1.25rem`. Top tier contains pricing badge and configuration tag (`3 BHK Apartment`). Second tier holds building name in `headline-sm` and locality in `body-sm`. Bottom bar features clean dividers segmenting carpet area, furnishing status, and possession date.

### Checkboxes & Radios
- **Checkboxes**: 20px x 20px box, `rounded` (4px), border `1.5px solid #CBD5E1`. Checked state changes background to `#0D9488` with white glyph check.
- **Radios**: 20px circular outer ring, `#CBD5E1`. Active state: `#0D9488` border with a centered 10px `#0D9488` solid pip.