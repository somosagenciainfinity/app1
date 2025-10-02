
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Clock, X, AlertCircle, Calendar, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import { API_URL } from '@/components/config/api';

const NotificationCard = ({ notification, onDismiss, onAction }) => {
  const getTaskTypeLabel = (type) => {
    const labels = {
      bulk_edit: "Edição em Massa",
      variant_management: "Gestão de Variantes",
      alt_text: "Alt-Text SEO",
      image_processing: "Processamento de Imagens",
      rename_images: "Renomear Imagens"
    };
    return labels[type] || type;
  };

  const getTimeUntilExecution = (scheduledFor) => {
    const now = new Date();
    const scheduled = new Date(scheduledFor);
    const diffMs = scheduled - now;
    const diffMinutes = Math.round(diffMs / 60000);
    
    if (diffMinutes <= 1) return "em breve";
    if (diffMinutes < 60) return `em ${diffMinutes} minutos`;
    
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `em ${hours}h ${minutes}min`;
  };

  return (
    <Card className="bg-gray-900 border-orange-500/50 shadow-2xl w-96 animate-slide-up">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Bell className="w-5 h-5 text-orange-400" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
            </div>
            <span className="text-sm font-medium text-orange-400">Lembrete de Tarefa</span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDismiss(notification.id)}
            className="h-6 w-6 p-0 hover:bg-gray-800"
          >
            <X className="w-4 h-4 text-gray-400" />
          </Button>
        </div>

        {/* Conteúdo */}
        <div className="space-y-3">
          <div>
            <h4 className="text-white font-semibold text-sm mb-1">
              {notification.task_name}
            </h4>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className="px-2 py-0.5 bg-gray-800 rounded">
                {getTaskTypeLabel(notification.task_type)}
              </span>
              {notification.priority === 'high' && (
                <span className="px-2 py-0.5 bg-red-900/30 text-red-400 rounded">
                  Alta Prioridade
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1 text-gray-300">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>Inicia {getTimeUntilExecution(notification.scheduled_for)}</span>
            </div>
          </div>

          {notification.item_count && (
            <div className="text-xs text-gray-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {notification.item_count} itens para processar
            </div>
          )}

          {/* Ações */}
          <div className="flex gap-2 pt-2 border-t border-gray-800">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDismiss(notification.id)}
              className="flex-1 bg-gray-600 hover:bg-gray-700 border-gray-700"
              style={{ color: 'white' }}
              onMouseEnter={(e) => e.target.style.color = 'white'}
              onMouseLeave={(e) => e.target.style.color = 'white'}
            >
              Dispensar
            </Button>
            <Button
              size="sm"
              onClick={() => onAction(notification)}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
            >
              Ver Detalhes
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function GlobalNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [dismissedNotifications, setDismissedNotifications] = useState(() => {
    // Carregar notificações dispensadas do localStorage
    const saved = localStorage.getItem('dismissed_notifications');
    return saved ? JSON.parse(saved) : [];
  });

  // ✅ CORREÇÃO: Usar useCallback para memoizar a função
  const checkForNotifications = useCallback(async () => {
    try {
      // ✅ ADICIONAR TIMEOUT E MELHOR TRATAMENTO DE ERRO
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      // Usar o endpoint otimizado ao invés de buscar todas as tarefas
      const response = await fetch(`${API_URL}/api/notifications/pending`, {
          signal: controller.signal
      }).finally(() => clearTimeout(timeoutId));
      
      if (!response.ok) {
          console.warn('⚠️ Erro ao buscar notificações:', response.status, response.statusText);
          return;
      }
      
      const data = await response.json();
      const pendingNotifications = data.notifications || [];
      
      // Filtrar apenas as não dispensadas localmente
      const toShow = pendingNotifications.filter(n => 
        !dismissedNotifications.includes(n.task_id)
      );
      
      setNotifications(toShow.map(n => ({
        id: n.task_id,
        task_name: n.task_name,
        task_type: n.task_type,
        scheduled_for: n.scheduled_for,
        priority: n.priority,
        item_count: n.item_count,
        notification_minutes: n.minutes_before,
        description: n.description
      })));
      
    } catch (error) {
      // ✅ SILENCIOSO - NÃO LOGAR ERROS DE CONEXÃO PARA NÃO POLUIR CONSOLE
      if (error.name !== 'AbortError' && !error.message.includes('Failed to fetch')) {
          console.error('Erro ao verificar notificações:', error);
      }
    }
  }, [dismissedNotifications]); // ✅ Dependência correta

  // ✅ CORREÇÃO: useEffect com dependências corretas
  useEffect(() => {
    // Verificar imediatamente
    checkForNotifications();
    
    // Configurar polling
    const interval = setInterval(checkForNotifications, 30000); // 30 segundos
    
    return () => clearInterval(interval);
  }, [checkForNotifications]); // ✅ Agora está correto com useCallback

  // Salvar notificações dispensadas no localStorage
  useEffect(() => {
    localStorage.setItem('dismissed_notifications', JSON.stringify(dismissedNotifications));
  }, [dismissedNotifications]);

  const handleDismiss = (notificationId) => {
    setDismissedNotifications(prev => [...prev, notificationId]);
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    
    // Limpar notificações antigas do localStorage (mais de 24h)
    // A lógica para limpar por tempo aqui precisaria de um timestamp salvo junto com o ID da notificação.
    // Atualmente, apenas adiciona e filtra. Para uma limpeza baseada em tempo, 'dismissed_notifications'
    // precisaria armazenar objetos {id: ..., timestamp: ...} e filtrar com base no timestamp.
    // Por simplicidade, o array atual é tratado como uma lista de IDs a serem ignorados.
    // const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    // const recentDismissed = dismissedNotifications.filter(id => {
    //   // Este filtro precisaria do timestamp
    //   return true;
    // });
    // localStorage.setItem('dismissed_notifications', JSON.stringify(recentDismissed));
  };

  const handleAction = (notification) => {
    // Navegar para tarefas agendadas
    navigate('/TasksScheduled');
    // Dispensar a notificação
    handleDismiss(notification.id);
  };

  // Limpar notificações antigas ao iniciar (tarefas já executadas)
  useEffect(() => {
    const clearOldDismissals = () => {
      // Esta função é mais um placeholder. Para limpar realmente "notificações antigas"
      // que já foram executadas, o backend precisaria de um status 'completed' ou 'dismissed_by_system'
      // e o frontend precisaria remover esses IDs da lista 'dismissedNotifications' no localStorage.
      // Atualmente, ele apenas mantém o que já está lá ou o que o usuário dispensou.
      // O objetivo original do comentário parecia ser a limpeza de IDs dispensados que não são mais relevantes.
      // Sem um timestamp associado a cada dispensa ou um ID de tarefa que expire, essa limpeza é complexa.
      // Por agora, vamos manter a lógica atual que apenas reavalia a lista sem realmente limpar "antigos"
      // a menos que o backend pare de retornar esses IDs.
      const now = new Date();
      const validDismissals = dismissedNotifications.filter(taskId => {
        // Se quiséssemos limpar, precisaríamos de uma forma de saber se a tarefa ainda está pendente ou não.
        // Por exemplo, poderíamos ter uma lista de tarefas ativas do backend e remover as que não estão lá.
        // Como não temos essa informação aqui, todos os IDs dispensados são considerados "válidos" para não mostrar novamente.
        return true;
      });
      
      if (validDismissals.length !== dismissedNotifications.length) {
        setDismissedNotifications(validDismissals);
      }
    };
    
    clearOldDismissals();
    // Limpar a cada 6 horas (manter este intervalo mesmo que a lógica de limpeza seja simples)
    const cleanupInterval = setInterval(clearOldDismissals, 6 * 60 * 60 * 1000);
    
    return () => clearInterval(cleanupInterval);
  }, [dismissedNotifications]); // ✅ Adicionada dependência

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-3">
      {notifications.slice(0, 3).map((notification, index) => (
        <div
          key={notification.id}
          style={{
            animation: `slideUp 0.3s ease-out ${index * 0.1}s both`
          }}
        >
          <NotificationCard
            notification={notification}
            onDismiss={handleDismiss}
            onAction={handleAction}
          />
        </div>
      ))}
      
      {notifications.length > 3 && (
        <div className="text-center">
          <Button
            size="sm"
            onClick={() => navigate('/TasksScheduled')}
            className="bg-gray-800 hover:bg-gray-700 text-gray-300"
          >
            +{notifications.length - 3} outras notificações
          </Button>
        </div>
      )}
    </div>
  );
}

// Adicionar estilos de animação
const style = document.createElement('style');
style.textContent = `
  @keyframes slideUp {
    from {
      transform: translateY(100%);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
  
  .animate-slide-up {
    animation: slideUp 0.3s ease-out;
  }
`;
document.head.appendChild(style);
