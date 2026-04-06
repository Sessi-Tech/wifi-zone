import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Skeleton, Modal } from '@repo/ui';
import { Ticket, Search, Filter, Play, Pause, Trash2, ShieldCheck, ShieldAlert, Clock, User, HardDrive, RefreshCw, Loader2, Check } from 'lucide-react';
import { orpc } from '@/utils/orpc';
import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';
import { type Voucher } from '@repo/shared';

export const Route = createFileRoute('/vouchers')({
  component: VouchersPage,
});

function VouchersPage() {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const queryClient = useQueryClient();
  
  const { data: vouchersResponse, isLoading } = useQuery(
    orpc.voucher.getAll.queryOptions({ 
      input: { query: { limit: 100 } } 
    })
  );
  const vouchers = vouchersResponse?.data?.items ?? [];

  const { mutate: togglePause, isPending: isPausing } = useMutation({
    ...orpc.voucher.togglePause.mutationOptions(),
    onSuccess: () => {
      toast.success('Statut du voucher mis à jour');
      queryClient.invalidateQueries({ queryKey: orpc.voucher.getAll.key() });
    },
  });

  const { mutate: revoke, isPending: isRevoking } = useMutation({
    ...orpc.voucher.revoke.mutationOptions(),
    onSuccess: () => {
      toast.success('Voucher révoqué');
      queryClient.invalidateQueries({ queryKey: orpc.voucher.getAll.key() });
    },
  });

  const filteredVouchers = vouchers.filter((v) => 
    v.username.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UNUSED': return 'bg-slate-100 text-slate-600';
      case 'ACTIVE': return 'bg-emerald-100 text-emerald-600';
      case 'PAUSED': return 'bg-amber-100 text-amber-600';
      case 'EXPIRED': return 'bg-red-100 text-red-600';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 italic">Vouchers</h1>
          <p className="text-slate-500 font-medium tracking-tight">Liste et gestion des codes d'accès générés.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="sm" className="gap-2 rounded-xl font-bold italic shadow-sm">
            <Filter size={18} />
            Filtres
          </Button>
          <Button 
            size="sm" 
            onClick={() => setIsModalOpen(true)}
            className="gap-2 bg-blue-700 hover:bg-blue-800 rounded-xl font-bold italic shadow-lg shadow-blue-700/20 active:scale-95 transition-transform"
          >
            <Ticket size={18} />
            Générer
          </Button>          
        </div>
      </div>

      <CreateVoucherModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: orpc.voucher.getAll.key() });
        }}
      />

      <Card padding="none" className="border-none shadow-2xl shadow-slate-200/40 bg-white overflow-hidden rounded-[32px]">
        <div className="p-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher un code..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-slate-100 rounded-2xl bg-white text-sm focus:ring-4 focus:ring-blue-700/5 focus:border-blue-700 transition-all outline-none font-medium shadow-sm"
            />
          </div>
          <div className="hidden sm:flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span>Total: {vouchers.length}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
            <span>Filtre: {filteredVouchers.length}</span>
          </div>
        </div>
        
        <div className="divide-y divide-slate-50">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-6 flex items-center gap-6">
                <Skeleton className="w-12 h-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-10 w-24 rounded-xl" />
              </div>
            ))
          ) : filteredVouchers.length > 0 ? (
            filteredVouchers.map((voucher: Voucher) => (
              <div key={voucher.id} className="p-6 flex items-center gap-6 group hover:bg-slate-50/50 transition-colors">

                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all duration-500 shrink-0">
                  <Ticket size={24} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-black text-slate-900 text-lg tracking-tight truncate uppercase font-mono">{voucher.username}</p>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-tighter italic ${getStatusColor(voucher.status)}`}>
                      {voucher.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 font-medium">
                    <span className="flex items-center gap-1.5">
                       <Clock size={12} className="text-slate-300" />
                       {voucher.durationMinutes ? `${Math.floor(voucher.durationMinutes / 60)}h ${voucher.durationMinutes % 60}m` : 'Inconnu'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} className="text-slate-300" />
                      Créé {formatDistanceToNow(new Date(voucher.createdAt), { addSuffix: true, locale: fr })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User size={12} className="text-slate-300" />
                      {voucher.source === 'ADMIN' ? 'Administrateur' : 'Système'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {voucher.status === 'ACTIVE' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-xl font-bold italic border-slate-100 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-100 transition-all"
                      onClick={() => togglePause({ params: { id: voucher.id } })}
                      disabled={isPausing}
                    >
                      <Pause size={16} className="mr-2" />
                      Pause
                    </Button>
                  )}
                  {voucher.status === 'PAUSED' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-xl font-bold italic border-slate-100 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-100 transition-all"
                      onClick={() => togglePause({ params: { id: voucher.id } })}
                      disabled={isPausing}
                    >
                      <Play size={16} className="mr-2" />
                      Reprendre
                    </Button>
                  )}
                  {voucher.status !== 'EXPIRED' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-xl font-bold italic border-slate-100 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all"
                      onClick={() => {
                        if (confirm('Êtes-vous sûr de vouloir révoquer ce voucher de façon permanente ?')) {
                          void revoke({ params: { id: voucher.id } });
                        }
                      }}
                      disabled={isRevoking}
                    >
                      <Trash2 size={16} className="mr-2" />
                      Révoquer
                    </Button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="py-24 flex flex-col items-center justify-center text-center px-6">
              <div className="w-24 h-24 rounded-[40px] bg-slate-50 flex items-center justify-center mb-6 text-slate-200">
                <Ticket size={48} strokeWidth={1} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 italic mb-2">Aucun ticket trouvé</h3>
              <p className="text-slate-500 max-w-sm mx-auto text-sm leading-relaxed">
                {search ? `Nous n'avons trouvé aucun voucher correspondant à "${search}".` : "Commencez par générer votre premier voucher pour vos clients."}
              </p>
              {search && (
                <Button variant="outline" size="sm" className="mt-6 rounded-xl font-bold" onClick={() => setSearch('')}>
                  Effacer la recherche
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

// Composant de Création de Voucher
function CreateVoucherModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const [useAutoCode, setUseAutoCode] = useState(true);
  const [formData, setFormData] = useState({
    code: '',
    durationMinutes: '60',
    maxConcurrentSessions: '1',
  });
  
  const [generatedTicket, setGeneratedTicket] = useState<{username: string, passwordHash: string} | null>(null);

  useEffect(() => {
    if (isOpen && useAutoCode) {
      regenerateRandomCode();
    }
  }, [isOpen, useAutoCode]);

  const generateRandomStr = (len = 8) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({length: len}).map(() => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
  };

  const regenerateRandomCode = () => {
    const newCode = generateRandomStr(7);
    setFormData(p => ({ ...p, code: newCode }));
  };

  const { mutate, isPending } = useMutation({
    ...orpc.voucher.create.mutationOptions(),
    onSuccess: (_, variables: any) => {
      toast.success('Le voucher a été créé.');
      setGeneratedTicket({
        username: variables.body.username as string,
        passwordHash: variables.body.passwordHash as string,
      });
      onSuccess();
    },
    onError: (err: Error) => {
      toast.error('Erreur lors de la création', {
        description: err.message || 'Le code existe peut-être déjà.'
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code) return;
    
    const duration = parseInt(formData.durationMinutes, 10);
    
    mutate({
      body: {
        username: formData.code,
        passwordHash: formData.code, 
        durationMinutes: duration,
        remainingTime: duration * 60,
        maxConcurrentSessions: parseInt(formData.maxConcurrentSessions, 10),
        source: 'ADMIN',
      }
    });
  };

  const handleCloseAndReset = () => {
    setGeneratedTicket(null);
    setFormData({ code: '', durationMinutes: '60', maxConcurrentSessions: '1' });
    onClose();
  };

  if (generatedTicket) {
    return (
      <Modal isOpen={isOpen} onClose={handleCloseAndReset} closeOnOutsideClick={false}>
        <div className="flex flex-col items-center justify-center py-6 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2 animate-in zoom-in spin-in-12 duration-500">
            <Check size={40} strokeWidth={3} />
          </div>
          <div>
            <h3 className="text-2xl font-black italic text-slate-900 tracking-tight">Le Ticket est prêt !</h3>
            <p className="text-slate-500 font-medium mt-2">Vous pouvez le transmettre au client maintenant.</p>
          </div>
          
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 w-full max-w-xs mx-auto shadow-inner">
            <p className="text-xs uppercase font-bold text-slate-400 mb-1 tracking-widest">Code PIN / Identifiant</p>
            <p className="text-4xl font-mono font-black text-blue-700 tracking-[0.2em]">{generatedTicket.username}</p>
          </div>

          <Button onClick={handleCloseAndReset} className="w-full font-bold bg-slate-900 text-white rounded-xl py-6">
            Retour à la liste
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleCloseAndReset} 
      title="Générer un ou plusieurs Vouchers"
      description="Créez un code de connexion à la volée. Parfait pour les clients de passage."
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Code Input */}
        <div className="space-y-1.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-bold text-slate-700">Code / Identifiant</label>
            <button 
              type="button" 
              onClick={() => setUseAutoCode(!useAutoCode)}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 italic flex items-center gap-1"
            >
              {useAutoCode ? "Saisir manuellement" : "Générer automatiquement"}
            </button>
          </div>
          <div className="flex gap-2">
            <input 
              type="text" 
              required
              readOnly={useAutoCode}
              value={formData.code}
              onChange={(e) => setFormData(p => ({ ...p, code: e.target.value.toUpperCase() }))}
              placeholder="Ex: WX25YT"
              className={`w-full px-4 py-3 rounded-xl border font-mono font-bold tracking-widest text-lg focus:outline-none transition-all ${useAutoCode ? 'bg-slate-200/50 border-slate-200 text-slate-600' : 'bg-white border-blue-200 text-blue-700 focus:ring-4 focus:ring-blue-600/10'}`}
            />
            {useAutoCode && (
              <button 
                type="button"
                onClick={regenerateRandomCode}
                className="w-14 shrink-0 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-colors shadow-sm"
              >
                <RefreshCw size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Durée forfaitaire</label>
            <select 
              value={formData.durationMinutes}
              onChange={(e) => setFormData(p => ({ ...p, durationMinutes: e.target.value }))}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 disabled:opacity-50 font-medium text-slate-900"
            >
              <option value="30">30 Minutes</option>
              <option value="60">1 Heure</option>
              <option value="120">2 Heures</option>
              <option value="360">6 Heures</option>
              <option value="1440">24 Heures (1 Jour)</option>
              <option value="10080">7 Jours</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Appareils actifs</label>
            <input 
              type="number" 
              required 
              min="1"
              max="5"
              value={formData.maxConcurrentSessions}
              onChange={(e) => setFormData(p => ({ ...p, maxConcurrentSessions: e.target.value }))}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none font-medium"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={handleCloseAndReset} disabled={isPending} className="font-bold">
            Annuler
          </Button>
          <Button type="submit" className="bg-blue-700 hover:bg-blue-800 font-bold px-6 py-6 text-base shadow-lg shadow-blue-700/20" disabled={isPending}>
            {isPending && <Loader2 size={18} className="mr-2 animate-spin" />}
            Instant-Générer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
