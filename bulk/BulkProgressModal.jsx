import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Activity, 
  Eye,
  EyeOff,
  ArrowRight,
  AlertTriangle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function BulkProgressModal({ task, isOpen, onClose }) {
  const [showDetails, setShowDetails] = useState(false);
  const navigate = useNavigate();
  
  if (!task) return null;

  const status = task.status || "pending";
  const progress = task.progress || {};
  const results = task.results || [];
  const progressPercentage = progress.percentage || 0;

  const getStatusInfo = () => {
    switch (status) {
      case "processing":
      case "running":
        return {
          icon: <Activity className="w-5 h-5 text-orange-400 animate-spin" />,
          text: "Processando",
          color: "text-orange-400"
        };
      case "completed":
        return {
          icon: <CheckCircle className="w-5 h-5 text-green-400" />,
          text: "Concluído",
          color: "text-green-400"
        };
      case "completed_with_errors":
        return {
          icon: <AlertTriangle className="w-5 h-5 text-yellow-400" />,
          text: "Concluído com Erros",
          color: "text-yellow-400"
        };
      case "failed":
        return {
          icon: <XCircle className="w-5 h-5 text-red-400" />,
          text: "Falhou",
          color: "text-red-400"
        };
      case "cancelled":
        return {
          icon: <XCircle className="w-5 h-5 text-gray-400" />,
          text: "Cancelado",
          color: "text-gray-400"
        };
      default:
        return {
          icon: <Clock className="w-5 h-5 text-gray-400" />,
          text: "Pendente",
          color: "text-gray-400"
        };
    }
  };

  const statusInfo = getStatusInfo();
  const isFinished = ["completed", "failed", "cancelled", "completed_with_errors"].includes(status);

  const StatCard = ({ title, value, color }) => (
    <Card className="bg-gray-800 border-gray-600">
      <CardContent className="p-4 text-center">
        <div className={`text-2xl font-bold ${color}`}>
          {value || 0}
        </div>
        <div className="text-sm text-gray-400">{title}</div>
      </CardContent>
    </Card>
  );

  // Calcular inalterados (total - processados)
  const unchanged = Math.max(0, (progress?.total || 0) - (progress?.processed || 0));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              {statusInfo.icon}
              Sistema de Progresso em Tempo Real
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {task.name || "Edição em Massa"}
                </h3>
                <p className={`text-sm ${statusInfo.color}`}>
                  Status: {statusInfo.text}
                </p>
                {task.error_message && (
                  <p className="text-sm text-red-400 mt-1">
                    Erro: {task.error_message}
                  </p>
                )}
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-white">
                  {progressPercentage}%
                </div>
                <div className="text-sm text-gray-400">
                  {progress?.processed || 0} de {progress?.total || 0}
                </div>
              </div>
            </div>

            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-green-500 h-full transition-all duration-300 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard 
              title="Analisados" 
              value={progress?.processed} 
              color="text-blue-400" 
            />
            <StatCard 
              title="Atualizados" 
              value={progress?.successful} 
              color="text-green-400" 
            />
            <StatCard 
              title="Falharam" 
              value={progress?.failed} 
              color="text-red-400" 
            />
            <StatCard 
              title="Inalterados" 
              value={unchanged}
              color="text-gray-400" 
            />
          </div>

          {results && results.length > 0 && (
            <div>
              <Button
                variant="outline"
                onClick={() => setShowDetails(!showDetails)}
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-800"
              >
                <Eye className="w-4 h-4 mr-2" />
                {showDetails ? "Ocultar Detalhes" : "Ver Detalhes"}
              </Button>

              {showDetails && (
                <div className="mt-4 max-h-64 overflow-y-auto bg-gray-800 rounded-lg">
                  {results.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border-b border-gray-700 last:border-0">
                      <div className="flex-1">
                        <div className="font-medium text-white">
                          {result.product_title || `Produto ${result.product_id}`}
                        </div>
                        <div className="text-sm text-gray-400">
                          {result.message}
                        </div>
                      </div>
                      <Badge 
                        className={`${
                          result.status === 'success' || result.status === 'updated' 
                            ? 'bg-green-900 text-green-300' 
                            : 'bg-red-900 text-red-300'
                        }`}
                      >
                        {result.status === 'success' || result.status === 'updated' ? 'Sucesso' : 'Falha'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button
              onClick={onClose}
              className="bg-gray-600 text-white hover:bg-gray-700 border-0"
            >
              {isFinished ? "Fechar" : "Minimizar"}
            </Button>
            {isFinished && (status === 'completed' || status === 'completed_with_errors') && (
              <Button
                className="bg-orange-600 hover:bg-orange-700 text-white"
                onClick={() => {
                  onClose();
                  navigate('/Products');
                }}
              >
                Ver Produtos
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}