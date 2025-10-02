import React, { useState, useEffect, useCallback } from 'react';
import { subscriptionControl } from '@/api/functions';
import UpgradeRequiredPage from './UpgradeRequiredPage';
import { Loader2 } from 'lucide-react';

export default function SubscriptionGuard({ 
  children, 
  requiredFeature, 
  requiredPlans = [], 
  productCount = 0,
  onUpgradeNeeded 
}) {
  const [subscription, setSubscription] = useState(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkAccess = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      console.log(`🔐 SubscriptionGuard verificando acesso para: ${requiredFeature}`);

      const subResponse = await subscriptionControl({ 
        action: 'get_user_subscription' 
      });

      if (!subResponse.data.success) {
        throw new Error(subResponse.data.error);
      }

      const userSubscription = subResponse.data.subscription;
      setSubscription(userSubscription);

      console.log(`📋 Features do usuário:`, userSubscription.features_enabled);
      console.log(`🎯 Feature requerida:`, requiredFeature);

      if (userSubscription.isAdmin) {
        console.log('✅ Admin detectado - acesso liberado');
        setHasAccess(true);
        setIsLoading(false);
        return;
      }

      if (!requiredFeature) {
        setHasAccess(true);
        setIsLoading(false);
        return;
      }

      const permissionResponse = await subscriptionControl({
        action: 'check_operation_permission',
        data: {
          operation: requiredFeature,
          productCount: productCount
        }
      });

      console.log(`🔍 Resposta da verificação:`, permissionResponse.data);

      if (permissionResponse.data.success && permissionResponse.data.allowed) {
        console.log('✅ Acesso permitido');
        setHasAccess(true);
      } else {
        console.log('❌ Acesso negado');
        setHasAccess(false);
        if (onUpgradeNeeded) {
          onUpgradeNeeded(userSubscription.plan_name, requiredPlans);
        }
      }

    } catch (err) {
      console.error('❌ Erro ao verificar acesso:', err);
      setError(err.message);
      setHasAccess(false);
    } finally {
      setIsLoading(false);
    }
  }, [requiredFeature, productCount, requiredPlans, onUpgradeNeeded]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center w-full max-w-md px-6">
          <p className="text-red-400 mb-4 text-lg">Erro ao verificar acesso: {error}</p>
          <button 
            onClick={checkAccess}
            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  if (!hasAccess && subscription) {
    return (
      <UpgradeRequiredPage
        feature={requiredFeature}
        requiredPlans={requiredPlans}
        currentPlan={subscription.plan_name}
        description={`Esta funcionalidade requer um dos seguintes planos: ${requiredPlans.join(', ')}`}
      />
    );
  }

  return children;
}