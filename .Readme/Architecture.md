## ARCHITECTURE GLOBALE

wifi-zone/
│
├── apps/
│   ├── backend/          → API Hono (Node.js)
│   ├── captive-portal/   → Frontend client (React mobile-first)
│   └── admin-dashboard/  → Dashboard gérant (React)
│
├── packages/
│   ├── ui/               → Composants UI partagés
│   ├── config/           → Config (eslint, tsconfig)
│   ├── types/            → Types partagés
│   └── utils/            → Fonctions utilitaires
│
├── infrastructure/
│   ├── docker/
│   └── nginx/
│
├── .env
├── docker-compose.yml
├── pnpm-workspace.yaml   → Configuration Workspaces
├── turbo.json            → Configuration Turborepo (builds rapides)
└── README.md

## BACKEND — ARCHITECTURE HEXAGONALE

apps/backend/
│
├── src/
│   ├── domain/                  → 💡 Cœur métier (pur)
│   │   ├── entities/
│   │   │   ├── Voucher.ts
│   │   │   ├── Payment.ts
│   │   │   └── Session.ts
│   │   │
│   │   ├── repositories/        → Interfaces (ports)
│   │   │   ├── IVoucherRepository.ts
│   │   │   ├── IPaymentRepository.ts
│   │   │   └── ISessionRepository.ts
│   │   │
│   │   └── services/
│   │       └── PaymentDomainService.ts
│   │
│   ├── application/             → 🧠 Use-cases
│   │   ├── use-cases/
│   │   │   ├── CreatePayment.ts
│   │   │   ├── HandleWebhook.ts
│   │   │   ├── ValidateVoucher.ts
│   │   │   └── ExpireSessions.ts
│   │   │
│   │   └── dto/
│   │       ├── CreatePaymentDTO.ts
│   │       └── WebhookDTO.ts
│   │
│   ├── infrastructure/          → 🔌 Implémentations
│   │   ├── database/
│   │   │   ├── schema.ts
│   │   │   └── client.ts
│   │   │
│   │   ├── repositories/
│   │   │   ├── VoucherRepository.ts
│   │   │   ├── PaymentRepository.ts
│   │   │   └── SessionRepository.ts
│   │   │
│   │   ├── services/
│   │   │   ├── MikrotikService.ts
│   │   │   └── MobileMoneyService.ts
│   │   │
│   │   ├── security/              → 🛡️ Gestion critique
│   │   │   ├── HmacGuard.ts       ← Vérification webhook
│   │   │   └── Idempotency.ts     ← Prévention double paiement
│   │   │
│   │   ├── websocket/
│   │   │   └── paymentSocket.ts
│   │   │
│   │   └── cron/
│   │       └── expireSessionsJob.ts
│   │
│   ├── interfaces/              → 🌐 API (Hono)
│   │   ├── http/
│   │   │   ├── controllers/
│   │   │   │   ├── payment.controller.ts
│   │   │   │   ├── voucher.controller.ts
│   │   │   │   └── admin.controller.ts
│   │   │   │
│   │   │   ├── routes/
│   │   │   │   ├── public.routes.ts
│   │   │   │   └── admin.routes.ts
│   │   │   │
│   │   │   └── middlewares/
│   │   │       ├── auth.middleware.ts
│   │   │       ├── error.middleware.ts
│   │   │       └── validation.middleware.ts
│   │   │
│   │   └── websocket/
│   │       └── socketHandler.ts
│   │
│   ├── config/
│   │   ├── env.ts
│   │   └── logger.ts
│   │
│   ├── shared/
│   │   ├── utils/
│   │   ├── constants/
│   │   └── errors/
│   │
│   └── main.ts                  → 🚀 Entry point
│
├── drizzle.config.ts
├── package.json
└── tsconfig.json

## FRONTEND — PORTAIL CAPTIF (CLIENT)

apps/captive-portal/
│
├── src/
│   ├── app/
│   │   └── router.tsx
│   │
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Payment.tsx
│   │   ├── Waiting.tsx
│   │   └── Success.tsx
│   │
│   ├── components/
│   │   ├── PlanCard.tsx
│   │   ├── Loader.tsx
│   │   └── PhoneInput.tsx
│   │
│   ├── hooks/
│   │   └── usePaymentStatus.ts   ← 🔄 WebSocket + SSE + Polling Fallback (Hybride)
│   │
│   ├── services/
│   │   └── api.ts                ← Axios config
│   │
│   ├── store/
│   │   └── paymentStore.ts
│   │
│   ├── styles/
│   │   └── tailwind.css
│   │
│   └── main.tsx
│
├── index.html
├── vite.config.ts
└── package.json

## FRONTEND — DASHBOARD ADMIN

apps/admin-dashboard/
│
├── src/
│   ├── app/
│   │   └── router.tsx
│   │
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Plans.tsx
│   │   ├── Vouchers.tsx
│   │   └── Sessions.tsx
│   │
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── Table.tsx
│   │   ├── Modal.tsx
│   │   └── StatsCard.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useApi.ts
│   │
│   ├── services/
│   │   └── api.ts
│   │
│   ├── features/
│   │   ├── plans/
│   │   ├── vouchers/
│   │   └── sessions/
│   │
│   ├── store/
│   │   └── authStore.ts
│   │
│   └── main.tsx
│
├── vite.config.ts
└── package.json

## INFRASTRUCTURE (DOCKER)

infrastructure/docker/
│
├── backend.Dockerfile
├── frontend.Dockerfile
└── nginx.conf