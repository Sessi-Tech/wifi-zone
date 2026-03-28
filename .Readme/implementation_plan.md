# WiFi Café — Plan d'Implémentation Révisé

## Objectif
Système complet de gestion d'un hotspot WiFi payant via Mobile Money, sans présence d'un gérant. Le client se connecte, choisit un forfait, paie, et accède automatiquement à Internet.

---

## Stack Technologique

| Couche | Technologie | Justification |
|---|---|---|
| **Runtime** | Node.js + TypeScript | Typesafe, performant |
| **Serveur HTTP** | Hono.js | Ultra-rapide, léger |
| **Base de données** | PostgreSQL | Robuste pour la prod |
| **ORM** | Drizzle ORM | TypeSafe, moderne |
| **Temps réel** | WebSocket + SSE + Polling (Hybride) | Résilience sur réseaux instables |
| **Tâches planifiées** | node-cron | Expiration automatique des sessions |
| **Frontend Public** | React + Vite | SPA rapide |
| **Frontend Admin** | React + Vite | Interface de gestion |
| **HTTP Client** | Axios | Appels Mobile Money / MikroTik |
| **Auth Admin** | JWT + bcrypt | Sécurisation dashboard |
| **MikroTik** | node-mikrotik | RouterOS API |

---

## Structure du Projet (Architecture Clean / Hexagonale)

```
d:\ProjetAgent\WifiZone\
│
├── backend/                     ← Serveur Node.js + Hono
│   ├── src/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   │   ├── User.ts
│   │   │   │   ├── Voucher.ts
│   │   │   │   ├── Payment.ts
│   │   │   │   ├── Session.ts
│   │   │   │   └── Forfait.ts        ← [NOUVEAU] Entité forfait configurable
│   │   │   ├── repositories/
│   │   │   │   ├── IVoucherRepository.ts
│   │   │   │   ├── IPaymentRepository.ts
│   │   │   │   ├── IUserRepository.ts
│   │   │   │   └── IForfaitRepository.ts  ← [NOUVEAU]
│   │   │   └── services/
│   │   │       ├── VoucherService.ts
│   │   │       └── SessionService.ts      ← [NOUVEAU]
│   │   │
│   │   ├── application/
│   │   │   ├── use-cases/
│   │   │   │   ├── CreateVoucher.ts
│   │   │   │   ├── ActivateVoucher.ts
│   │   │   │   ├── ProcessPayment.ts
│   │   │   │   ├── ValidateVoucher.ts
│   │   │   │   ├── ManageForfait.ts       ← [NOUVEAU] CRUD forfaits (admin)
│   │   │   │   └── GetDashboardStats.ts   ← [NOUVEAU] Statistiques admin
│   │   │   └── dto/
│   │   │       ├── CreateVoucherDTO.ts
│   │   │       ├── PaymentDTO.ts
│   │   │       └── ForfaitDTO.ts          ← [NOUVEAU]
│   │   │
│   │   ├── infrastructure/
│   │   │   ├── database/
│   │   │   │   ├── client.ts
│   │   │   │   ├── schema.ts             ← Tables: users, forfaits, payments, vouchers, sessions
│   │   │   │   ├── seed.ts               ← [NOUVEAU] Données initiales (forfaits par défaut)
│   │   │   │   └── repositories/
│   │   │   │       ├── VoucherRepository.ts
│   │   │   │       ├── PaymentRepository.ts
│   │   │   │       ├── UserRepository.ts
│   │   │   │       └── ForfaitRepository.ts ← [NOUVEAU]
│   │   │   ├── mikrotik/
│   │   │   │   └── MikrotikService.ts
│   │   │   ├── payment/
│   │   │   │   └── MobileMoneyService.ts
│   │   │   └── config/
│   │   │       └── env.ts
│   │   │
│   │   ├── interfaces/
│   │   │   └── http/
│   │   │       ├── middleware/
│   │   │       │   ├── authMiddleware.ts    ← Protection routes admin (JWT)
│   │   │       │   ├── webhookSecurity.ts   ← [CRITIQUE] Vérification HMAC-SHA256
│   │   │       │   └── idempotency.ts       ← [CRITIQUE] Dédoublonnage des requêtes
│   │   │       ├── routes/
│   │   │       │   ├── public.routes.ts     ← Portail captif, forfaits, paiement
│   │   │       │   ├── webhook.routes.ts    ← Notifications Mobile Money
│   │   │       │   └── admin.routes.ts      ← Dashboard (protégé JWT)
│   │   │       ├── websocket/
│   │   │       │   └── paymentSocket.ts     ← [CRITIQUE] Notification temps réel
│   │   │       ├── controllers/
│   │   │       │   ├── VoucherController.ts
│   │   │       │   ├── PaymentController.ts
│   │   │       │   ├── WebhookController.ts
│   │   │       │   └── AdminController.ts
│   │   │       └── server.ts
│   │   │
│   │   ├── shared/
│   │   │   ├── utils/
│   │   │   │   ├── generateVoucherCode.ts
│   │   │   │   └── hmac.ts              ← [CRITIQUE] Signature/vérification HMAC
│   │   │   ├── constants/
│   │   │   │   └── status.ts
│   │   │   └── types/
│   │   │       └── index.ts
│   │   ├── jobs/
│   │   │   └── expireSessionsJob.ts     ← [CRITIQUE] Cron: expire sessions + révoque MikroTik
│   │   └── main.ts
│   │
│   ├── .env.example
│   └── package.json
│
├── frontend-portal/             ← Interface client (Portail Captif)
│   └── src/
│       ├── pages/
│       │   ├── WelcomePage.tsx    ← Choix du forfait
│       │   ├── PaymentPage.tsx    ← Saisie numéro + opérateur
│       │   ├── WaitingPage.tsx    ← Animation "Paiement en cours..."
│       │   └── SuccessPage.tsx    ← Accès accordé ✅
│       └── ...
│
└── frontend-admin/              ← [NOUVEAU] Dashboard Gérant
    └── src/
        ├── pages/
        │   ├── LoginPage.tsx      ← Connexion admin (JWT)
        │   ├── DashboardPage.tsx  ← Stats: revenus, clients actifs
        │   ├── TransactionsPage.tsx ← Historique des paiements
        │   └── ForfaitsPage.tsx   ← Gestion des offres (CRUD)
        └── ...
```

