import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { authClient } from '../lib/auth-client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button } from '@repo/ui';
import { toast } from 'sonner';
import { Wifi, Loader2, Lock, Mail } from 'lucide-react';

export const Route = createFileRoute('/login')({
  component: LoginPage,
  validateSearch: (search: Record<string, unknown>) => {
    return {
      redirect: search.redirect as string | undefined,
    }
  },
});

function LoginPage() {
  const router = useRouter();
  const search = Route.useSearch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await authClient.signIn.email({
      email,
      password,
    });

    if (error) {
      toast.error('Erreur de connexion', {
        description: error.message || 'Vos identifiants semblent incorrects.',
      });
      setLoading(false);
      return;
    }

    toast.success('Connexion réussie', {
      description: 'Accès autorisé au tableau de bord.',
    });

    // Effectuer une redirection complète pour revalider les états dans le root router (ou naviguer en douceur)
    // l'appel à navigate va déclencher le router, ou window.location pour vider l'historique d'un coup
    window.location.href = search.redirect || '/';
  };

  return (
    <div className="flex h-screen items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-100 via-slate-50 to-slate-200">
      
      {/* Eléments décoratifs de fond */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-1/4 -right-1/4 w-[800px] h-[800px] bg-blue-100/40 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] bg-blue-50/50 rounded-full blur-3xl" />
      </div>

      <div className="z-10 w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
        <Card className="border border-white/40 shadow-2xl shadow-slate-200/50 bg-white/70 backdrop-blur-xl">
          <CardHeader className="text-center space-y-4 pb-8">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 transform transition-transform hover:scale-105">
              <Wifi size={32} strokeWidth={2.5} />
            </div>
            <div>
              <CardTitle className="text-2xl font-black tracking-tight text-slate-900 mt-2">
                Espace Administrateur
              </CardTitle>
              <CardDescription className="text-slate-500 font-medium mt-1">
                Authentifiez-vous pour gérer le réseau WifiZone.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-4">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                    <Mail size={18} />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Adresse email"
                    className="w-full pl-10 pr-4 py-3 bg-white/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>

                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                    <Lock size={18} />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mot de passe"
                    className="w-full pl-10 pr-4 py-3 bg-white/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full py-6 text-[15px] font-bold tracking-wide rounded-xl bg-blue-600 hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Connexion en cours...
                  </>
                ) : (
                  'Se connecter'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
        
        <p className="text-center text-sm font-medium text-slate-400 mt-6 tracking-tight">
          Protégé par le système d'authentification centralisé WifiZone.
        </p>
      </div>
    </div>
  );
}
