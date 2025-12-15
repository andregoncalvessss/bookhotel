# Design Guidelines: Hotel Booking Web Application

## Design Approach
**Reference-Based**: Drawing inspiration from luxury hotel booking platforms (Airbnb, Booking.com, Rosa Hotels reference) with emphasis on sophisticated hospitality aesthetics, high-quality imagery, and elegant simplicity.

## Core Design Principles
1. **Visual Luxury**: Photography-first design showcasing rooms and experiences
2. **Clarity & Trust**: Clean layouts that build confidence in booking decisions
3. **Breathing Room**: Generous spacing to convey premium positioning
4. **Effortless Navigation**: Intuitive flows from browsing to booking confirmation

## Typography System

**Font Families** (Google Fonts):
- Primary: 'Playfair Display' - Headings and hero statements (serif elegance)
- Secondary: 'Inter' - Body text, UI elements, forms (clean readability)

**Hierarchy**:
- Hero Headings: text-5xl to text-7xl, font-light to font-normal
- Section Headings: text-3xl to text-4xl, font-light
- Subsections: text-xl to text-2xl, font-medium
- Body: text-base to text-lg, font-normal
- UI Elements: text-sm to text-base, font-medium
- Captions: text-sm, font-light

## Layout System

**Spacing Primitives** (Tailwind):
Primary units: 4, 6, 8, 12, 16, 20, 24
- Tight spacing: p-4, gap-4 (cards, form fields)
- Standard spacing: p-8, gap-8 (sections, components)
- Generous spacing: p-16, py-20, py-24 (major sections)
- Extra spacing: py-32 (hero sections, feature showcases)

**Container Strategy**:
- Page containers: max-w-7xl mx-auto px-6 lg:px-8
- Content-focused sections: max-w-4xl mx-auto
- Full-bleed imagery: w-full with inner constrained content

## Component Library

### Navigation
- **Header**: Fixed/sticky position, backdrop-blur effect, logo left, navigation center, user actions right
- Height: h-20, semi-transparent background with blur
- Mobile: Hamburger menu with full-screen overlay navigation

### Hero Sections
- **Homepage Hero**: Full viewport (min-h-screen), large background image with subtle overlay
- Content: Centered heading + subheading + date/guest selector component
- Buttons on images: Backdrop-blur background (backdrop-blur-sm bg-white/20)

### Booking Engine Components
- **Date Selector**: Calendar grid with clear selected state, sold-out dates in contrasting treatment (not clickable)
- **Guest Selector**: Dropdown with increment/decrement controls for adults/children
- **Room Cards**: Large image (aspect-ratio-4/3), category badge, capacity icons, price prominent, availability status
- Layout: Grid format (grid-cols-1 md:grid-cols-2 lg:grid-cols-3) with gap-6

### Forms (Authentication, Profile, Booking)
- Input fields: Generous padding (p-4), border treatment, focused state emphasis
- Labels: Above inputs, text-sm font-medium, mb-2
- Buttons: Full-width on mobile, auto-width on desktop, p-4 px-8
- Form groups: space-y-6 for breathing room

### Dashboard Layouts
- **User Dashboard**: Card-based reservation list, clear status indicators, action buttons
- **Admin Dashboard**: Sidebar navigation (w-64), main content area with stats cards
- Stats Cards: Grid layout (grid-cols-1 md:grid-cols-2 lg:grid-cols-4), p-6, key metrics
- Tables: Striped rows, generous cell padding (p-4), responsive overflow-x-auto wrapper

### News Feed
- **Article Cards**: Featured image (aspect-ratio-16/9), title, excerpt, date, read-more link
- Layout: Grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3) or masonry for variety
- Spacing: gap-8 between cards, p-6 card padding

### Admin Reservation Calendar
- **Calendar View**: Month grid with reservation blocks, hover states showing details
- **List View**: Sortable table with filters, search functionality
- Toggle between views with segmented control

### Analytics Graphs
- **Occupancy Charts**: Bar/line charts showing monthly data
- Container: p-8 cards, min-height for readability
- Legend and labels clearly visible, responsive sizing

### Footer
- Multi-column layout (grid-cols-1 md:grid-cols-4)
- Sections: About, Quick Links, Contact Info, Newsletter signup
- Social icons, trust indicators
- Padding: py-16 with border-top separator

## Images

### Hero Images
- **Homepage**: Large luxury hotel exterior or stunning room view (full viewport background)
- **Booking Page**: Subtle background or no hero, focus on functionality

### Room Photography
- High-quality professional photography for all room cards
- Consistent aspect ratios (4:3 for cards, 16:9 for detail views)
- Multiple images per room in detail view (gallery slider)

### News Articles
- Featured image required for each article
- Landscape orientation (16:9), professional quality

### Additional Imagery
- About/Welcome section: Hotel ambiance shots
- Amenities showcase: Icon-image combinations
- Location/Contact: Map integration or exterior shots

## Icons
**Library**: Heroicons (via CDN)
- Navigation: menu, close, user, calendar
- Booking: users (capacity), calendar (dates), check (confirmation)
- Admin: chart-bar, table-cells, cog, plus, pencil, trash
- Size variants: w-5 h-5 (UI), w-6 h-6 (prominent), w-8 h-8 (feature icons)

## Responsive Behavior
- **Mobile-First**: Stack columns, full-width cards, collapsible navigation
- **Tablet**: 2-column grids, sidebar navigation visible
- **Desktop**: 3-4 column grids, persistent sidebar, expanded spacing
- Breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)

## Animation Strategy
**Minimal, purposeful animations**:
- Hover states: Subtle scale or shadow changes (transition-all duration-200)
- Page transitions: Fade-in for content loading
- Calendar interactions: Smooth date selection feedback
- NO complex scroll-triggered animations or parallax effects

## Accessibility
- Clear focus states on all interactive elements (ring-2 ring-offset-2)
- Sufficient contrast for text readability
- Keyboard navigation support throughout booking flow
- ARIA labels for icon-only buttons
- Form validation with clear error messaging (text-red-600, border-red-500)