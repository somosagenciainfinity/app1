
import { useState, useEffect, useContext, createContext, useCallback } from 'react';
import { subscriptionControl } from '@/api/functions';

// Context para compartilhar dados de assinatura
const SubscriptionContext = createContext();

export const SubscriptionProvider = ({ children }) => {
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSubscription = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await subscriptionControl({ 
        action: 'get_user_subscription' 
      });
      
      if (response.data.success) {
        console.log('✅ Assinatura carregada:', response.data.subscription);
        console.log('📋 É admin?', response.data.subscription.isAdmin); // Added console log
        console.log('📋 Features habilitadas:', response.data.subscription.features_enabled);
        setSubscription(response.data.subscription);
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      console.error('❌ Erro ao carregar assinatura:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  // ✅ VERIFICAR ACESSO BASEADO EM features_enabled DA TABELA
  const checkAccess = useCallback((feature) => {
    if (!subscription) {
      console.log(`⚠️ Assinatura não carregada, negando acesso a "${feature}"`);
      return false;
    }
    
    // ✅ ADMINISTRADORES TÊM ACESSO TOTAL
    if (subscription.isAdmin) {
      console.log(`✅ ADMIN - Acesso liberado para "${feature}"`);
      return true;
    }
    
    // ✅ VERIFICAR SE A FEATURE ESTÁ NA LISTA
    const hasAccess = subscription.features_enabled?.includes(feature) || false;
    
    console.log(`🔐 checkAccess("${feature}"):`, hasAccess ? '✅ Permitido' : '❌ Negado');
    console.log(`   Features do usuário:`, subscription.features_enabled);
    
    return hasAccess;
  }, [subscription]);

  const checkUsageLimit = useCallback((productCount = 1) => {
    if (!subscription) return { allowed: false, message: 'Assinatura não encontrada' };
    
    // ✅ ADMINISTRADORES NÃO TÊM LIMITE
    if (subscription.isAdmin) {
      console.log('✅ ADMIN - Sem limites de uso');
      return { 
        allowed: true, 
        remaining: -1,
        canProcessAll: true 
      };
    }
    
    // Planos pagos não têm limite
    if (subscription.plan_name !== 'GRATUITO') {
      return { allowed: true, remaining: -1 };
    }
    
    // Plano gratuito
    const remaining = Math.max(0, 100 - subscription.products_processed_count);
    const canProcess = remaining >= productCount;
    
    return {
      allowed: canProcess,
      remaining,
      current: subscription.products_processed_count,
      limit: 100,
      canProcessAll: canProcess
    };
  }, [subscription]);

  const refreshSubscription = useCallback(() => {
    loadSubscription();
  }, [loadSubscription]);

  const value = {
    subscription,
    isLoading,
    error,
    checkAccess,
    checkUsageLimit,
    refreshSubscription,
    // Helpers úteis
    isGratuito: subscription?.plan_name === 'GRATUITO' && !subscription?.isAdmin, // Modified
    isPago: subscription?.plan_name !== 'GRATUITO' || subscription?.isAdmin, // Modified (admin is effectively like paid)
    isAdmin: subscription?.isAdmin || false,
    planName: subscription?.plan_name,
    hasFeature: checkAccess,
    featuresEnabled: subscription?.features_enabled || []
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};

// Hook principal
export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription deve ser usado dentro de SubscriptionProvider');
  }
  return context;
};

// Hook para verificação específica
export const useFeatureAccess = (feature) => {
  const { checkAccess, subscription, isLoading } = useSubscription();
  
  return {
    hasAccess: checkAccess(feature),
    planName: subscription?.plan_name,
    isLoading,
    subscription
  };
};

// Hook para verificação de uso
export const useUsageLimit = () => {
  const { checkUsageLimit, subscription, refreshSubscription } = useSubscription();
  
  const incrementUsage = async (count) => {
    try {
      const response = await subscriptionControl({
        action: 'increment_usage',
        data: { productsProcessed: count }
      });
      
      if (response.data.success) {
        refreshSubscription(); // Atualizar dados locais
        return response.data;
      } else {
        throw new Error(response.data.error);
      }
    } catch (error) {
      console.error('Erro ao incrementar uso:', error);
      throw error;
    }
  };
  
  return {
    checkUsageLimit,
    incrementUsage,
    isGratuito: subscription?.plan_name === 'GRATUITO' && !subscription?.isAdmin, // Also update here to be consistent
    currentUsage: subscription?.products_processed_count || 0,
    usagePercentage: subscription?.usage_percentage || 0
  };
};