---

## Base de données — Tables PostgreSQL

```sql
-- Forfaits configurables par l'admin
CREATE TABLE forfaits (
  id           SERIAL PRIMARY KEY,
  nom          VARCHAR(100) NOT NULL,
  prix_fcfa    INTEGER NOT NULL,
  duree_min    INTEGER NOT NULL,
  vitesse_mbps INTEGER DEFAULT 2,
  actif        BOOLEAN DEFAULT true
);

-- Paiements initiés
CREATE TABLE payments (
  id              SERIAL PRIMARY KEY,
  reference       VARCHAR(100) UNIQUE NOT NULL,  -- Clé d'idempotence
  phone           VARCHAR(20) NOT NULL,
  mac_address     VARCHAR(17),
  forfait_id      INTEGER REFERENCES forfaits(id),
  statut          VARCHAR(20) DEFAULT 'PENDING', -- PENDING | PAID | FAILED | EXPIRED
  idempotency_key VARCHAR(200) UNIQUE,            -- [CRITIQUE] hash(phone+mac+forfait+minute)
  created_at      TIMESTAMP DEFAULT NOW(),
  expires_at      TIMESTAMP DEFAULT NOW() + INTERVAL '15 min' -- [CRITIQUE] Timeout paiement
);

-- Événements webhook reçus (dédoublonnage)
CREATE TABLE webhook_events (                     -- [CRITIQUE]
  id           SERIAL PRIMARY KEY,
  event_id     VARCHAR(200) UNIQUE NOT NULL,       -- ID unique donné par l'agrégateur
  payload      JSONB NOT NULL,
  processed_at TIMESTAMP DEFAULT NOW()
);

-- Vouchers générés après paiement réussi
CREATE TABLE vouchers (
  id         SERIAL PRIMARY KEY,
  code       VARCHAR(20) UNIQUE NOT NULL,
  payment_id INTEGER REFERENCES payments(id),
  used       BOOLEAN DEFAULT false,
  expires_at TIMESTAMP
);

-- Sessions actives sur le hotspot
CREATE TABLE sessions (
  id          SERIAL PRIMARY KEY,
  mac_address VARCHAR(17),
  voucher_id  INTEGER REFERENCES vouchers(id),
  statut      VARCHAR(20) DEFAULT 'ACTIVE',        -- ACTIVE | EXPIRED | REVOKED
  started_at  TIMESTAMP DEFAULT NOW(),
  expires_at  TIMESTAMP
);
```

