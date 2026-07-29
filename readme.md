# Smart Finance & Workforce Tracker

Workforce management and finance tracking system for multi-service organizations such as hotels, catering, and event management companies.

[![Next.js](https://img.shields.io/badge/Next.js-14.2.3-black)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)](https://supabase.com/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-blue)](https://tailwindcss.com/)
[![Shadcn/UI](https://img.shields.io/badge/Shadcn-UI-purple)](https://ui.shadcn.com/)

## Overview

The Smart Finance & Workforce Tracker helps organizations coordinate staff and track wages across multiple events and services from a single dashboard, replacing manual coordination through chat groups and spreadsheets.

## Problem Solved

- Eliminates manual coordination and chat-based event assignments
- Replaces error-prone spreadsheet wage calculations
- Provides real-time visibility for management decisions
- Reduces payment disputes with transparent wage breakdowns

## Features

### Authentication & Role Management
- Admin role: create events, view responses, assign staff, manage wages
- Team Leader role: respond to events, track assignments, view earnings
- Email-based authentication with demo accounts

### Event Management
- Event creation with title, client, date/time, location, and staff requirements
- Real-time responses from team leaders on availability and staff count
- Admin review and assignment of staff to events
- Status tracking through Open, Assigned, Completed, and Paid stages

### Dashboards
- Admin dashboard: events overview, financial metrics, assignment tracking
- Team Leader dashboard: available events, assignments, earnings breakdown
- Analytics on revenue vs wages, completion rates, and productivity

### Database
- Core schema in `database_setup.sql`
- Separate migration files for each feature

## Technology Stack

### Frontend
- Framework: Next.js 14 with App Router
- Styling: Tailwind CSS with shadcn/ui components
- State management: React hooks with local storage
- Icons: Lucide React

### Backend
- API routes: Next.js 14 with TypeScript
- Database: Supabase (PostgreSQL) with Row Level Security
- Data access: Supabase client directly, no additional ORM
- Authentication: Custom role-based implementation

### Infrastructure
- Database: Supabase PostgreSQL with real-time subscriptions
- Hosting: Vercel or any Node.js host
- Storage: Supabase Storage for future file uploads
- Monitoring: Built-in Supabase analytics
