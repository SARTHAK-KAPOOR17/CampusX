# CampusX Design System & Marketplace Guidelines

CampusX is an AI-powered student-to-student university marketplace built on high trust, safety, and peer-to-peer simplicity.

This design document establishes the standard patterns, tokens, and UX guidelines distilled from industry-leading marketplaces.

---

## 1. Proven Design Foundations

CampusX synthesizes the strongest peer-to-peer e-commerce patterns:

### 🇮🇳 OLX India (Peer-to-Peer Classifieds Reference)
- **Header & Navigation**: Sticky header featuring a high-visibility search bar and campus selector, with a category strip immediately beneath.
- **Listing Cards**: Image-forward listing cards with bold price first, concise 2-line title, item condition chip, and relative time of posting ("2 days ago").
- **Calls to Action**: Prominent `+ SELL` pill button in the desktop header and raised centre action in the mobile tab bar.
- **Mobile Experience**: Fixed 5-tab bottom navigation (Home, Search, Sell, Wishlist, Profile).

### 🛒 Flipkart (Structured Filters & High Contrast)
- **Surfaces**: Crisp white surfaces in light mode with a vibrant brand blue accent (`#2563eb`).
- **Discovery**: Horizontal category icon row at the top for instant visual browsing.
- **Refinement**: Left filter sidebar featuring collapsible accordion sections (Category, Price range slider + min/max inputs, Condition, Availability, Verified Sellers).
- **Sorting**: Active filter chip bar with "Clear all" action and responsive sort dropdown above results.

### 📦 Amazon (Information Density & Trust Cues)
- **Product Detail Layout**: Dense, structured two-column layout: media gallery on the left (thumbnails + zoom modal) and sticky "buy box" on the right.
- **Breadcrumbs**: Hierarchical navigation (`Marketplace > Category > Product Title`).
- **Campus Trust**: Prominent student verification badge, campus safety tips, and clear inspection instructions before payment.

### ✨ Etsy (Warmth & Micro-Interactions)
- **Card Aesthetics**: Soft rounded corners (12px), generous whitespace, and responsive aspect ratios.
- **Wishlist Heart**: Top-right corner heart toggle with elastic scale pop and instant optimistic fill transition.
- **Empty States**: Friendly, humanized empty states with clear calls to action.

### 👕 Vinted & Depop (Student Trust & Social Commerce)
- **Seller Transparency**: Dedicated seller card featuring avatar, student verification status, academic branch/year, and rating indicators.
- **Mobile Grid**: Clean 2-column grid layout on mobile screens with zero horizontal overflow.

---

## 2. Core Design Rules

1. **Dual Theme Equality**: Light theme is the default experience; dark theme is fully polished with high contrast and zero eye fatigue. Contrast ratios meet WCAG AA standards in both modes.
2. **Layout Constraint**: Maximum content width of `1280px` (`max-w-7xl`) centered with responsive gutter padding (`px-4 sm:px-6 lg:px-8`).
3. **8px Spacing Grid**: All layout paddings, margins, and gaps adhere to multiples of 4px/8px (`gap-2`, `gap-4`, `gap-6`, `gap-8`).
4. **Color Hierarchy**:
   - **Primary Brand**: Blue / Indigo (`rgb(37 99 235)` / `#2563eb`) for interactive controls, focus rings, and active states.
   - **Price & Success**: Emerald / Green (`rgb(16 185 129)` / `#10b981`) for prices, verified badges, and positive alerts.
   - **Favorite / Wishlist**: Rose (`rgb(244 63 94)` / `#f43f5e`) for wishlisted heart fills.
   - **Neutrals**: Slate family tokens mapped to semantic background, surface, surface-raised, and border variables.
   - **No Neon / Heavy Gradients**: Clean, solid, accessible surfaces.
5. **Border Radii**:
   - Listing Cards & Modals: `12px` (`rounded-xl` / `rounded-2xl`).
   - Buttons, Form Inputs & Selects: `10px` (`rounded-lg`).
   - Tags, Status Badges & Action Pills: Full radius (`rounded-full`).