---

## API Routes

### Routes Publiques (Portail Captif)
| Méthode | URL | Description |
|---|---|---|
| `GET` | `/api/forfaits` | Liste des forfaits actifs |
| `POST` | `/api/payer` | Initier paiement Mobile Money |
| `POST` | `/api/valider-code` | ⭐ Client saisit un code manuel (ex: `WFCF-X4K9`) |
| `GET` | `/api/status/:ref` | Fallback polling (si WS/SSE indisponibles) |
| `GET` | `/api/events/:ref` | Server-Sent Events (SSE) — fallback niveau 2 |
| `WS` | `wss://server/ws/payment/:ref` | WebSocket — niveau 1 (le plus rapide) |
| `POST` | `/api/webhook` | Callback agrégateur (vérifié HMAC) |

### Routes Admin (Protégées JWT)
| Méthode | URL | Description |
|---|---|---|
| `POST` | `/admin/auth/login` | Connexion admin |
| `GET` | `/admin/stats` | Revenus, clients actifs du jour |
| `GET` | `/admin/transactions` | Historique paiements Mobile Money |
| `GET/POST/PUT/DELETE` | `/admin/forfaits` | Gérer les offres (prix, durée, vitesse) |
| `GET` | `/admin/sessions` | Clients connectés en temps réel |
| `GET` | `/admin/vouchers` | ⭐ Liste de tous les tickets (manuels + auto) |
| `POST` | `/admin/vouchers/create` | ⭐ Créer un ticket manuel (espèces, cadeau...) |
| `GET` | `/admin/vouchers/:code` | ⭐ Détail / statut d'un ticket |
| `DELETE` | `/admin/vouchers/:code` | ⭐ Invalider un ticket non utilisé |
| `POST` | `/admin/vouchers/:code/print` | ⭐ Générer un ticket imprimable (PDF/HTML) |

---

## Variables d'Environnement (.env)
```
PORT=3000
DATABASE_URL=postgresql://user:pass@localhost:5432/wificafe
MIKROTIK_HOST=192.168.88.1
MIKROTIK_USER=admin
MIKROTIK_PASS=
PAYMENT_API_KEY=your_api_key
PAYMENT_WEBHOOK_SECRET=your_secret
BASE_URL=http://votre-domaine.com
JWT_SECRET=random_secret_key
ADMIN_EMAIL=admin@wificafe.com
ADMIN_PASSWORD=changeme
```

---

## Améliorations Critiques Terrain

### A. Solution HYBRIDE — Résilience Réseau (Afrique)

> **Problème réel :** En Afrique, le réseau est instable. Le WebSocket peut se couper, ne jamais s'ouvrir, ou être bloqué par certains opérateurs. Une solution à canal unique est trop fragile pour la production.

**Stratégie : 3 niveaux de communication, en cascade automatique (dégradation gracieuse)**

```
┌──────────────────────────────────────────────────┐
│  CLIENT (Réseau instable)                          │
│                                                   │
│  ▶ Niveau 1 : WebSocket (wss://...)               │
│    - Le plus rapide (push instantané)             │
│    - Échec ou blocage ? → Niveau 2               │
│                                                   │
│  ▶ Niveau 2 : Server-Sent Events (GET /events/:ref)│
│    - HTTP standard (passe tous les proxies)       │
│    - Échec ? → Niveau 3                           │
│                                                   │
│  ▶ Niveau 3 : Polling HTTP (GET /api/status/:ref)  │
│    - Toutes les 5s, jamais échoué                │
│    - Filet de sécurité ultime                    │
└──────────────────────────────────────────────────┘
```

