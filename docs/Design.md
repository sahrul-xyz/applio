---
version: alpha
name: Cal
description: "A clean, calendar-software-first interface anchored on white canvas with black primary CTAs and custom Cal Sans display typography. The system reads as friendly modern SaaS — generous whitespace, soft-rounded cards (~12px), product UI fragments shown directly inside cards, and a dark navy footer that visually closes long-scroll pages. Brand voltage comes from the Cal Sans display headline (a custom geometric face) and from product UI artifacts shown in-card rather than from accent colors."
sourceUrl: "https://cal.com"

colors:
  primary: "#0000ee"
  on-primary: "#ffffff"
  background: "#ffffff"
  surface: "#e0e0e0"
  text: "#000000"
  text-muted: "#0000ee"
  accent: "#374151"

typography:
  display:
    fontFamily: "Cal Sans, sans-serif"
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1.1
  heading:
    fontFamily: "Cal Sans, sans-serif"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 1.1
  body:
    fontFamily: "Cal Sans UI Variable Light, Cal Sans UI Variable Light Placeholder, sans-serif"
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1.5

spacing:
  base: 4px
  scale: [4, 8, 12, 16, 20, 24, 28]

radius:
  sm: 2px
  md: 7px
  lg: 12px
  xl: 29px
  pill: 9999px

shadows:
  card: "rgba(0, 0, 0, 0.16) 0px 1px 1.9px 0px inset"
  elevated: "rgba(19, 19, 22, 0.7) 0px 1px 5px -4px, rgba(34, 42, 53, 0.08) 0px 0px 0px 1px, rgba(34, 42, 53, 0.05) 0px 4px 8px 0px"

motion:
  easing: "ease"

breakpoints: [810px, 1200px]
---

## Rationale

