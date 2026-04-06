import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Skeleton } from '@repo/ui';
import { Settings as SettingsIcon, Save, User, Mail, Shield, Camera, Globe, Lock } from 'lucide-react';
import { orpc } from '@/utils/orpc';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const queryClient = useQueryClient();
  const { data: meResponse, isLoading } = useQuery(
    orpc.admin.me.queryOptions({ input: {} })
  );
  const me = meResponse?.data;

  const [name, setName] = useState('');
  const [image, setImage] = useState('');

  useEffect(() => {
    if (me) {
      setName(me.name || '');
      setImage(me.image || '');
    }
  }, [me]);

  const { mutate: updateProfile, isPending: isUpdating } = useMutation({
    ...orpc.admin.updateProfile.mutationOptions(),
    onSuccess: () => {
      toast.success('Profil mis à jour avec succès');
      queryClient.invalidateQueries({ queryKey: orpc.admin.me.key() });
    },
  });

  const handleSave = () => {
    updateProfile({
      body: {
        name,
        image: image || undefined,
      }
    });
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-blue-700 rounded-[24px] text-white shadow-xl shadow-blue-700/20">
            <SettingsIcon size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight text-slate-900 italic">Paramètres</h1>
            <p className="text-slate-500 font-medium tracking-tight">Gérez votre compte et les préférences du système.</p>
          </div>
        </div>
        <Button 
          className="gap-2 bg-blue-700 hover:bg-blue-800 rounded-2xl font-bold italic shadow-xl shadow-blue-700/20 px-8 py-6 border-none text-base"
          onClick={handleSave}
          disabled={isUpdating || isLoading}
        >
          <Save size={20} strokeWidth={3} />
          {isUpdating ? 'Sauvegarde...' : 'Sauvegarder'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-2xl shadow-slate-200/40 bg-white overflow-hidden rounded-[32px]">
            <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/30">
              <div className="flex items-center gap-3">
                <User size={20} className="text-blue-700" />
                <CardTitle className="text-xl font-black italic">Profil Administrateur</CardTitle>
              </div>
              <CardDescription className="font-medium text-slate-400">Ces informations sont visibles par les autres administrateurs.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              {isLoading ? (
                <div className="space-y-6">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Nom Complet</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <input 
                          type="text" 
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-12 pr-4 py-3.5 border border-slate-100 rounded-2xl bg-slate-50/50 text-sm focus:ring-4 focus:ring-blue-700/5 focus:border-blue-700 transition-all outline-none font-bold" 
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Adresse Email</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <input 
                          type="email" 
                          value={me?.email} 
                          disabled
                          className="w-full pl-12 pr-4 py-3.5 border border-slate-100 rounded-2xl bg-slate-100/50 text-slate-400 text-sm outline-none font-bold cursor-not-allowed" 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">URL de l'image de profil</label>
                    <div className="relative">
                      <Camera className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                      <input 
                        type="text" 
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        placeholder="https://example.com/avatar.png"
                        className="w-full pl-12 pr-4 py-3.5 border border-slate-100 rounded-2xl bg-slate-50/50 text-sm focus:ring-4 focus:ring-blue-700/5 focus:border-blue-700 transition-all outline-none font-bold font-mono" 
                      />
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-2xl shadow-slate-200/40 bg-white overflow-hidden rounded-[32px]">
            <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/30">
              <div className="flex items-center gap-3">
                <Globe size={20} className="text-blue-700" />
                <CardTitle className="text-xl font-black italic">Réseau & Passerelle</CardTitle>
              </div>
              <CardDescription className="font-medium text-slate-400">Configuration technique du point d'accès.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">SSID du Réseau</label>
                <input type="text" className="w-full p-3.5 border border-slate-100 rounded-2xl bg-slate-50/50 text-sm focus:ring-4 focus:ring-blue-700/5 focus:border-blue-700 transition-all outline-none font-bold italic" defaultValue="WifiZone_Cafe" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">IP Gateway</label>
                <input type="text" className="w-full p-3.5 border border-slate-100 rounded-2xl bg-slate-50/50 text-sm focus:ring-4 focus:ring-blue-700/5 focus:border-blue-700 transition-all outline-none font-bold font-mono" defaultValue="192.168.1.1" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-2xl shadow-slate-200/40 bg-gradient-to-br from-blue-700 to-blue-900 overflow-hidden rounded-[32px] text-white">
            <CardHeader className="p-8 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-4">
                <Shield size={24} className="text-white" />
              </div>
              <CardTitle className="text-xl font-black italic">Sécurité du Compte</CardTitle>
            </CardHeader>
            <CardContent className="p-8 pt-0 space-y-6">
              <p className="text-sm text-blue-100 font-medium leading-relaxed">
                Votre compte possède les privilèges de type <span className="font-black text-white italic">{me?.role || 'ADMIN'}</span>.
              </p>
              <Button variant="outline" className="w-full bg-white/10 border-white/20 hover:bg-white/20 text-white rounded-xl font-black italic gap-2 h-12">
                <Lock size={18} />
                Changer le mot de passe
              </Button>
            </CardContent>
          </Card>
          
          <div className="p-8 rounded-[32px] bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
             <div className="w-20 h-20 rounded-[32px] bg-white shadow-xl shadow-slate-200/50 flex items-center justify-center mb-6 overflow-hidden">
               {me?.image ? (
                 <img src={me.image} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full bg-blue-50 text-blue-700 flex items-center justify-center font-black text-2xl italic">
                    {me?.name?.charAt(0) || 'A'}
                 </div>
               )}
             </div>
             <h3 className="font-black text-slate-900 text-lg italic">{me?.name}</h3>
             <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">{me?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