**Côté Frontend — Le gestionnaire de connexion hybride (`usePaymentStatus.ts`) :**

```typescript
// hooks/usePaymentStatus.ts
export function usePaymentStatus(reference: string) {
  const [status, setStatus] = useState<'PENDING' | 'PAID' | 'FAILED'>('PENDING');

  useEffect(() => {
    let ws: WebSocket | null = null;
    let sse: EventSource | null = null;
    let pollInterval: ReturnType<typeof setInterval> | null = null;
    let wsTimeout: ReturnType<typeof setTimeout>;

    // === NIVEAU 1 : WebSocket ===
    const tryWebSocket = () => {
      ws = new WebSocket(`wss://${location.host}/ws/payment/${reference}`);

      wsTimeout = setTimeout(() => {
        // Si WS ne s'ouvre pas en 3s → bascule SSE
        ws?.close();
        trySSE();
      }, 3000);

      ws.onopen  = () => clearTimeout(wsTimeout);
      ws.onmessage = (e) => handleEvent(JSON.parse(e.data));
      ws.onerror = () => { clearTimeout(wsTimeout); trySSE(); };
      ws.onclose = () => { if (status === 'PENDING') trySSE(); };
    };

    // === NIVEAU 2 : Server-Sent Events ===
    const trySSE = () => {
      sse = new EventSource(`/api/events/${reference}`);
      const sseTimeout = setTimeout(() => {
        sse?.close();
        tryPolling(); // SSE échoue après 5s → polling
      }, 5000);

      sse.onmessage = (e) => { clearTimeout(sseTimeout); handleEvent(JSON.parse(e.data)); };
      sse.onerror   = () => { clearTimeout(sseTimeout); tryPolling(); };
    };

    // === NIVEAU 3 : Polling HTTP (filet de sécurité) ===
    const tryPolling = () => {
      pollInterval = setInterval(async () => {
        const res  = await fetch(`/api/status/${reference}`);
        const data = await res.json();
        handleEvent(data);
      }, 5000);
    };

    // === Gestionnaire commun des événements ===
    const handleEvent = (data: { statut: string; voucher?: string }) => {
      if (data.statut === 'PAID' || data.statut === 'FAILED') {
        setStatus(data.statut as 'PAID' | 'FAILED');
        // Nettoyage de toutes les connexions
        ws?.close(); sse?.close();
        if (pollInterval) clearInterval(pollInterval);
      }
    };

    tryWebSocket(); // Démarrage : on tente niveau 1

    return () => {
      ws?.close(); sse?.close();
      if (pollInterval) clearInterval(pollInterval);
      clearTimeout(wsTimeout);
    };
  }, [reference]);

  return status;
}
```

**Côté Serveur — Les 3 canaux existent en parallèle :**

```typescript
// Quand le webhook confirme le paiement, on notifie par TOUS les canaux
const notifyClient = (reference: string, payload: object) => {
  const msg = JSON.stringify(payload);
  
  // Canal 1 : WebSocket
  wsClients.get(reference)?.send(msg);
  
  // Canal 2 : SSE
  sseClients.get(reference)?.write(`data: ${msg}\n\n`);
  
  // Canal 3 : Le statut en DB suffit (le polling lira le statut)
};
```

> **Règle d'or :** Le serveur envoie la notification sur **tous les canaux ouverts simultanément** (WebSocket + SSE). La DB est toujours la source de vérité pour le polling. Peu importe le canal qui arrive en premier, le résultat est le même pour le client.

---

### B. Sécurité Webhook — Vérification HMAC-SHA256
> **Problème :** Sans vérification, n'importe qui peut appeler `POST /api/webhook` avec un faux paiement et obtenir l'accès internet gratuitement.

**Solution :** L'agrégateur signe chaque requête webhook avec un secret partagé. Nous recalculons la signature de notre côté et rejetons toute requête non conforme.

```typescript
// webhookSecurity.ts — middleware
import crypto from 'crypto';

