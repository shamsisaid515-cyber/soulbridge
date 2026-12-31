<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# SoulBridge

SoulBridge is a peer-support preview with anonymous profiles, peer matching, realtime chat, and an optional AI reflection guide. It is not therapy, medical care, or an emergency service. Avoid entering sensitive personal information.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project. Anonymous sign-ins must be enabled in Supabase Auth settings.
4. Set `GEMINI_API_KEY` if you want to use AI support. Keep it server-side; never prefix it with `VITE_`.
5. Run `npm run dev`.

## Deploy to Vercel

The Vercel project uses the included `vercel.json`; deployments build with `npm run build` and serve `dist`. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production, Preview, and Development. Configure `GEMINI_API_KEY` as a server-side environment variable to enable AI support.

The Supabase migration in `database/migrations` defines the production schema, row-level security, matching functions, and Realtime publication. The client uses generated public-schema types in `src/lib/database.types.ts`; regenerate them whenever the schema changes. Apply new migration files to the intended Supabase project before deploying code that depends on them.
