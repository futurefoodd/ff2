# React + TypeScript + Vite + shadcn/ui

This is a template for a new Vite project with React, TypeScript, and shadcn/ui.

## docker command

docker run --it -d --name ff2-be --env-file .env.production -p 8443:8443 ff2-be:1.0

docker build -f dockerfile --target dependencies -t ff2-be:dev .

docker logs -f ff2-be

docker ps --filter "name=ff2-be"


## Dev Bind Mount
docker run -it --name ff2-be-dev \
  --env-file .env \
  -p 8443:8443 \
  -d \
  --user node \
  --tmpfs /app/logs:uid=1000,gid=1000,mode=0755 \
  -v "$PWD/src:/app/src:ro" \
  -v "$PWD/tsconfig.json:/app/tsconfig.json:ro" \
  ff2-be:dev npm run dev

## Supabse CLI Commands

npx supabase init
npx supabase start
npx supabase migration new add_products
npx supabase migration list
npx supabase db reset
npx supabase db push
npx supabase status
npx supabase gen types typescript --local > src/types/supabase.generated.ts
npx supabase login
npx supabase link --project-ref your-project-ref

## Cart and checkout

The [cart](src/pages/cart-page.tsx) displays estimated totals from product prices. Guest carts merge into the signed-in account through the [cart service](src/services/cart.ts).

Checkout is UI only. The backend has no routes for quotes, vouchers, orders, Stripe sessions, webhooks or payment status. The payment return page cannot verify a payment or clear the cart.

## Testing protected consultation forms locally

The `/consultations` forms use Cloudflare Turnstile in the browser and verify
every token again in the backend before saving a submission to Supabase.

1. Apply the local database migration:

```bash
npx supabase migration up --local
```

2. Use Cloudflare's always-pass test site key in the frontend `.env`:

```dotenv
VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA
```

3. Add the matching test secret and local Supabase settings to `be/.env`:

```dotenv
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
TURNSTILE_ALLOWED_HOSTNAMES=localhost,127.0.0.1
CORS_ORIGIN=http://localhost:5173
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_SECRET_KEY=<service-role-key-from-supabase-status>
```

4. Start the frontend and backend, open `/consultations`, complete a form, and
   confirm a row was created in `public.consultation_submissions`.

To test rejection, temporarily use Cloudflare's always-fail pair:

```dotenv
VITE_TURNSTILE_SITE_KEY=2x00000000000000000000AB
TURNSTILE_SECRET_KEY=2x0000000000000000000000000000000AA
```

Production must use a real Turnstile site key and a secret stored only in the
backend environment. Do not allow `localhost` in the production widget's
hostname list.

## Commit naming conventions
<type>(<optional-scope>): <imperative description>

feat/<description> — new functionality
fix/<description> — non-urgent bug fix
chore/<description> — tooling, dependencies, CI/CD
docs/<description> — documentation
refactor/<description> — internal restructuring
hotfix/<description> — urgent production fix