6. **Depth & Elevation**:
   - Light Mode: Soft layered drop shadows (`shadow-sm`, `shadow-md`, `shadow-lg`) with subtle borders.
   - Dark Mode: Subtle border outlines (`border-slate-800`, `border-slate-700`) with deep background surfaces.

---

## 3. Typography Hierarchy

- **Font Family**: Inter (self-hosted via `@fontsource/inter`, zero external CDN dependencies).
- **Type Scale**:
  - `Display`: 36px–44px / font-black / tracking-tight (Hero headlines)
  - `Heading 1`: 28px–32px / font-extrabold
  - `Heading 2`: 20px–24px / font-bold
  - `Heading 3`: 16px–18px / font-semibold
  - `Body`: 14px–15px / font-normal / leading-relaxed
  - `Small`: 12px–13px / font-medium
  - `Caption / Meta`: 11px–12px / font-normal / text-muted
- **Numbers & Currency**: `font-variant-numeric: tabular-nums` for aligned pricing and counters. Indian numbering format (`₹2,500`, `₹1,25,000`).

---

## 4. Design Tokens (CSS Variables)

```css
:root {
  --cx-bg: 248 250 252;             /* slate-50 */
  --cx-surface: 255 255 255;        /* white */
  --cx-surface-raised: 241 245 249; /* slate-100 */
  --cx-border: 226 232 240;         /* slate-200 */
  --cx-border-subtle: 241 245 249;  /* slate-100 */
  --cx-text: 15 23 42;              /* slate-900 */
  --cx-text-muted: 100 116 139;     /* slate-500 */
  --cx-primary: 37 99 235;          /* blue-600 */
  --cx-primary-hover: 29 78 216;    /* blue-700 */
  --cx-primary-contrast: 255 255 255;
  --cx-accent-success: 16 185 129;  /* emerald-500 */
  --cx-accent-danger: 239 68 68;    /* rose-500 */
  --cx-accent-warning: 245 158 11;  /* amber-500 */
  --cx-ring: 59 130 246;            /* blue-500 */
}

.dark {
  --cx-bg: 15 23 42;                /* slate-900 */
  --cx-surface: 30 41 59;           /* slate-800 */
  --cx-surface-raised: 51 65 85;    /* slate-700 */
  --cx-border: 51 65 85;            /* slate-700 */
  --cx-border-subtle: 30 41 59;     /* slate-800 */
  --cx-text: 248 250 252;           /* slate-50 */
  --cx-text-muted: 148 163 184;     /* slate-400 */
  --cx-primary: 59 130 246;         /* blue-500 */
  --cx-primary-hover: 37 99 235;    /* blue-600 */
  --cx-primary-contrast: 255 255 255;
  --cx-accent-success: 52 211 153;  /* emerald-400 */
  --cx-accent-danger: 244 63 94;    /* rose-500 */
  --cx-accent-warning: 251 191 36;  /* amber-400 */
  --cx-ring: 96 165 250;            /* blue-400 */
}
```

---

## 5. Component Library Standard

All components reside in `client/src/components/ui/`:
- **Button**: variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), sizes (`sm`, `md`, `lg`), `isLoading` spinner state, accessible focus rings.
- **Input & Select**: consistent 10px radius, floating / top labels, validation states, clear focus ring.
- **Card**: surface card with standard padding, border, and elevation.
- **Price**: Indian Rupee symbol (`₹`) with locale-formatted string (`en-IN`), tabular figures.
- **Badge / Chip**: rounded status chips (e.g. `New`, `Like New`, `Reserved`, `Verified`).
- **Modal & Drawer**: Framer Motion animated overlay with Escape key, click-outside handling, and body scroll lock.
- **Tabs**: Smooth active indicator using `layoutId`.
- **EmptyState**: Clean typographic illustration and direct call-to-action button.
- **Skeleton**: Pure CSS shimmer with aspect ratio reservations to prevent layout shifts.
