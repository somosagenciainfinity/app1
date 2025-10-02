import React, { useState, useEffect } from 'react';
import { UserSubscription } from '@/api/entities';
import { User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Crown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function PreOperationCheck({ 
  operation, 
  productCount, 
  onConfirm,
  title,
  description,
  checkUsageLimit,
  children 
}) {
  const [subscription, setSubscription] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  // ✅ CARREGAR ASSINATURA EM BACKGROUND - SEM BLOQUEAR
  useEffect(() => {
    const loadSubscription = async () => {
      try {
        const user = await User.me();
        
        // ✅ BUSCAR DIRETO DA ENTIDADE UserSubscription
        const subscriptions = await UserSubscription.filter({
          user_email: user.email
        }, '-created_date', 1);
        
        if (subscriptions.length > 0) {
          setSubscription(subscriptions[0]);
          console.log('📋 PreOperationCheck - Assinatura carregada:', subscriptions[0]);
        }
      } catch (error) {
        console.error('❌ Erro ao carregar assinatura:', error);
      }
    };

    loadSubscription();
  }, []);

  // ✅ INTERCEPTAR CLIQUE DO BOTÃO
  const handleClick = async () => {
    if (!subscription) {
      // Sem assinatura carregada - permitir por segurança
      onConfirm();
      return;
    }

    // ✅ SÓ VERIFICAR SE FOR GRATUITO
    if (subscription.plan_name === 'GRATUITO') {
      const remaining = 100 - (subscription.products_processed_count || 0);
      
      console.log('⚠️ Verificando limite GRATUITO:', {
        processed: subscription.products_processed_count,
        remaining: remaining,
        requested: productCount
      });
      
      if (remaining < productCount) {
        // Excedeu limite - mostrar modal
        console.log('🚫 LIMITE EXCEDIDO - Bloqueando');
        setShowModal(true);
        return;
      }
    }

    // ✅ TUDO OK - EXECUTAR AÇÃO
    console.log('✅ Verificação OK - Executando ação');
    onConfirm();
  };

  const handleUpgrade = () => {
    setShowModal(false);
    navigate('/Subscription');
  };

  const handleCancel = () => {
    setShowModal(false);
  };

  const remaining = subscription ? Math.max(0, 100 - (subscription.products_processed_count || 0)) : 0;

  return (
    <>
      {/* ✅ RENDERIZAR CHILDREN COM INTERCEPTOR DE CLIQUE */}
      <div onClick={handleClick}>
        {children}
      </div>

      {/* ✅ MODAL SÓ APARECE SE EXCEDER LIMITE */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
            onClick={handleCancel}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-900 border-2 border-red-600 rounded-lg max-w-lg w-full"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-700">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                  <h3 className="text-xl font-bold text-white">Limite Atingido</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancel}
                  className="text-gray-400 hover:text-white h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="p-6 space-y-4">
                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-medium">
                      <Crown className="w-4 h-4 inline mr-2 text-yellow-500" />
                      Operação: {operation}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Produtos selecionados:</span>
                    <span className="text-white font-bold">{productCount}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Seu Plano:</span>
                    <span className="text-white font-bold">GRATUITO</span>
                  </div>

                  <div className="border-t border-gray-700 pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-400">Você já editou:</span>
                      <span className="text-orange-400 font-bold">
                        {subscription?.products_processed_count || 0} de 100 produtos
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-red-900/20 border border-red-600/30 rounded-lg p-4">
                  <p className="text-red-300 font-medium mb-2">
                    🚫 Você atingiu o limite máximo de edições do plano gratuito.
                  </p>
                  <p className="text-red-200 text-sm">
                    Restam {remaining} produtos disponíveis. Você selecionou {productCount} produtos.
                  </p>
                  <p className="text-red-200 text-sm mt-2">
                    Faça upgrade para continuar editando sem limites!
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t border-gray-700">
                <Button
                  onClick={handleCancel}
                  variant="outline"
                  className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleUpgrade}
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Fazer Upgrade Agora
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}