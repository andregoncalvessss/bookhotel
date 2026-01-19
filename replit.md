# BookHotel - Hotel Booking Application

## Overview
BookHotel is a comprehensive hotel booking web application built with React, Node.js/Express, and PostgreSQL (via Supabase). The application features user authentication, room browsing with availability filtering, booking management, and an admin backoffice for hotel management.

**Brand**: BookHotel  
**Language**: Portuguese (PT-PT)  
**Tech Stack**: React + Vite, Node.js/Express, Supabase (PostgreSQL + Auth), Drizzle ORM, TanStack Query

## Current State
The application is in MVP state with:
- Full Supabase Auth integration (login, register, logout, session persistence)
- Password reset and email change flows with custom email templates
- Public pages using real API data (Home, Rooms, News, Booking)
- Backend API routes for all CRUD operations
- Database seeded with initial data (rooms, categories, seasons, prices, news)
- Admin pages exist but still use mock data (to be connected in future iteration)

## Project Architecture

### Frontend (`client/src/`)
- **Pages**: Located in `client/src/pages/`
  - Public: Home, Rooms, News, Booking, Auth (Login/Register), ForgotPassword, ResetPassword, AuthCallback
  - User: Dashboard (reservations history), Profile
  - Admin: AdminDashboard, AdminRooms, AdminSeasons, AdminPrices, AdminReservations, AdminNews, AdminStats
- **Components**: `client/src/components/` - Shadcn UI components plus custom components
- **Auth Context**: `client/src/contexts/AuthContext.tsx` - Supabase Auth wrapper
- **Supabase Client**: `client/src/lib/supabase.ts`
- **API Client**: `client/src/lib/queryClient.ts` - TanStack Query + fetch wrapper

### Backend (`server/`)
- **Routes**: `server/routes.ts` - All API endpoints
- **Storage**: `server/storage.ts` - Database operations interface
- **Database**: `server/db.ts` - Drizzle ORM setup with Supabase PostgreSQL

### Shared (`shared/`)
- **Schema**: `shared/schema.ts` - Database schema, Zod validation, types

## Database Schema

### Categories (room_categories)
- id: varchar (primary key: 'basic', 'premium', 'ultra')
- name: text
- description: text

### Rooms
- id: serial (primary key)
- categoryId: varchar (FK to categories)
- name, description: text
- capacityAdults, capacityKids: integer
- imageUrl: text
- amenities: text array
- isActive: boolean

### Seasons
- id: serial (primary key)
- name: text
- startDate, endDate: date
- isActive: boolean

### Prices
- id: serial (primary key)
- categoryId: varchar (FK to categories)
- seasonId: integer (FK to seasons)
- pricePerNight: decimal (preço dias de semana)
- weekendPricePerNight: decimal (nullable - preço Sáb/Dom, usa pricePerNight se vazio)

### Room Numbers (room_numbers)
- id: serial (primary key)
- roomId: integer (FK to rooms) - the room type this number belongs to
- number: varchar - the physical room number (e.g., "101", "202")
- floor: integer (optional) - the floor number
- isActive: boolean

### Reservations
- id: serial (primary key)
- roomId: integer (FK to rooms)
- roomNumberId: integer (FK to room_numbers, optional) - the specific physical room assigned
- userId: text (Supabase Auth user ID)
- checkIn, checkOut: date
- adults, children: integer
- totalPrice: decimal
- status: varchar ('pending', 'confirmed', 'cancelled', 'completed')
- guestName, guestEmail, guestPhone: text
- specialRequests: text

### User Profiles
- id: text (Supabase Auth user ID)
- fullName: text
- phone: text (format: "+351 912345678")
- email: text
- address: text (street/rua)
- city: text
- postalCode: text (country-specific format)
- country: text (ISO 2-letter code, e.g., "PT")

### News
- id: serial (primary key)
- title, content, excerpt: text
- imageUrl: text
- isPublished: boolean
- publishedAt, createdAt: timestamp

## API Endpoints

### Public
- GET `/api/rooms` - List rooms with optional filters (checkIn, checkOut, adults, children)
- GET `/api/rooms/:id` - Get single room
- GET `/api/seasons` - List seasons
- GET `/api/prices` - List prices
- POST `/api/prices/daily-breakdown` - Get daily price breakdown for category/dates (returns array of daily prices with weekend detection)
- GET `/api/news` - List published news
- GET `/api/news/:id` - Get single news article

### Authenticated
- GET `/api/reservations` - Get user's reservations
- POST `/api/reservations` - Create reservation (validates no overlap)
- PATCH `/api/reservations/:id` - Update reservation status
- DELETE `/api/reservations/:id` - Cancel reservation

