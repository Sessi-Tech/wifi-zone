import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Skeleton, Modal } from '@repo/ui';
import { Plus, Clock, Zap, Monitor, Trash2, Edit3, ShieldCheck, ShieldAlert, Wifi, Loader2 } from 'lucide-react';
import { orpc } from '@/utils/orpc';
import { toast } from 'sonner';
import { useState } from 'react';
import { type Plan } from '@repo/shared';

export const Route = createFileRoute('/plans')({
  component: PlansPage,
});

function PlansPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: plansResponse, isLoading } = useQuery(
    orpc.plan.getAll.queryOptions({ input: { query: { limit: 50 } } })
  );
  const plans: Plan[] = plansResponse?.data?.items ?? [];

  const { mutate: toggleStatus, isPending: isToggling } = useMutation({
    ...orpc.plan.toggleStatus.mutationOptions(),
    onSuccess: () => {
      toast.success('Statut du forfait mis à jour');
      queryClient.invalidateQueries({ queryKey: orpc.plan.getAll.key() });
    },
  });

  const { mutate: deletePlan, isPending: isDeleting } = useMutation({
    ...orpc.plan.delete.mutationOptions(),
    onSuccess: () => {
      toast.success('Forfait supprimé');
      queryClient.invalidateQueries({ queryKey: orpc.plan.getAll.key() });
    },
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount);
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} Minutes`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} Heures`;
    return `${Math.floor(minutes / 1440)} Jours`;
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900 italic">Forfaits WiFi</h1>
          <p className="text-slate-500 font-medium tracking-tight">Gérez les offres et tarifs de connexion pour vos clients.</p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="gap-2 bg-blue-700 hover:bg-blue-800 rounded-2xl font-bold italic shadow-xl shadow-blue-700/20 px-6 py-6 border-none text-base transition-transform active:scale-95"
        >
          <Plus size={20} strokeWidth={3} />
          Nouveau Forfait
        </Button>
      </div>

      <CreatePlanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          queryClient.invalidateQueries({ queryKey: orpc.plan.getAll.key() });
        }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="min-h-[300px] border-none shadow-xl shadow-slate-200/40">
              <CardHeader className="space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-10 w-1/2" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : plans.length > 0 ? (
          plans.map((p: Plan) => (
            <Card
              key={p.id}
              isHoverable
              className={`relative overflow-hidden border-none shadow-xl shadow-slate-200/40 bg-white transition-all duration-500 group ${!p.isActive ? 'opacity-70 grayscale' : ''}`}
            >
              {!p.isActive && (
                <div className="absolute top-4 right-4 z-20">
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[10px] font-black uppercase italic tracking-tighter">Inactif</span>
                </div>
              )}

              <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity duration-1000 -mr-4 -mt-4">
                <Wifi size={120} strokeWidth={1} />
              </div>

              <CardHeader className="relative z-10">
                <CardTitle className="text-2xl font-black text-slate-900 italic tracking-tight">{p.name}</CardTitle>
                <CardDescription className="text-slate-400 font-medium">{p.description || 'Offre standard WifiZone'}</CardDescription>
              </CardHeader>

              <CardContent className="relative z-10 flex-col gap-6">
                <div className="flex items-baseline gap-1 mb-6">
                  <h2 className="text-4xl font-black text-blue-700 tracking-tighter italic">
                    {formatCurrency(p.price)}
                  </h2>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                    <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      <Clock size={16} />
                    </div>
                    <span>{formatDuration(p.durationMinutes)} d'accès</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                    <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                      <Zap size={16} />
                    </div>
                    <span>Data: {p.dataLimitMB ? `${p.dataLimitMB} MB` : 'Illimitée'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                    <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-amber-50 group-hover:text-amber-600 transition-colors">
                      <Monitor size={16} />
                    </div>
                    <span>Max appareils: {p.maxConcurrentSessions || 1}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-slate-50">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-xl font-bold italic border-slate-100 hover:bg-slate-50 transition-all gap-2"
                  >
                    <Edit3 size={16} />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className={`rounded-xl font-bold italic border-slate-100 transition-all ${p.isActive ? 'hover:bg-amber-50 hover:text-amber-600 hover:border-amber-100' : 'hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-100'}`}
                    onClick={() => toggleStatus({ params: { id: p.id } })}
                    disabled={isToggling}
                  >
                    {p.isActive ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl font-bold italic border-slate-100 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all"
                    onClick={() => {
                      if (confirm('Êtes-vous sûr de vouloir supprimer ce forfait ?')) {
                        void deletePlan({ params: { id: p.id } });
                      }
                    }}
                    disabled={isDeleting}
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-32 flex flex-col items-center justify-center text-center">
            <div className="w-24 h-24 rounded-[40px] bg-slate-50 flex items-center justify-center mb-6 text-slate-200">
              <Plus size={48} strokeWidth={1} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 italic mb-2">Aucun forfait</h3>
            <p className="text-slate-500 max-w-sm mx-auto text-sm leading-relaxed">
              Il est temps de créer vos premières offres de connexion pour commencer à générer des revenus.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Composant Modal de Création de Forfait
function CreatePlanModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    durationMinutes: '',
    dataLimitMB: '',
    maxConcurrentSessions: '1',
  });

  const { mutate, isPending } = useMutation({
    ...orpc.plan.create.mutationOptions(),
    onSuccess: () => {
      toast.success('Forfait créé avec succès !');
      onSuccess();
      setFormData({ name: '', description: '', price: '', durationMinutes: '', dataLimitMB: '', maxConcurrentSessions: '1' });
    },
    onError: (err: Error) => {
      toast.error('Erreur de création', {
        description: err.message || 'Vérifiez les données du formulaire.',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate({
      body: {
        name: formData.name,
        description: formData.description || undefined,
        price: parseInt(formData.price, 10),
        durationMinutes: parseInt(formData.durationMinutes, 10),
        dataLimitMB: formData.dataLimitMB ? parseInt(formData.dataLimitMB, 10) : undefined,
        maxConcurrentSessions: parseInt(formData.maxConcurrentSessions, 10) || 1,
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Créer un forfait"
      description="Définissez les règles tarifaires et techniques pour ce forfait WiFi."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-bold text-slate-700">Nom du Forfait <span className="text-red-500">*</span></label>
          <input
            type="text"
            required
            placeholder="Ex: Passe 1 Heure"
            value={formData.name}
            onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Prix (CFA) <span className="text-red-500">*</span></label>
            <input
              type="number"
              required
              min="0"
              placeholder="Ex: 100"
              value={formData.price}
              onChange={(e) => setFormData(p => ({ ...p, price: e.target.value }))}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Durée (Minutes) <span className="text-red-500">*</span></label>
            <input
              type="number"
              required
              min="1"
              placeholder="Ex: 60"
              value={formData.durationMinutes}
              onChange={(e) => setFormData(p => ({ ...p, durationMinutes: e.target.value }))}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-bold text-slate-700">Description</label>
          <textarea
            placeholder="Description commerciale pour vos clients..."
            value={formData.description}
            onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium min-h-24 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Limite Data (MB)</label>
            <input
              type="number"
              placeholder="Vide = Illimité"
              min="1"
              value={formData.dataLimitMB}
              onChange={(e) => setFormData(p => ({ ...p, dataLimitMB: e.target.value }))}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Appareils Simultanés</label>
            <input
              type="number"
              required
              min="1"
              max="10"
              value={formData.maxConcurrentSessions}
              onChange={(e) => setFormData(p => ({ ...p, maxConcurrentSessions: e.target.value }))}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none text-slate-900 font-medium"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose} disabled={isPending} className="font-bold">
            Annuler
          </Button>
          <Button type="submit" className="bg-blue-700 hover:bg-blue-800 font-bold px-6" disabled={isPending}>
            {isPending && <Loader2 size={16} className="mr-2 animate-spin" />}
            Confirmer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
