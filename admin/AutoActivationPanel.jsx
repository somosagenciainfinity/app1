import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Users, Settings, Play, Loader2 } from "lucide-react";
import { autoActivateUser } from '@/api/functions';

export default function AutoActivationPanel() {
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [autoActivationEnabled, setAutoActivationEnabled] = useState(true);

  const handleRunAutoActivation = async () => {
    setIsRunning(true);
    try {
      const response = await autoActivateUser();
      setLastResult(response.data);
    } catch (error) {
      console.error('Erro ao executar auto-ativação:', error);
      setLastResult({
        success: false,
        error: error.message
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-green-400" />
          Ativação Automática de Usuários
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-800 rounded-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-green-400" />
            <div>
              <h4 className="text-white font-medium">Status da Auto-Ativação</h4>
              <p className="text-gray-400 text-sm">
                Usuários novos são ativados automaticamente
              </p>
            </div>
          </div>
          <Badge className="bg-green-900 text-green-300 border-green-600">
            {autoActivationEnabled ? 'ATIVO' : 'INATIVO'}
          </Badge>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleRunAutoActivation}
            disabled={isRunning}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Executar Agora
              </>
            )}
          </Button>
          
          <Button
            onClick={() => setAutoActivationEnabled(!autoActivationEnabled)}
            variant={autoActivationEnabled ? "destructive" : "default"}
            className={autoActivationEnabled ? "" : "bg-green-600 hover:bg-green-700"}
          >
            {autoActivationEnabled ? 'Desativar' : 'Ativar'} Auto-Ativação
          </Button>
        </div>

        {lastResult && (
          <div className={`p-4 rounded-lg ${
            lastResult.success 
              ? 'bg-green-900/20 border border-green-600/30' 
              : 'bg-red-900/20 border border-red-600/30'
          }`}>
            <h5 className={`font-medium mb-2 ${
              lastResult.success ? 'text-green-300' : 'text-red-300'
            }`}>
              {lastResult.success ? '✅ Sucesso' : '❌ Erro'}
            </h5>
            
            {lastResult.success ? (
              <div className="space-y-2 text-sm text-gray-300">
                <p>• <strong>{lastResult.stats?.activated_users || 0}</strong> usuários ativados</p>
                <p>• <strong>{lastResult.stats?.subscriptions_created || 0}</strong> assinaturas criadas</p>
                <p>• <strong>{lastResult.stats?.total_users || 0}</strong> usuários verificados</p>
              </div>
            ) : (
              <p className="text-red-200 text-sm">{lastResult.error}</p>
            )}
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <p><strong>Como funciona:</strong></p>
          <p>• Novos usuários são automaticamente ativados (status = "active")</p>
          <p>• Assinatura gratuita é criada automaticamente</p>
          <p>• Usuários podem começar a usar a plataforma imediatamente</p>
          <p>• Execute manualmente se precisar processar usuários antigos</p>
        </div>
      </CardContent>
    </Card>
  );
}