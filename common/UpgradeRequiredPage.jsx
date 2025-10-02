import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, AlertTriangle, Star, Zap, Package } from "lucide-react";
import { useNavigate } from 'react-router-dom';

export default function UpgradeRequiredPage({
  feature,
  requiredPlans = [],
  currentPlan = 'GRATUITO',
  description = null
}) {
  const navigate = useNavigate();

  const getPlanIcon = (planName) => {
    const icons = {
      GRATUITO: <Package className="w-6 h-6" />,
      BASIC: <Zap className="w-6 h-6" />,
      PRO: <Star className="w-6 h-6" />,
      MASTER: <Crown className="w-6 h-6" />
    };
    return icons[planName] || <Package className="w-6 h-6" />;
  };

  const getPlanColor = (planName) => {
    const colors = {
      GRATUITO: "bg-gray-900 text-gray-300 border-gray-600",
      BASIC: "bg-blue-950 text-blue-300 border-blue-600",
      PRO: "bg-purple-950 text-purple-300 border-purple-600",
      MASTER: "bg-yellow-950 text-yellow-300 border-yellow-600"
    };
    return colors[planName] || "bg-gray-900 text-gray-300 border-gray-600";
  };

  const getFeatureLabel = (feature) => {
    const labels = {
      'products': 'Produtos da Loja',
      'bulk_edit': 'Edição em Massa',
      'variants': 'Gestão de Variantes',
      'images': 'Processamento de Imagens',
      'subscription': 'Assinaturas',
      'tasks_running': 'Tarefas em Andamento',
      'tasks_scheduled': 'Tarefas Agendadas',
      'reports': 'Relatórios'
    };
    return labels[feature] || feature;
  };

  const formatPrice = (planName) => {
    const prices = {
      GRATUITO: "Grátis",
      BASIC: "R$ 37,00/mês",
      PRO: "R$ 57,00/mês",
      MASTER: "R$ 97,00/mês"
    };
    return prices[planName] || "Grátis";
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="max-w-2xl w-full space-y-8">
        
        {/* Cabeçalho */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <AlertTriangle className="w-16 h-16 text-orange-400" />
              <div className="absolute -top-2 -right-2 bg-orange-600 rounded-full p-2">
                <Crown className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
          
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Upgrade Necessário
            </h1>
            <p className="text-gray-400 text-lg">
              A funcionalidade "{getFeatureLabel(feature)}" não está disponível no seu plano atual
            </p>
          </div>
        </div>

        {/* Status Atual */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              {getPlanIcon(currentPlan)}
              <span>Seu Plano Atual: {currentPlan}</span>
              <Badge className={getPlanColor(currentPlan)}>
                {formatPrice(currentPlan)}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {description && (
              <p className="text-gray-300 mb-4">{description}</p>
            )}
            <div className="bg-orange-900/20 border border-orange-600/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-400 mt-0.5" />
                <div>
                  <p className="text-orange-300 font-medium">Acesso Bloqueado</p>
                  <p className="text-orange-200 text-sm mt-1">
                    Para usar esta funcionalidade, você precisa fazer upgrade para um dos seguintes planos:
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Planos Disponíveis */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-center">Planos Compatíveis</h2>
          
          <div className="grid gap-4">
            {requiredPlans.map(planName => (
              <Card 
                key={planName} 
                className={`${getPlanColor(planName)} border-2 hover:scale-105 transition-transform cursor-pointer`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getPlanIcon(planName)}
                      <div>
                        <h3 className="text-lg font-bold">{planName}</h3>
                        <p className="text-sm opacity-80">{formatPrice(planName)}</p>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      {planName === 'MASTER' && (
                        <Badge className="bg-orange-600 text-white mb-2">
                          Mais Popular
                        </Badge>
                      )}
                      <div className="text-2xl font-bold">
                        {planName === 'BASIC' && '✅ Produtos Ilimitados'}
                        {planName === 'PRO' && '✅ + Variantes'}
                        {planName === 'MASTER' && '✅ + Imagens & Agendamento'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Ações */}
        <div className="flex gap-4 justify-center">
          <Button 
            variant="outline" 
            onClick={() => navigate(-1)}
            className="border-gray-600 text-gray-300 hover:bg-gray-800"
          >
            Voltar
          </Button>
          
          <Button 
            onClick={() => navigate('/Subscription')}
            className="bg-orange-600 hover:bg-orange-700 text-white px-8"
          >
            <Crown className="w-4 h-4 mr-2" />
            Ver Planos e Fazer Upgrade
          </Button>
        </div>

        {/* Benefícios do Upgrade */}
        <div className="text-center space-y-4">
          <h3 className="text-lg font-semibold text-gray-300">
            Por que fazer upgrade?
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <div className="text-2xl font-bold text-green-400 mb-1">50h+</div>
              <div className="text-gray-400">Economize por mês</div>
            </div>
            
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <div className="text-2xl font-bold text-blue-400 mb-1">4x</div>
              <div className="text-gray-400">Mais rápido</div>
            </div>
            
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <div className="text-2xl font-bold text-orange-400 mb-1">∞</div>
              <div className="text-gray-400">Produtos ilimitados</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}