import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, Button, Skeleton } from '@repo/ui';
import { Users, WifiOff, XCircle, Monitor, Smartphone, Globe, Activity, Clock } from 'lucide-react';

import { orpc } from '@/utils/orpc';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';
import { type ClientSession } from '@repo/shared';

export const Route = createFileRoute('/sessions')({
  component: SessionsPage,
});

function SessionsPage() {
  const queryClient = useQueryClient();
  
  const { data: sessionsResponse, isLoading } = useQuery(
    orpc.clientSession.getAll.queryOptions({ 
      input: { query: { isActive: true, limit: 50 } } 
    })
  );
  const sessions = sessionsResponse?.data?.items ?? [];

  const { mutate: terminate, isPending: isTerminating } = useMutation({
    ...orpc.clientSession.terminate.mutationOptions(),
    onSuccess: () => {
      toast.success('Session terminée avec succès');
      queryClient.invalidateQueries({ queryKey: orpc.clientSession.getAll.key() });
      queryClient.invalidateQueries({ queryKey: orpc.admin.getDashboardStats.key() });
    },
  });

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 italic">Sessions Actives</h1>
          <p className="text-slate-500 font-medium tracking-tight">Suivi en temps réel des utilisateurs connectés.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-xl shadow-slate-200/40 bg-white group hover:shadow-2xl transition-all duration-500">
          <div className="flex items-center gap-4 p-1">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
              <Users size={24} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Connectés</p>
              {isLoading ? (
                <Skeleton className="h-7 w-12 mt-1" />
              ) : (
                <h3 className="text-2xl font-black text-slate-900">{sessions.length}</h3>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card padding="none" className="border-none shadow-2xl shadow-slate-200/40 bg-white overflow-hidden rounded-[32px]">
        <div className="p-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-emerald-500" />
            <h2 className="font-bold text-slate-900 italic">Flux de Connexion</h2>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 px-2 py-1 rounded-full bg-white border border-slate-100 italic">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            En direct
          </span>
        </div>

        <div className="divide-y divide-slate-50">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-6 flex items-center gap-6">
                <Skeleton className="w-12 h-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-10 w-24 rounded-xl" />
              </div>
            ))
          ) : sessions.length > 0 ? (
            sessions.map((session: ClientSession) => (
              <div key={session.id} className="p-6 flex items-center gap-6 group hover:bg-slate-50/50 transition-colors">

                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all duration-500 shrink-0">
                  {session.userAgent?.toLowerCase().includes('mobile') ? (
                    <Smartphone size={24} />
                  ) : (
                    <Monitor size={24} />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-bold text-slate-900 truncate">Machine: {session.ipAddress || 'Inconnue'}</p>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-black uppercase italic tracking-tighter">
                      Voucher: {session.voucherId.slice(0, 8)}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Globe size={12} className="text-slate-300" />
                      {session.ipAddress || 'IP masquée'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} className="text-slate-300" />
                      Connecté {formatDistanceToNow(new Date(session.startTime), { addSuffix: true, locale: fr })}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1.5 text-blue-500/70">
                      <Activity size={12} />
                      {formatBytes((session.bytesDownloaded || 0) + (session.bytesUploaded || 0))} consommés
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="group-hover:border-red-200 group-hover:text-red-600 transition-all duration-500 bg-white rounded-xl border-slate-100 font-bold italic"
                    onClick={() => void terminate({ params: { id: session.id }, body: { reason: 'ADMIN_KILL' } })}
                    disabled={isTerminating}
                  >
                    <XCircle size={16} className="mr-2" />
                    Terminer
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-20 flex flex-col items-center justify-center text-center px-6">
              <div className="w-20 h-20 rounded-[32px] bg-slate-50 flex items-center justify-center mb-6 text-slate-200">
                <WifiOff size={40} strokeWidth={1} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 italic mb-2">Désert numérique...</h3>
              <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed">
                Il n'y a actuellement aucun utilisateur connecté à votre réseau.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
