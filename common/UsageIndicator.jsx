import React, { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingUp, Package } from "lucide-react";
import { subscriptionControl } from '@/api/functions';
import { useNavigate } from 'react-router-dom';

export default function UsageIndicator({ showCompact = false }) {
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      const response = await subscriptionControl({ 
        action: 'get_user_subscription' 
      });
      
      if (response.data.success) {
        setSubscription(response.data.subscription);
      }
    } catch (error) {
      console.error('Erro ao carregar dados de uso:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
        <div className="h-2 bg-gray-700 rounded"></div>
      </div>
    );
  }

  // ❌ REMOVIDO: Este componente não é mais usado no layout
  // O FloatingUsageCard substituiu esta funcionalidade
  return null;
}