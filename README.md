# BacZone (React version)

Vite + React 19 + react-router-dom. Same CSS, fonts, images and data as the original site.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # output in dist/
    npm run preview    # serve the build locally

## Deploy (Vercel)
Import the project. vercel.json already rewrites every path to index.html (needed for client-side routes).

## Routes
/  /about  /courses  /course?id=  /teachers  /teacher?id=  /books  /book?id=  /cart  /checkout  /login

## Notes
- Demo only, like the original: no backend. Login, checkout and payment are simulated.
- Cart, coupon (THANAWYA2026) and demo user live in localStorage.
- Data is in src/data.js; styles are in public/css.

## Teacher backend (Supabase)

1. Create a free project at supabase.com. In Authentication > Sign In / Providers > Email turn OFF "Confirm email".
2. SQL Editor: paste `supabase/setup.sql` and Run.
3. Copy `.env.example` to `.env` and fill the Project URL and the anon/publishable key.
4. `npm install` then `npm run dev`.

Without the `.env` keys the site runs in browser-only demo mode.
Teacher ID card photos are in the private `teacher-ids` bucket (Supabase dashboard > Storage). Teacher age and phone are in the `teacher_private` table.
