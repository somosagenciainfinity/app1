import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Package } from 'lucide-react';

export default function LoadingProgress({ progress, message = "Carregando produtos..." }) {
  const percentage = progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 0;

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardContent className="p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="relative">
            <Package className="w-16 h-16 text-orange-400" />
            <Loader2 className="w-6 h-6 absolute -top-2 -right-2 text-orange-400 animate-spin" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h3 className="text-2xl font-bold text-white">{message}</h3>
          <p className="text-gray-400">
            Sistema de paginação automática ativo - carregando TODOS os produtos.
          </p>
        </div>
        
        <div className="space-y-3">
          <Progress value={percentage} className="w-full h-4" />
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">
              {progress.loaded.toLocaleString()} de {progress.total.toLocaleString()} produtos
            </span>
            <span className="font-bold text-white">
              {percentage}%
            </span>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}