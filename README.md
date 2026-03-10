# 🏪 Souk B2B — Algeria Wholesale Marketplace

A B2B marketplace connecting Algerian e-commerce sellers with verified wholesalers.

---

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Styling**: Tailwind CSS
- **Hosting**: Vercel

---

## Project Structure

```
soukb2b/
├── app/
│   ├── page.tsx                    # Homepage — supplier directory
│   ├── layout.tsx                  # Root layout with Navbar
│   ├── auth/
│   │   ├── login/page.tsx          # Login page
│   │   └── signup/page.tsx         # Signup (seller or supplier)
│   ├── suppliers/
│   │   └── [id]/page.tsx           # Public supplier profile
│   ├── dashboard/
│   │   ├── page.tsx                # Supplier dashboard (protected)
│   │   ├── products/
│   │   │   ├── page.tsx            # Product list
│   │   │   └── new/page.tsx        # Add product form
│   │   ├── inquiries/page.tsx      # Manage inquiries
│   │   └── profile/page.tsx        # Edit supplier profile
│   └── api/
│       └── ...                     # API routes if needed
├── components/
│   ├── ui/
│   │   ├── Navbar.tsx
│   │   ├── SearchBar.tsx
│   │   └── StarRating.tsx
│   └── supplier/
│       ├── SupplierCard.tsx
│       ├── InquiryForm.tsx
│       ├── CategoryFilter.tsx
│       └── WilayaFilter.tsx
├── lib/
│   ├── supabase.ts                 # Supabase client helpers
│   └── utils.ts                    # Formatting, classnames
├── types/
│   └── index.ts                    # All TypeScript types
├── schema.sql                      # Complete database schema
├── .env.local.example
└── package.json
```

---

## Setup (Step by Step)

### 1. Create Supabase project
1. Go to [supabase.com](https://supabase.com) → New project
2. Note your **project URL** and **anon key** from Settings → API
3. Go to SQL Editor → paste and run `schema.sql`
4. Enable Storage: Storage → New bucket → "supplier-assets" (public)

### 2. Clone and install

```bash
git clone https://github.com/yasdev08/soukb2b
cd soukb2b
npm install
```

### 3. Configure environment

```bash
cp .env.local.example .env.local
# Fill in your Supabase URL and keys
```

### 4. Run locally

```bash
npm run dev
# → http://localhost:3000
```

### 5. Deploy to Vercel

```bash
npx vercel
# Add environment variables in Vercel dashboard
```

---

## Pages to Build Next (after MVP)

| Page | Priority | Notes |
|------|----------|-------|
| `/auth/signup` | 🔴 MVP | Role selection: seller vs supplier |
| `/dashboard/products/new` | 🔴 MVP | Product form with image upload |
| `/dashboard/inquiries` | 🔴 MVP | Reply to seller inquiries |
| `/dashboard/profile` | 🔴 MVP | Edit supplier info |
| `/categories` | 🟡 Phase 2 | Browse by category |
| `/dashboard/upgrade` | 🟡 Phase 2 | Subscription plans + payment |
| `/admin` | 🟡 Phase 2 | Approve suppliers, manage platform |

---

## Key Business Rules

1. **Suppliers must be approved** before appearing in the directory (`is_active = false` by default)
2. **Sellers are always free** — only suppliers pay
3. **Verified badge** is manually granted by admin after checking RC document
4. **Plan limits**: free=5 products, basic=50, pro=unlimited
5. **WhatsApp is primary contact** — always surface it prominently

---

## Algerian-Specific Considerations

- All prices in **DZD (Algerian Dinar)**
- Address fields use **wilayas** (48 provinces) not cities
- Primary payment options: **CIB**, **BaridiMob**, **Dahabia** (no Stripe)
- UI should eventually support **Arabic (RTL)** — use `dir="rtl"` on the HTML element
- Most users are on **mobile** — prioritize mobile-first layouts

---

## Monetization (when ready)

Integrate payments manually at first:
1. Supplier submits upgrade request
2. You send CIB payment details via WhatsApp/email  
3. Confirm payment → admin activates subscription in Supabase
4. Automate later with BaridiMob API or a payment gateway

---

Built for 🇩🇿 Algeria. Questions? Contact: yasser.mecherrem29@gmail.com
