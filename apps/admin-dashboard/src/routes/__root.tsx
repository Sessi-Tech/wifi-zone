import {
  createRootRouteWithContext,
  Outlet,
  useRouterState,
  redirect,
} from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { Toaster } from 'sonner';
import { Sidebar } from '../components/layout/sidebar';
import type { QueryClient } from '@tanstack/react-query';
import { authClient } from '../lib/auth-client';

interface RouterContext {
  queryClient: QueryClient;
  auth: typeof authClient;
}

/** Map pathname → label affiché dans le header */
const ROUTE_LABELS: Record<string, { title: string; subtitle: string }> = {
  '/':          { title: 'Tableau de bord',  subtitle: 'Vue d\'ensemble du réseau en temps réel' },
  '/plans':     { title: 'Forfaits WiFi',    subtitle: 'Gestion des offres et tarifs de connexion' },
  '/vouchers':  { title: 'Vouchers',         subtitle: 'Gestion et distribution des codes d\'accès' },
  '/sessions':  { title: 'Sessions',         subtitle: 'Supervision des connexions actives' },
  '/settings':  { title: 'Paramètres',       subtitle: 'Configuration du système WifiZone' },
};

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ context, location }) => {
    const { data: sessionData } = await context.auth.getSession();

    // Si pas de session et pas sur /login → rediriger vers /login
    if (!sessionData?.session && location.pathname !== '/login') {
      throw redirect({
        to: '/login',
        search: { redirect: location.pathname },
      });
    }

    // Si session existante et sur /login → rediriger vers /
    if (sessionData?.session && location.pathname === '/login') {
      throw redirect({ to: '/' });
    }
  },
  component: RootComponent,
});

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLogin = pathname === '/login';

  if (isLogin) {
    return (
      <div className="min-h-screen bg-slate-50/50">
        <Outlet />
        <Toaster position="top-center" richColors />
      </div>
    );
  }

  const routeInfo = ROUTE_LABELS[pathname] ?? {
    title: 'Administration',
    subtitle: 'WifiZone Network Control',
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Zone de contenu */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-slate-400 italic text-xs">WifiZone Admin</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-900 font-bold text-sm tracking-tight">
                {routeInfo.title}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium leading-none mt-0.5">
              {routeInfo.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Indicateur de statut */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                En ligne
              </span>
            </div>

            {/* Avatar admin */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                AD
              </div>
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-900 leading-none">Admin</span>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter mt-0.5">
                  Super Admin
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Contenu principal */}
        <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-[1400px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      <Toaster position="top-center" richColors />
      <TanStackRouterDevtools />
    </div>
  );
}
