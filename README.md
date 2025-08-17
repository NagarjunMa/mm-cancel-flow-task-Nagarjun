# Subscription Cancellation Flow

A multi-step cancellation flow with A/B testing capabilities built with Next.js, React, and Supabase.

## Features

- **Multi-step cancellation flow** with conditional routing
- **A/B testing** for users still looking for jobs (50/50 split)
- **Variant A**: Downsell offer → Job listings
- **Variant B**: Feedback form → Cancellation reason collection
- **Database integration** with Supabase
- **Local storage persistence** for user selections
- **Responsive design** with Tailwind CSS

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Setup
```bash
npm run db:setup
```

### 3. Development Environment
For development purposes, you may need to temporarily disable Row Level Security (RLS) policies that require authentication:

```bash
# Run this in your Supabase SQL editor
psql -f dev-setup.sql
```

**⚠️ WARNING**: The `dev-setup.sql` script disables RLS for development. NEVER use this in production!

### 4. Environment Variables
Create a `.env.local` file with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Run Development Server
```bash
npm run dev
```

## Development Notes

### RLS Policies
The application uses Row Level Security policies that require user authentication. For development without authentication:

1. **Option 1**: Disable RLS temporarily using `dev-setup.sql`
2. **Option 2**: Set up proper authentication with Supabase Auth
3. **Option 3**: Modify RLS policies to allow anonymous access for development

### A/B Testing
- Users who select "Not yet - I'm still looking" in Step 1 are assigned a variant
- Variant assignment is deterministic and persisted in the database
- Each user gets the same variant on subsequent visits

## Production Considerations

Before deploying to production:
1. **Enable RLS** on all tables
2. **Set up proper authentication** with Supabase Auth
3. **Review and restrict RLS policies** to only allow authorized access
4. **Remove development-only code** and error handling
5. **Set up proper environment variables** for production Supabase instance

## File Structure

```
src/
├── app/
│   ├── page.tsx                 # Main page with user profile
│   └── layout.tsx               # App layout
├── components/
│   └── CancellationFlow.tsx     # Main cancellation flow component
└── lib/
    ├── database.ts              # Database interaction functions
    ├── supabase-client.ts       # Supabase client configuration
    └── types.ts                 # TypeScript type definitions
```
