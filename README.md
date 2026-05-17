# smrtQ Solutions — Premium Batteries Store

A full-stack e-commerce platform for selling batteries across 16+ countries, built with **React 18 + Vite** (frontend) and **Express + SQLite** (backend).

## Features

- **Full Admin Panel** — Dashboard, product/order/user/category management, site settings
- **Multilingual** — Arabic (RTL) + English (LTR) with automatic detection
- **16 Countries** — Dynamic currency conversion (SAR, AED, EGP, USD, GBP, etc.)
- **Dark Theme** — Yellow/black modern UI with Framer Motion animations
- **Responsive** — Mobile, tablet, desktop
- **Code Splitting** — Lazy-loaded pages via `React.lazy` + `Suspense`
- **Security** — Helmet, CORS, rate limiting, XSS sanitization, HPP, account lockout, audit log
- **SEO Ready** — Open Graph, Twitter Cards, meta tags, canonical URLs

## Tech Stack

### Frontend
| Package | Version | Purpose |
|---|---|---|
| React | 18.2 | UI framework |
| Vite | 5.0 | Build tool + HMR |
| Tailwind CSS | 3.3 | Utility-first styling |
| Framer Motion | 10.16 | Animations |
| React Router | 6.20 | Client-side routing |
| i18next | 23.7 | Internationalization |
| Lucide React | 0.294 | SVG icons |

### Backend
| Package | Version | Purpose |
|---|---|---|
| Express | 4.18 | Web framework |
| SQLite | native `node:sqlite` | Database (WAL mode) |
| JWT | 9.0 | Authentication |
| bcryptjs | 2.4 | Password hashing (12 rounds) |
| Helmet | 7.1 | Security headers |
| express-rate-limit | 8.3 | Brute-force protection |
| multer | 2.1 | Image uploads |
| express-validator | 7.0 | Input validation |

## Getting Started

### Prerequisites
- **Node.js 22+** (required for `node:sqlite`)
- npm

### Local Development

```bash
# 1. Frontend
npm install
npm run dev          # → http://localhost:3000

# 2. Backend (new terminal)
cd backend
npm install
cp .env.example .env # Edit .env with your secrets
npm run dev          # → http://localhost:5000

# 3. Seed sample data (optional)
npm run seed
```

### Docker Setup

```bash
# Start both services
docker compose up -d

# Seed data
docker exec smartq-backend npm run seed

# Logs
docker compose logs -f

# Stop
docker compose down
```

## Project Structure

```
SmartQ/
├── src/                          # Frontend (React)
│   ├── components/
│   │   ├── layout/               # Header, Footer
│   │   ├── product/              # ProductCard
│   │   ├── ui/                   # LoadingSpinner, Toast
│   │   └── admin/                # ImageUploader
│   ├── pages/
│   │   ├── Home, Products, ProductDetails, About, Contact, Cart
│   │   └── admin/                # AdminLogin, Dashboard, Products, Orders, ...
│   ├── context/                  # AuthContext, CartContext, CountryContext
│   ├── services/api.js           # Unified API client
│   ├── i18n/                     # AR/EN translations
│   └── App.jsx                   # Router + Providers + Code Splitting
│
├── backend/                      # Backend (Express)
│   ├── config/
│   │   ├── db.js                 # SQLite schema (13 tables, 16 indexes)
│   │   ├── constants.js          # Centralized configuration
│   │   └── logger.js             # Structured logging
│   ├── middleware/
│   │   ├── auth.js               # JWT protect + adminOnly
│   │   ├── sanitize.js           # XSS prevention
│   │   ├── errorHandler.js       # Centralized error handling
│   │   └── audit.js              # Audit logging
│   ├── routes/
│   │   ├── authRoutes.js         # Register, login, admin-login, profile
│   │   ├── productRoutes.js      # Products CRUD + search
│   │   ├── cartRoutes.js         # Shopping cart
│   │   ├── orderRoutes.js        # Orders
│   │   └── adminRoutes.js        # Admin panel API
│   ├── data/smartq.db            # SQLite database
│   ├── uploads/                  # Product images
│   └── server.js                 # Entry point
│
├── docker-compose.yml            # Multi-service Docker config
├── index.html                    # SEO + OG + Twitter meta
└── tailwind.config.js            # Custom design tokens
```

## API Endpoints (~35 routes)

| Group | Prefix | Auth | Routes |
|---|---|---|---|
| Auth | `/api/auth` | Public/Protected | register, login, admin-login, profile |
| Products | `/api/products` | Public/Admin | list, detail, related, categories, CRUD |
| Cart | `/api/cart` | Protected | get, add, update, remove, clear |
| Orders | `/api/orders` | Protected/Admin | list, detail, create, status update |
| Admin | `/api/admin` | Admin only | dashboard, settings, products, orders, users, categories |
| Upload | `/api/admin/upload` | Admin only | Image upload (10MB max) |
| Settings | `/api/settings` | Public | Site configuration |

## Security

- **Helmet** — CSP, HSTS, X-Frame-Options, Referrer-Policy
- **CORS** — Whitelist-based origin control
- **Rate Limiting** — 150 general / 10 auth / 30 upload per window
- **bcrypt 12 rounds** — Password hashing
- **Account Lockout** — 5 failed attempts → 30 min lock
- **Audit Log** — Tracks logins, registrations, admin actions
- **XSS Prevention** — HTML tag stripping on all inputs
- **HPP** — HTTP Parameter Pollution protection
- **JWT** — Token-based auth (7 day expiry)

## Environment Variables

```env
PORT=5000
JWT_SECRET=your-secret-here
ADMIN_USERNAME=admin
ADMIN_PASSWORD="your-password"    # Quote if it contains # or special chars
ADMIN_EMAIL=admin@smartq.com
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

## License

MIT License — free for personal or commercial use.
