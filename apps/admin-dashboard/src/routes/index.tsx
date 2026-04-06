import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Skeleton } from '@repo/ui';
import { Users, Ticket, Wallet, Zap, Clock } from 'lucide-react';
import { orpc } from '@/utils/orpc';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export const Route = createFileRoute('/')(({
  component: Dashboard,
}));

function Dashboard() {
  const { data: statsResponse, isLoading, error } = useQuery(
    orpc.admin.getDashboardStats.queryOptions({ input: {} })
  );
  const stats = statsResponse?.data;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-red-500 font-bold">Erreur lors du chargement des statistiques</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-700 text-white rounded-xl font-bold"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-1">
        <h1 className="text-4xl font-black tracking-tight text-slate-900 italic">Tableau de bord</h1>
        <p className="text-slate-500 font-medium tracking-tight">Vue d'ensemble de votre réseau WifiZone en temps réel.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card isHoverable className="bg-white border-none shadow-xl shadow-slate-200/40">
          <div className="flex items-start justify-between p-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Sessions Actives</p>
              {isLoading ? (
                <Skeleton className="h-10 w-16" />
              ) : (
                <h2 className="text-4xl font-black text-slate-900 leading-none">{stats?.activeSessions ?? 0}</h2>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-tighter">
                <Zap size={10} fill="currentColor" />
                Live
              </div>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Users size={24} strokeWidth={2.5} />
            </div>
          </div>
        </Card>

        <Card isHoverable className="bg-white border-none shadow-xl shadow-slate-200/40">
          <div className="flex items-start justify-between p-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Recette du Jour</p>
              {isLoading ? (
                <Skeleton className="h-10 w-24" />
              ) : (
                <h2 className="text-4xl font-black text-slate-900 leading-none">
                  {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(stats?.revenueToday ?? 0)}
                </h2>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-100/50 text-emerald-600 text-[10px] font-black uppercase tracking-tighter">
                Aujourd'hui
              </div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Wallet size={24} strokeWidth={2.5} />
            </div>
          </div>
        </Card>

        <Card isHoverable className="bg-white border-none shadow-xl shadow-slate-200/40">
          <div className="flex items-start justify-between p-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Vouchers Vendus</p>
              {isLoading ? (
                <Skeleton className="h-10 w-16" />
              ) : (
                <h2 className="text-4xl font-black text-slate-900 leading-none">{stats?.vouchersSoldToday ?? 0}</h2>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-tighter">
                Dernières 24h
              </div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <Ticket size={24} strokeWidth={2.5} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 min-h-[400px] flex flex-col justify-center items-center group overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-700" />
          <CardHeader className="text-center z-10">
            <CardTitle className="text-2xl italic">Performance du Réseau</CardTitle>
            <CardDescription>Visualisation de l'activité sur les dernières heures</CardDescription>
          </CardHeader>
          <div className="mt-8 w-full max-w-lg aspect-video flex items-end justify-center gap-2 p-4 z-10">
            {[40, 70, 45, 90, 65, 80, 55, 100].map((h, i) => (
              <div key={i} className="flex-1 rounded-t-xl bg-blue-700/10 hover:bg-blue-700 transition-all duration-500" style={{ height: `${h}%` }} />
            ))}
          </div>
        </Card>

        <Card className="min-h-[400px] border-none shadow-xl shadow-slate-200/40">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-blue-700" />
              <CardTitle className="text-xl italic">Activités Récentes</CardTitle>
            </div>
          </CardHeader>
          <div className="px-6 space-y-6 pb-6">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="w-10 h-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))
            ) : stats?.recentLogs?.length ? (
              stats.recentLogs.map((log) => (
                <div key={String(log.id)} className="flex items-center gap-4 group">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 font-bold text-xs group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors shrink-0">
                    <Clock size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{String(log.action)}</p>
                    <p className="text-xs text-slate-400">
                      {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true, locale: fr }) : 'Inconnu'}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-400 italic py-10">Aucune activité récente.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
