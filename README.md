# GatePass

QR event check-in for schools and organizations. Next.js 15 and Supabase.

## Run it locally

1. In the Supabase SQL Editor, run `supabase/schema.sql`, then each file in `supabase/migrations/` in number order.
2. Copy `.env.example` to `.env.local` and fill in your values.
3. `npm install`, then `npm run dev`.

Optional sample records: `supabase/sample_data.sql`.

## Settings (`.env.local`)

| Name | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Everything |
| `GROQ_API_KEY` | AI assistant and AI writing help (`AI_MODEL` changes the model) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email reminders |
| `NEXT_PUBLIC_SITE_URL` | Links inside emails |

## Where things are

| Folder | Contents |
| --- | --- |
| `app/` | Pages and API routes. Pages stay thin and render a feature. |
| `features/<name>/` | One folder per feature: its rules (`domain`), data access and screens. |
| `lib/` | Small shared helpers. |
| `supabase/` | Database scripts. |

## Deploy

See `DEPLOY-VERCEL.md`.
