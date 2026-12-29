# Deploy to Vercel

## Before you start
- The system runs on your computer with no errors.
- All database scripts have been run in Supabase.
- `npm run build` finishes without errors.

## 1. Put the code on GitHub
Create a **private** repository on github.com (do not add a README there), then in the `event-checkin` folder:

```
git init
git add .
git status
```

Check that `.env.local`, `node_modules`, `.next` and `.gatepass-backup` are **not** listed. If any of them is, add it to `.gitignore`, run `git rm -r --cached .`, then `git add .` again.

```
git commit -m "GatePass"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/event-checkin.git
git push -u origin main
```

## 2. Import into Vercel
1. Sign in at vercel.com with GitHub.
2. **Add New > Project**, then import `event-checkin`. Vercel detects Next.js; keep the default build settings.
3. Under **Environment Variables**, add the values from your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GROQ_API_KEY` (for the AI features)
   - `RESEND_API_KEY` and `EMAIL_FROM` (for email reminders)
4. Click **Deploy**. You get an address such as `https://event-checkin-xxxx.vercel.app`.

## 3. Tell Supabase the new address
Supabase > **Authentication > URL Configuration**:
- **Site URL:** your Vercel address.
- **Redirect URLs:** your address followed by `/login`, and again followed by `/reset-password`. Keep the `http://localhost:3000` ones if you still develop locally.

## 4. Finish
1. In Vercel, add `NEXT_PUBLIC_SITE_URL` with your address, then **Deployments > Redeploy**.
2. On the live site, test: log in, open an event, scan with a phone, export a report, ask the AI one question.

## Updating later
```
git add .
git commit -m "Describe the change"
git push
```
Vercel redeploys on every push. New database scripts must still be run in Supabase by hand.