export const verifyWebhookSignature = (c: Context, next: Next) => {
  const signature = c.req.header('X-Webhook-Signature');
  const rawBody   = await c.req.text();
  const expected  = crypto
    .createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET!)
    .update(rawBody)
    .digest('hex');
  if (signature !== `sha256=${expected}`) {
    return c.json({ error: 'Signature invalide' }, 401);
  }
  await next();
};
```

---

### C. Gestion des Doublons de Paiement
> **Problème :** Un client impatient qui clique deux fois sur "Payer" génère deux transactions pour le même forfait. Il est débité deux fois.

**Solution :** La table `webhook_events` stocke l'`event_id` unique de chaque notification. Avant tout traitement, on vérifie que cet ID n'a pas déjà été vu.

```typescript
// WebhookController.ts
const existing = await db.query.webhookEvents.findFirst({
  where: eq(webhookEvents.eventId, payload.event_id)
});
if (existing) return c.json({ status: 'already_processed' }, 200); // Réponse OK mais sans retraiter

await db.insert(webhookEvents).values({ eventId: payload.event_id, payload });
// ... traitement du paiement
```

---

### D. Idempotence — Prévention Double Paiement
> **Problème :** Si le réseau coupe entre le client et le serveur, le client peut renvoyer la même requête `POST /api/payer`. Sans protection, deux transactions PENDING sont créées pour le même client/forfait.

**Solution :** Générer une clé d'idempotence côté client (hash de `phone + mac + forfait_id + minute_courante`) et la stocker en DB avec contrainte `UNIQUE`.

```typescript
// Génération côté client (frontend)
const key = btoa(`${phone}-${mac}-${forfaitId}-${Math.floor(Date.now() / 60000)}`);

// Vérification côté serveur (PaymentController.ts)
const existing = await db.query.payments.findFirst({
  where: eq(payments.idempotencyKey, key)
});
if (existing) return c.json({ reference: existing.reference }); // Retourne la transaction existante
```

---

### E. Expiration Automatique — Cron Job
> **Problème :** Un client dont la session expire reste connecté au MikroTik indéfiniment si rien ne le supprime. Il profite d'un accès gratuit après la fin de sa session.

**Solution :** Un cron job tourne toutes les minutes, cherche les sessions expirées et révoque l'accès sur le MikroTik.

```typescript
// expireSessionsJob.ts
import cron from 'node-cron';
import { mikrotikService } from '../infrastructure/mikrotik/MikrotikService';

cron.schedule('* * * * *', async () => {
  const expired = await db.query.sessions.findMany({
    where: and(
      eq(sessions.statut, 'ACTIVE'),
      lt(sessions.expiresAt, new Date())
    )
  });

  for (const session of expired) {
    await mikrotikService.revoquerClient(session.macAddress);
    await db.update(sessions)
      .set({ statut: 'EXPIRED' })
      .where(eq(sessions.id, session.id));
    console.log(`Session expirée et révoquée : ${session.macAddress}`);
  }
});
```

---

## Plan de Vérification

1. **Initialisation :** `npm install` + `npm run dev` → Serveur démarre sur port 3000
2. **DB :** `npm run db:push` + `npm run db:seed` → Tables créées, forfaits par défaut insérés
3. **Portail client :** `http://localhost:3000` → Affichage des forfaits ✅
4. **Idempotence :** Double appel `POST /api/payer` → Même référence retournée ✅
5. **Webhook sécurisé :** Appel sans signature HMAC → `401 Unauthorized` ✅
6. **Doublons :** Webhook reçu deux fois → Traité une seule fois ✅
7. **WebSocket :** Connexion `ws://localhost:3000/ws/payment/:ref` → Notification push reçue ✅
8. **Cron :** Insérer une session expirée → Révoquée dans la minute ✅
9. **Dashboard admin :** `http://localhost:4000` → Login → Stats du jour ✅
