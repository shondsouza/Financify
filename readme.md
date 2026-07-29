# Financify - Smart Finance & Workforce Tracker

<div align="center">
  <img width="1889" height="1104" alt="Smart Finance & Workforce Tracker dashboard preview" src="https://github.com/user-attachments/assets/fcca5528-4466-42f3-8f8f-54b19c53e733"/>
</div>

<h1 align="center">
  Coordinate Staff. Track Wages. See Everything.
</h1>

<p align="center">
  <strong>A workforce management and finance tracking platform for multi-service organizations such as hotels, catering, and event management companies.</strong>
</p>

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-%233178C6.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Shadcn/UI](https://img.shields.io/badge/Shadcn-UI-000000?style=for-the-badge&logo=shadcnui&logoColor=white)](https://ui.shadcn.com/)

</div>

## Overview

The Smart Finance & Workforce Tracker helps organizations coordinate staff and track wages across multiple events and services from a single dashboard, replacing manual coordination through chat groups and spreadsheets.

### Problem Solved
- Eliminates manual coordination and chat-based event assignments
- Replaces error-prone spreadsheet wage calculations
- Provides real-time visibility for management decisions
- Reduces payment disputes with transparent wage breakdowns

## Features

### Authentication & Role Management
- **Admin role**: create events, view responses, assign staff, manage wages
- **Team Leader role**: respond to events, track assignments, view earnings
- Email-based authentication with demo accounts

### Event Management
- Event creation with title, client, date/time, location, and staff requirements
- Real-time responses from team leaders on availability and staff count
- Admin review and assignment of staff to events
- Status tracking through Open, Assigned, Completed, and Paid stages

### Dashboards
- **Admin dashboard**: events overview, financial metrics, assignment tracking
- **Team Leader dashboard**: available events, assignments, earnings breakdown
- Analytics on revenue vs wages, completion rates, and productivity

### Documentation
- Feature guides for chat, PDF generation, user management, and time tracking
- Setup and installation guides
- Troubleshooting reference
  
## Tech Stack

### Frontend
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS with shadcn/ui components
- **State management**: React hooks with local storage
- **Icons**: Lucide React

### Backend
- **API routes**: Next.js 14 with TypeScript
- **Database**: Supabase (PostgreSQL) with Row Level Security
- **Data access**: Supabase client directly, no additional ORM
- **Authentication**: Custom role-based implementation

### Infrastructure
- **Database**: Supabase PostgreSQL with real-time subscriptions
- **Hosting**: Vercel or any Node.js host
- **Storage**: Supabase Storage for future file uploads
- **Monitoring**: Built-in Supabase analytics

## Contributors
<a href="https://github.com/shondsouza">
  <img src="https://images.weserv.nl/?url=github.com/shondsouza.png&h=100&w=100&fit=cover&mask=circle&maxage=7d" width="100" alt="Shon Dsouza"/>
</a>
<a href="https://github.com/homieshetty">
  <img src="https://images.weserv.nl/?url=github.com/homieshetty.png&h=100&w=100&fit=cover&mask=circle&maxage=7d" width="100" alt="Harshith"/>
</a>
<a href="https://github.com/likhith293">
  <img src="https://images.weserv.nl/?url=github.com/likhith293.png&h=100&w=100&fit=cover&mask=circle&maxage=7d" width="100" alt="Likhith"/>
</a>
