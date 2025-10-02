import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GitBranch, AlertTriangle, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ConnectionRequired({ 
  title = "Conexão Necessária",
  message = "Para usar esta funcionalidade, você precisa estar conectado a uma loja Shopify.",
  isLoading = false
}) {
  const navigate = useNavigate();

  // ✅ LOADING PADRÃO - SEM TEXTO
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6">
      <Card className="bg-gray-900 border-yellow-600 max-w-md w-full">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-yellow-900/20 rounded-full">
              <AlertTriangle className="w-16 h-16 text-yellow-400" />
            </div>
          </div>
          <CardTitle className="text-2xl text-white">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-center">
          <p className="text-gray-300">{message}</p>
          
          <div className="space-y-3 pt-4">
            <Button 
              onClick={() => navigate('/Connection')}
              className="w-full bg-orange-600 hover:bg-orange-700"
            >
              <GitBranch className="w-5 h-5 mr-2" />
              Conectar Loja Shopify
            </Button>
            
            <Button 
              onClick={() => navigate('/Dashboard')}
              variant="outline"
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Voltar ao Dashboard
            </Button>
          </div>
          
          <div className="pt-4 border-t border-gray-700">
            <p className="text-xs text-gray-500">
              Você precisará do nome da sua loja e um token de acesso da API.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}