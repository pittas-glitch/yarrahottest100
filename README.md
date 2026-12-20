# Hottest 100 - Yarra Crew Edition

Mobile-first private voting app.

## Included
- Self-register accounts
- One account = one voting entry
- Countdown to 4 January 2027, 11:59pm AEDT
- 🔒 Voting Complete state and locked voting after countdown
- Incomplete / Complete tabs
- Vote 0–2 songs per artist, or up to 5 if “love artist” is ticked
- Rate songs 1–10
- Add multiple Other songs; they appear immediately for everyone
- First registered account becomes ADMIN

## Local setup
1. Open the folder in VS Code.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Paste your Neon connection string into `DATABASE_URL`.
5. Add a long random `JWT_SECRET`.
6. Run `npx prisma migrate dev --name init`.
7. Run `npx prisma db seed`.
8. Run `npm run dev`.
9. Open `http://localhost:3000`.

## Vercel
Add `DATABASE_URL`, `JWT_SECRET`, and `NEXT_PUBLIC_VOTING_LOCK_ISO=2027-01-04T23:59:00+11:00` as environment variables. Rebuild and redeploy after changing the deadline. Run `npx prisma migrate deploy` and `npx prisma db seed` against production before sharing the site.