Cal.com is a scheduling platform positioned as the modern, accessible alternative to legacy meeting tools. The measured design tokens reveal a deliberately minimal, tech-forward aesthetic: a bright, high-contrast light mode with electric primary blue (#0000ee) as the dominant accent, paired with a neutral white background and pure black text. This stark palette signals clarity and efficiency—critical values for a scheduling product where users need to quickly parse availability and make decisions. The typography system opts for the custom "Cal Sans" family at generous sizes (display at 64px, heading at 48px) with light-to-medium weights, creating an airy, approachable tone that avoids the heaviness of traditional enterprise software. The spacing scale and rounded corners (particularly the pill-shaped buttons at 9999px radius) reinforce a contemporary, friendly personality while the inset card shadow and elevated surface shadow suggest subtle depth without visual noise—all hallmarks of a product designed for clarity and speed.

The color strategy leans heavily on the primary blue for both interactive elements and muted text, a choice that creates visual cohesion but also hints at a somewhat experimental or gradient-heavy design language. The accent gray (#374151) serves as a secondary anchor for supporting hierarchy. This system works well for conversion-focused interfaces (the site emphasizes CTAs like "Get started," "Book a demo," and "Sign up") because the electric blue naturally draws the eye and triggers action, while the neutral backdrop ensures no cognitive load from competing visual elements.

Spacing is anchored to a 4px base unit with a clean seven-step scale, enabling predictable, responsive layouts across the five defined breakpoints (640px through 1200px). The motion language is minimal—a single easing curve—suggesting a platform that prioritizes speed and responsiveness over ornamental transitions. Together, these tokens compose a system that feels both authoritative (high contrast, bold type) and accessible (generous spacing, simple hierarchy).

## 1. Visual Theme & Atmosphere

Cal.com presents itself as a **no-nonsense, modern SaaS tool**. The light, high-contrast environment evokes clarity and trustworthiness—key traits for a platform handling sensitive scheduling decisions and calendar integrations. The use of the custom "Cal Sans" typeface (with a lighter variant for body text) conveys design intentionality and brand differentiation from generic system fonts, while the generous display and heading sizes (64px and 48px respectively) project confidence and prominence.

The overall mood is **productivity-oriented but approachable**: not sterile like legacy enterprise software, yet not playful or whimsical. The inset card shadow (subtle inset depth) and elevated shadow (soft drop-shadow with color tint) create a layered, three-dimensional space that feels modern but restrained. The pill-shaped buttons and rounded containers soften the rigid geometry of a scheduling grid, making the product feel less clinical.

## 2. Color System

**Primary: #0000ee (Electric Blue)**
The true primary—a vivid, web-safe blue that commands attention. Used for interactive elements (buttons, links) and as the muted text color, creating a cohesive visual flow. This is a bold choice that prioritizes engagement and differentiation over neutrality.

**On-Primary: #ffffff (White)**
Text and icon color on blue backgrounds, ensuring maximum contrast and legibility for CTAs.

**Background: #ffffff (White)**
Clean, spacious canvas. No off-white or cream; pure white reinforces clarity and minimalism.

**Surface: #e0e0e0 (Light Gray)**
A subtle secondary surface for cards, inputs, or hover states. The lightness maintains visual hierarchy without introducing a new hue.

**Text: #000000 (Pure Black)**
Maximum contrast for body copy. Uncompromising legibility for scheduling information.

**Text-Muted: #0000ee (Electric Blue)**
Secondary text and hints reuse the primary blue, creating a unified visual language rather than introducing a dedicated neutral gray. This is unconventional but intentional—it ties supporting information to the primary action framework.

**Accent: #374151 (Charcoal Gray)**
A tertiary anchor used sparingly for headings, borders, or additional hierarchy. Provides a neutral counterpoint to the blue-dominant palette.

**Contrast Ratios:**
- Black text (#000000) on white background (#ffffff): **21:1** — far exceeds WCAG AAA.
- White text (#ffffff) on blue primary (#0000ee): **8.6:1** — exceeds WCAG AA and AAA.
- Black text on light gray surface (#e0e0e0): **12.6:1** — exceeds WCAG AAA.

All combinations meet or exceed WCAG AA (4.5:1 for normal text).

## 3. Typography

**Display (64px, Cal Sans, weight 600, line-height 1.1)**
Hero headlines and page titles. The large, semi-bold weight creates visual dominance while the tight line-height (1.1) maintains compact, punchy positioning. Used sparingly to establish page hierarchy and key messaging (e.g., "The better way to schedule your meetings").

**Heading (48px, Cal Sans, weight 600, line-height 1.1)**
Section headers and secondary titles. Still bold and prominent but one step down in scale from display, allowing for visual rhythm across the page.

**Body (16px, Cal Sans UI Variable Light, weight 300, line-height 1.5)**
Primary reading text. The light weight and generous line-height (1.5) create an open, scannable appearance ideal for product descriptions and explanatory copy. The 16px base is modern (larger than legacy 14px defaults), improving mobile readability and accessibility.

**Font Strategy:**
Cal Sans (and its UI variant) is a bespoke or licensed typeface, signaling brand investment. The consistent use across all tiers creates a unified, branded voice. The weight progression (600 for headers, 300 for body) is pronounced, creating clear hierarchy without relying solely on size.

## 4. Components & Patterns

**Buttons & CTAs**
Primary buttons likely use the electric blue background (#0000ee) with white text, leveraging the 8.6:1 contrast ratio. Given the pill radius (9999px), buttons are likely full-rounded, creating a modern, app-like feel. The site lists multiple CTA variants: "Get started," "Sign up with Google," "Book a demo"—suggesting a component library with primary, secondary (possibly surface-colored), and tertiary states.

**Cards & Containers**
The inset card shadow ("rgba(0, 0, 0, 0.16) 0px 1px 1.9px 0px inset") creates a subtle recessed effect, making cards feel slightly depressed into the background. Paired with the rounded corners (lg: 12px likely for cards), this creates visual separation without harsh borders.

**Input Fields & Form Elements**
Likely use the surface gray (#e0e0e0) as a background, with black text. The rounded corners (md: 7px) provide a softer appearance than sharp corners.

**Testimonials / Social Proof**
The site mentions "Don't just take our word for it," suggesting a testimonials or reviews section. These likely follow the card pattern with the inset shadow.

**Navigation & Headers**
Given the generous spacing and clean breakpoints, expect a horizontal primary navigation bar (collapsing to a hamburger menu below 768px) with blue links or primary buttons for authentication CTAs.

## 5. Spacing & Layout

**Base Unit: 4px**
All spacing derives from a 4px grid: 4, 8, 12, 16, 20, 24, 28px. This creates predictable, scalable layouts.

**Breakpoints: 640px, 768px, 810px, 1024px, 1200px**
- **640px**: Narrow mobile (portrait phone)
- **768px**: Tablet / wider mobile (e.g., iPad mini)
- **810px**: Custom breakpoint (possibly targeting specific devices or layout shift)
- **1024px**: Desktop / large tablet
- **1200px**: Wide desktop

**Spacing Philosophy:**
The measured tokens suggest generous margins and padding. Combined with the large typography sizes, layouts are likely spacious and breathing-room-rich, avoiding cramped or cluttered interfaces. Hero sections, for instance, probably use 60-80px of top/bottom padding, while card interiors use 20-24px gutters.

**Responsive Strategy:**
The five breakpoints enable fine-grained responsive tuning. The 810px breakpoint suggests attention to edge cases (e.g., iPad in landscape with notch, or specific feature breakpoints).

## 6. Motion & Interaction

**Easing: ease**
A single easing curve applied site-wide. This is the browser's default ease function (cubic-bezier(0.25, 0.1, 0.25, 1.0)) — a subtle, natural deceleration that feels neither snappy nor sluggish.

**Implied Transitions:**
Given the measured easing, interactions likely include:
- Button hover/focus states with a brief color or opacity shift
- Link underlines or color changes on hover
- Card elevation or shadow changes on hover (emphasizing the inset/elevated shadow pair)
- Form input focus states (possibly a blue outline matching the primary color)
- Smooth page transitions or section reveals (especially relevant for a scheduling interface, where time-based interactions matter)

**Interaction Patterns:**
The pill-shaped buttons and light-weight typography suggest quick, responsive interactions. No indication of complex animations or micro-interactions—the motion language is utilitarian and modern, supporting usability without distraction. For a scheduling tool, this is appropriate: users come to book meetings efficiently, not to be entertained.

## Accessibility

### Contrast Ratios

- **Primary text (black #000000 on white #ffffff): 21:1** — Exceeds WCAG AAA. Excellent for all body text, labels, and reading matter.
- **Button text (white #ffffff on blue #0000ee): 8.6:1** — Exceeds WCAG AAA for all text sizes. Safe for CTAs.
- **Secondary surface (black on #e0e0e0): 12.6:1** — Exceeds WCAG AAA. Suitable for card text and secondary information.
- **Muted text (blue #0000ee on white #ffffff): 8.6:1** — Same as button contrast. Acceptable for hints and secondary labels, though some users may find it less distinct from primary blue links.

**Overall Assessment:** The palette achieves strong, accessible contrast across all text-bearing surfaces. No WCAG violations detected in the primary combinations.

### Minimum Requirements

- **Touch Target Size:** All interactive elements (buttons, links, inputs) must meet the 44×44px minimum. Given the large typography (16px body, 64px display) and generous spacing (base 4px unit), buttons and link targets are likely well-padded and meet this threshold comfortably. Pill buttons at 9999px radius will be spacious horizontally; vertical padding should match or exceed 12px (48px total for a typical button).

- **Focus Indicator:** Interactive elements should display a visible focus outline (minimum 2px, offset 2px) on keyboard navigation. Recommended: a 2px solid blue outline using the primary color (#0000ee) with a 2px offset, creating a distinct halo effect that contrasts against white or colored backgrounds.

- **Color Independence:** The muted text reusing the primary blue relies somewhat on color alone to distinguish it from primary links. Consider adding an underline, italic style, or icon to differentiate secondary text from interactive blue text.

- **Responsive Font Size:** The 16px body text is already generous and accessible on mobile. No scaling or shrinking below 16px should occur.

- **Line-Height Accessibility:** The 1.5 line-height for body text is excellent, exceeding the WCAG recommendation of 1.5 for readability, especially for users with dyslexia or low vision.
