import React from 'react';
import { useFeatureAccess } from '@/components/hooks/useSubscription';
import UpgradeRequiredPage from './UpgradeRequiredPage';

export default function FeatureGuard({ 
  children, 
  feature, 
  requiredPlans = [],
  fallback = null,
  showUpgradePage = true 
}) {
  const { hasAccess, planName, isLoading, subscription } = useFeatureAccess(feature);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!hasAccess) {
    if (fallback) {
      return fallback;
    }
    
    if (showUpgradePage && subscription) {
      return (
        <UpgradeRequiredPage
          feature={feature}
          requiredPlans={requiredPlans}
          currentPlan={subscription.plan_name}
          description={`Esta funcionalidade está disponível apenas nos planos: ${requiredPlans.join(', ')}`}
        />
      );
    }
    
    return null;
  }

  return children;
}