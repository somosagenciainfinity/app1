import React, { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Package, Crown, X, Minimize2, Maximize2 } from "lucide-react";
import { subscriptionControl } from '@/api/functions';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function FloatingUsageCard() {
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadSubscriptionData();
    
    // Recarregar dados a cada 30 segundos para manter atualizado
    const interval = setInterval(loadSubscriptionData, 30000);
    
    return () => clearInterval(interval);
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

  // ✅ SÓ MOSTRAR PARA USUÁRIOS GRATUITOS (NÃO ADMIN)
  if (isLoading || !subscription || subscription.isAdmin || subscription.plan_name !== 'GRATUITO' || !isVisible) {
    return null;
  }

  const { usage_percentage, remaining_products, products_processed_count, is_near_limit, is_critical_limit } = subscription;

  const getCardColor = () => {
    if (is_critical_limit) return "border-red-500 bg-red-950/50";
    if (is_near_limit) return "border-yellow-500 bg-yellow-950/50";
    return "border-gray-600 bg-gray-900/95";
  };

  const handleUpgrade = () => {
    navigate('/Subscription');
  };

  const handleClose = () => {
    setIsVisible(false);
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-full mb-6"
      >
        <Card className={`border-2 ${getCardColor()} backdrop-blur-sm shadow-lg`}>
          <CardContent className="p-4">
            {/* Header do card */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-orange-400" />
                <span className="text-white font-semibold text-sm">Plano Gratuito</span>
                <Badge className="bg-blue-900/30 text-blue-300 border-blue-600 text-xs px-2 py-0.5">
                  FREE
                </Badge>
              </div>
              
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleMinimize}
                  className="h-6 w-6 text-gray-400 hover:text-white"
                >
                  {isMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleClose}
                  className="h-6 w-6 text-gray-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>

            <AnimatePresence>
              {!isMinimized && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Contador principal */}
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white mb-1">
                        {products_processed_count} / 100
                      </div>
                      <div className="text-xs text-gray-400">produtos processados</div>
                    </div>

                    {/* Barra de progresso central */}
                    <div className="flex flex-col justify-center">
                      <Progress value={usage_percentage} className="h-3 mb-2" />
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-400">
                          {remaining_products > 0 ? 
                            `${remaining_products} restantes` : 
                            'Limite atingido'
                          }
                        </span>
                        <span className="text-gray-400">
                          {usage_percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    {/* Botão de upgrade */}
                    <div className="flex items-center justify-center">
                      <Button
                        onClick={handleUpgrade}
                        size="sm"
                        className="bg-orange-600 hover:bg-orange-700 text-white"
                      >
                        <Crown className="w-4 h-4 mr-2" />
                        Upgrade
                      </Button>
                    </div>
                  </div>

                  {/* Alertas baseados no uso */}
                  {(is_critical_limit || is_near_limit) && (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`flex items-start gap-2 p-3 rounded-lg mt-3 ${
                        is_critical_limit 
                          ? 'bg-red-900/20 border border-red-600/30' 
                          : 'bg-yellow-900/20 border border-yellow-600/30'
                      }`}
                    >
                      <AlertTriangle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        is_critical_limit ? 'text-red-400' : 'text-yellow-400'
                      }`} />
                      <div>
                        <p className={`font-medium text-sm ${
                          is_critical_limit ? 'text-red-300' : 'text-yellow-300'
                        }`}>
                          {is_critical_limit ? 'Limite Crítico!' : 'Quase no limite'}
                        </p>
                        <p className={`text-xs mt-1 ${
                          is_critical_limit ? 'text-red-200' : 'text-yellow-200'
                        }`}>
                          {is_critical_limit 
                            ? 'Faça upgrade para continuar.' 
                            : 'Considere fazer upgrade para evitar interrupções.'
                          }
                        </p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Versão minimizada */}
            {isMinimized && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="text-white font-bold text-sm">
                    {products_processed_count}/100
                  </span>
                  <div className="flex-1 max-w-32">
                    <Progress value={usage_percentage} className="h-2" />
                  </div>
                  {(is_near_limit || is_critical_limit) && (
                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                  )}
                </div>
                <Button
                  onClick={handleUpgrade}
                  size="sm"
                  className="bg-orange-600 hover:bg-orange-700 text-white text-xs px-3 py-1"
                >
                  Upgrade
                </Button>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}