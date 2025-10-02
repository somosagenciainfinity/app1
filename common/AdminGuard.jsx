import React, { useState, useEffect } from 'react';
import { User } from '@/api/entities';
import { useNavigate } from 'react-router-dom';
import { Shield, AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AdminGuard({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAdminAccess = async () => {
      setIsLoading(true);
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        if (user.role !== 'admin') {
          console.warn('🚨 Tentativa de acesso negada - usuário não é administrador');
          setAccessDenied(true);
        }
        
      } catch (error) {
        console.error('❌ Erro ao verificar permissões de admin:', error);
        setAccessDenied(true);
      }
      setIsLoading(false);
    };

    checkAdminAccess();
  }, []);

  // ✅ LOADING PADRÃO - SEM TEXTO
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  if (accessDenied || currentUser?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6">
        <Card className="bg-gray-900 border-red-600 max-w-md w-full">
          <CardContent className="p-8 text-center space-y-6">
            <div className="flex justify-center">
              <div className="p-4 bg-red-900/20 rounded-full">
                <AlertTriangle className="w-16 h-16 text-red-400" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Acesso Negado</h2>
              <p className="text-gray-300">
                Você não tem permissões para acessar o painel administrativo.
              </p>
              <p className="text-sm text-gray-400">
                Esta área é restrita apenas para administradores do sistema.
              </p>
            </div>
            
            <div className="space-y-3 pt-4">
              <Button 
                onClick={() => navigate('/Dashboard')} 
                className="w-full bg-orange-600 hover:bg-orange-700"
              >
                <Shield className="w-4 h-4 mr-2" />
                Voltar ao Dashboard
              </Button>
              
              <Button 
                onClick={() => window.location.href = '/'}
                variant="outline"
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                Ir para Página Inicial
              </Button>
            </div>
            
            <div className="pt-4 border-t border-gray-700">
              <p className="text-xs text-gray-500">
                Se você acredita que deveria ter acesso, entre em contato com o administrador do sistema.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Usuário é admin - permitir acesso
  return children;
}