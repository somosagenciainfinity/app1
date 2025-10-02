import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock, X, AlertTriangle, CheckCircle } from "lucide-react";
import { format, isToday, isPast } from "date-fns";
import { ptBR } from "date-fns/locale";

const TASK_TYPE_LABELS = {
  "bulk_edit": "Edição em Massa",
  "variant_management": "Gerenciamento de Variantes",
  "alt_text": "Otimização de Alt Text SEO",
  "rename_images": "Renomeação de Arquivos",
  "image_processing": "Otimização de Imagens"
};

export default function ScheduleModal({ isOpen, onClose, taskType, taskData, onScheduleSuccess }) {
  const [formData, setFormData] = useState({
    name: `${TASK_TYPE_LABELS[taskType] || 'Tarefa'} - ${format(new Date(), 'dd/MM/yyyy HH:mm')}`,
    description: "",
    scheduledDate: null,
    scheduledTime: "",
    priority: "medium",
    notifyBefore: false,
    notificationTime: "30"
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [showSuccess, setShowSuccess] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Nome da tarefa é obrigatório";
    }

    if (!formData.scheduledDate) {
      newErrors.date = "Data é obrigatória";
    } else if (isPast(formData.scheduledDate) && !isToday(formData.scheduledDate)) {
      newErrors.date = "Data não pode ser anterior a hoje";
    }

    if (!formData.scheduledTime) {
      newErrors.time = "Horário é obrigatório";
    } else {
      const [hours, minutes] = formData.scheduledTime.split(':').map(Number);
      if (isToday(formData.scheduledDate)) {
        const now = new Date();
        const scheduledDateTime = new Date(formData.scheduledDate);
        scheduledDateTime.setHours(hours, minutes);
        
        // Permitir agendamento com pelo menos 1 minuto de antecedência
        const oneMinuteLater = new Date(now.getTime() + 60000);
        if (scheduledDateTime < oneMinuteLater) {
          newErrors.time = "Horário deve ser pelo menos 1 minuto no futuro";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSchedule = async () => {
  if (!validateForm()) return;

  setIsSubmitting(true);
  
  try {
    const [hours, minutes] = formData.scheduledTime.split(':').map(Number);
    const scheduledDateTime = new Date(formData.scheduledDate);
    scheduledDateTime.setHours(hours, minutes, 0, 0);

    // NOVO: Calcular o horário da notificação se estiver habilitada
    let notificationDateTime = null;
    if (formData.notifyBefore) {
      const notificationMinutes = parseInt(formData.notificationTime);
      notificationDateTime = new Date(scheduledDateTime.getTime() - (notificationMinutes * 60000));
      
      console.log(`📱 Notificação configurada para ${notificationMinutes} minutos antes`);
      console.log(`   Execução: ${scheduledDateTime.toLocaleString()}`);
      console.log(`   Notificação: ${notificationDateTime.toLocaleString()}`);
    }

    // Mostrar sucesso imediatamente
    setShowSuccess(true);

    // Aguardar um pouco para mostrar a mensagem de sucesso
    setTimeout(() => {
      if (onScheduleSuccess) {
        // Passar TODOS os formatos possíveis de data para garantir compatibilidade
        onScheduleSuccess({
          // Nomes da tarefa
          name: formData.name,
          taskName: formData.name,
          
          // TODOS os formatos de data possíveis
          scheduledDate: scheduledDateTime.toISOString(),
          scheduled_for: scheduledDateTime.toISOString(),
          scheduledFor: scheduledDateTime.toISOString(),
          dateTime: scheduledDateTime.toISOString(),
          date: scheduledDateTime.toISOString(),
          scheduledDateTime: scheduledDateTime.toISOString(),
          
          // Outros dados
          priority: formData.priority,
          description: formData.description || '',
          
          // AJUSTADO: Dados de notificação completos
          notifications: {
            before_execution: formData.notifyBefore,
            notification_time: parseInt(formData.notificationTime),
            scheduled_at: notificationDateTime ? notificationDateTime.toISOString() : null,
            on_completion: true,
            on_failure: true,
            before_execution_sent: false // Flag para controlar se já foi enviada
          },
          
          // NOVO: Adicionar também no nível raiz para facilitar o acesso no backend
          notification_scheduled_for: notificationDateTime ? notificationDateTime.toISOString() : null,
          
          // Estimativa de duração
          estimated_duration: estimateDuration(taskType, taskData),
          
          // NOVO: Informações adicionais úteis
          task_info: {
            type: taskType,
            items_count: taskData?.itemCount || 
                        taskData?.productIds?.length || 
                        taskData?.images?.length || 
                        taskData?.products?.length || 
                        taskData?.csvData?.length || 0,
            created_at: new Date().toISOString(),
            notification_enabled: formData.notifyBefore,
            notification_minutes: formData.notifyBefore ? parseInt(formData.notificationTime) : null
          }
        });
      }
      
      // Fechar modal e resetar estado
      onClose();
      setShowSuccess(false);
      
      // Resetar formulário
      setFormData({
        name: `${TASK_TYPE_LABELS[taskType] || 'Tarefa'} - ${format(new Date(), 'dd/MM/yyyy HH:mm')}`,
        description: "",
        scheduledDate: null,
        scheduledTime: "",
        priority: "medium",
        notifyBefore: false,
        notificationTime: "30"
      });
      setErrors({});
    }, 2000); // Mostrar mensagem de sucesso por 2 segundos
    
  } catch (error) {
    console.error('Erro ao preparar agendamento:', error);
    setErrors({ submit: 'Erro ao preparar agendamento. Tente novamente.' });
    setShowSuccess(false);
  } finally {
    setIsSubmitting(false);
  }
};

  const estimateDuration = (taskType, taskData) => {
    const itemCount = taskData?.itemCount || 
                     taskData?.productIds?.length || 
                     taskData?.images?.length || 
                     taskData?.products?.length || 1;

    switch (taskType) {
      case 'bulk_edit':
        return Math.max(5, Math.ceil(itemCount * 0.3)); // 0.3 segundos por produto
      case 'variant_management':
        return Math.max(10, Math.ceil(itemCount * 0.5));
      case 'alt_text':
        return Math.max(5, Math.ceil(itemCount * 0.2));
      case 'rename_images':
        return Math.max(10, Math.ceil(itemCount * 0.3));
      case 'image_processing':
        return Math.max(30, Math.ceil(itemCount * 1));
      default:
        return 15;
    }
  };

  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        options.push({
          value: timeString,
          label: timeString
        });
      }
    }
    return options;
  };

  if (!isOpen) return null;

  // Tela de sucesso
  if (showSuccess) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              Tarefa Agendada com Sucesso!
            </h3>
            <p className="text-gray-300 text-sm">
              {formData.name}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Formulário principal
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-white flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-blue-400" />
              Agendar {TASK_TYPE_LABELS[taskType] || 'Tarefa'}
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 hover:bg-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Nome da Tarefa */}
          <div className="space-y-2">
            <Label className="text-white font-medium">Nome da Tarefa *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="bg-gray-900 border-gray-600 text-white"
              placeholder="Digite o nome da tarefa..."
            />
            {errors.name && (
              <p className="text-red-400 text-sm flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {errors.name}
              </p>
            )}
          </div>

          {/* Data e Horário */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-white font-medium">Data *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal bg-gray-900 border-gray-600 text-white hover:bg-gray-800 hover:text-white"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-white" />
                    {formData.scheduledDate ? (
                      format(formData.scheduledDate, 'dd/MM/yyyy', { locale: ptBR })
                    ) : (
                      <span className="text-white">Selecione a data</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-gray-800 border-gray-700">
                  <Calendar
                    mode="single"
                    selected={formData.scheduledDate}
                    onSelect={(date) => setFormData(prev => ({ ...prev, scheduledDate: date }))}
                    disabled={(date) => isPast(date) && !isToday(date)}
                    initialFocus
                    locale={ptBR}
                    className="rounded-md"
                    classNames={{
                      months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                      month: "space-y-4",
                      caption: "flex justify-center pt-1 relative items-center",
                      caption_label: "text-sm font-medium text-white",
                      nav: "space-x-1 flex items-center",
                      nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 text-gray-400 hover:text-white hover:bg-white/10 rounded",
                      nav_button_previous: "absolute left-1",
                      nav_button_next: "absolute right-1",
                      table: "w-full border-collapse space-y-1",
                      head_row: "flex",
                      head_cell: "text-gray-400 rounded-md w-9 font-normal text-[0.8rem]",
                      row: "flex w-full mt-2",
                      cell: "text-center text-sm p-0 relative [&:has([aria-selected])]:bg-white [&:has([aria-selected])]:rounded-md first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                      day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 text-gray-300 hover:bg-gray-700 hover:text-white rounded",
                      day_selected: "bg-white text-gray-900 hover:bg-white hover:text-gray-900 focus:bg-white focus:text-gray-900",
                      day_today: "bg-gray-700 text-white",
                      day_outside: "text-gray-500 opacity-50",
                      day_disabled: "text-gray-500 opacity-50",
                      day_range_middle: "aria-selected:bg-gray-700 aria-selected:text-white",
                      day_hidden: "invisible",
                    }}
                  />
                </PopoverContent>
              </Popover>
              {errors.date && (
                <p className="text-red-400 text-sm flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {errors.date}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-white font-medium">Horário *</Label>
              <Select
                value={formData.scheduledTime}
                onValueChange={(value) => setFormData(prev => ({ ...prev, scheduledTime: value }))}
              >
                <SelectTrigger className="bg-gray-900 border-gray-600 text-white">
                  <Clock className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Selecione o horário" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700 max-h-48">
                  {generateTimeOptions().map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="text-white"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.time && (
                <p className="text-red-400 text-sm flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {errors.time}
                </p>
              )}
            </div>
          </div>

          {/* Prioridade */}
          <div className="space-y-2">
            <Label className="text-white font-medium">Prioridade</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
            >
              <SelectTrigger className="bg-gray-900 border-gray-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                <SelectItem value="low" className="text-white">Baixa</SelectItem>
                <SelectItem value="medium" className="text-white">Média</SelectItem>
                <SelectItem value="high" className="text-white">Alta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Descrição */}
          <div className="space-y-2">
            <Label className="text-white font-medium">Descrição (opcional)</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="bg-gray-900 border-gray-600 text-white resize-none"
              placeholder="Adicione detalhes sobre esta tarefa..."
              rows={3}
            />
          </div>

{/* Notificações */}
<div className="space-y-3">
  <div className="flex items-center space-x-2">
    <Checkbox
      id="notify"
      checked={formData.notifyBefore}
      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notifyBefore: checked }))}
      className="border-gray-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=unchecked]:bg-white"
    />
    <Label
      htmlFor="notify"
      className="text-white text-sm"
    >
      Notificar antes da execução
    </Label>
  </div>

  {formData.notifyBefore && (
    <Select
      value={formData.notificationTime}
      onValueChange={(value) => setFormData(prev => ({ ...prev, notificationTime: value }))}
    >
      <SelectTrigger className="bg-gray-900 border-gray-600 text-white w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-gray-800 border-gray-700">
        <SelectItem value="1" className="text-white">1 minuto antes</SelectItem>
        <SelectItem value="5" className="text-white">5 minutos antes</SelectItem>
        <SelectItem value="10" className="text-white">10 minutos antes</SelectItem>
        <SelectItem value="15" className="text-white">15 minutos antes</SelectItem>
        <SelectItem value="30" className="text-white">30 minutos antes</SelectItem>
        <SelectItem value="60" className="text-white">1 hora antes</SelectItem>
        <SelectItem value="120" className="text-white">2 horas antes</SelectItem>
      </SelectContent>
    </Select>
  )}
</div>

          {/* Mensagem de erro geral */}
          {errors.submit && (
            <div className="p-3 bg-red-900/20 rounded-lg border border-red-600/30">
              <p className="text-red-400 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {errors.submit}
              </p>
            </div>
          )}

          {/* Botões de ação */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="bg-gray-600 text-white hover:bg-gray-700 hover:text-white border-0"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSchedule}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Preparando...
                </>
              ) : (
                <>
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  Agendar Tarefa
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}