### Admin (not yet connected to frontend)
- PUT `/api/rooms/:id` - Update room
- POST `/api/rooms` - Create room
- PUT `/api/seasons/:id` - Update season
- POST `/api/seasons` - Create season
- PUT `/api/prices/:categoryId/:seasonId` - Update price

## User Preferences & Notes
- UI is entirely in Portuguese (PT-PT)
- Design: Clean, modern hotel aesthetic with Playfair Display + Inter fonts
- Admin sets fixed "Price Per Night" per room category per season (no dynamic pricing)
- BookingWidget removed from Hero, only appears on Booking page

## Recent Changes
- January 2026: Twilio WhatsApp and SendGrid Email notifications
  - Integration with Twilio for WhatsApp notifications (new reservations, status updates)
  - Integration with SendGrid for transactional emails (reservation confirmations, status changes)
  - server/notifications.ts: Centralized notification service module
  - Notifications sent automatically when reservations are created or status changes
  - Beautiful HTML email templates with BookHotel branding in Portuguese
  - WhatsApp notifications with emojis and rich formatting
  - Note: WhatsApp sandbox requires user to send "join <code>" to activate
  - Note: SendGrid free trial = 100 emails/day for 60 days, then requires paid plan (~$20/month)
- January 2026: Booking wizard simplified to 3 steps with collapsible sections
  - Step 1: Datas (dates and guests selection)
  - Step 2: Quarto (room selection)
  - Step 3: Confirmar (all-in-one confirmation with collapsible sections)
  - Collapsible sections using Radix UI Collapsible:
    1. Quarto Selecionado (room summary with image) - defaultOpen
    2. Detalhes da Estadia (check-in/out dates, guests) - defaultOpen
    3. Dados do Hóspede (guest data FORM with name, email, phone, notes) - defaultOpen
    4. Morada (optional address fields) - collapsed by default
    5. Preços por Noite (daily price calendar) - defaultOpen
  - Validation on confirm: required name, valid email, postal code format if provided
  - Navigation between steps with back buttons and data persistence
- January 2026: Weekend pricing and daily price calendar
  - Added weekend_price_per_night column to prices table (Sat/Sun rates)
  - AdminPrices: Dual columns for weekday and weekend pricing per season/category
  - Booking step 4: Daily price calendar showing price per night with weekend highlighting
  - API endpoint POST /api/prices/daily-breakdown for fetching daily prices
  - Auto-migration script in db.ts ensures schema compatibility with Supabase
- January 2026: Specific room number management system
  - Created room_numbers table for physical room numbers (101, 102, etc.)
  - Added roomNumberId to reservations for specific room assignment
  - AdminRooms: Dialog to manage room numbers per room type (add/remove with floor info)
  - AdminReservations: Smart room number selector that validates availability based on dates
  - Availability logic excludes completed/cancelled reservations from occupancy checks
- January 2026: Pagination system implemented across all pages
  - Reusable Pagination component with accessibility (aria-labels in PT)
  - Public pages: Rooms, News (6 items/page); Booking step 2 (6 rooms/page)
  - Admin pages: AdminReservations (10 items/page with search filter reset)
  - Dashboard: Próximas Reservas (4 items/page with compact pagination)
  - Home shows 3 featured items with links to full paginated pages
- January 2025: Password reset and email change flows
  - Added ForgotPassword page (/esqueci-password) to request password reset email
  - Added ResetPassword page (/redefinir-password) to set new password
  - Added AuthCallback page (/auth/callback) to process Supabase tokens
  - Created custom HTML email templates for Supabase (docs/supabase-email-templates.md)
  - Updated AuthContext with requestPasswordReset and improved updateEmail functions
- January 2025: Structured address fields in Profile and Booking pages
  - Split single address field into street, city, postal code, country
  - Added country dropdown with 195+ countries in Portuguese
  - Country-specific postal code validation with real-time error messages
  - Auto-fill phone and address from user profile in booking form
  - Checkboxes to save phone/address to profile after booking
- December 2024: Initial Supabase Auth integration
- Connected public pages to real API data
- Seeded database with initial rooms, categories, seasons, prices, and news

## Supabase Email Templates Configuration
See `docs/supabase-email-templates.md` for:
- Custom HTML email templates with BookHotel branding
- Redirect URL configuration instructions
- Email template setup for: Confirm signup, Reset password, Change email, Magic link, Invite user

## Running the Project
- `npm run dev` - Start development server (Express + Vite)
- Server runs on port 5000

## Environment Variables
Required secrets:
- VITE_SUPABASE_URL - Supabase project URL
- VITE_SUPABASE_ANON_KEY - Supabase anonymous key
- SUPABASE_DATABASE_URL - Supabase PostgreSQL connection string
- SESSION_SECRET - Session encryption key

Note: This project uses only Supabase for database and authentication. No Replit database is used.
