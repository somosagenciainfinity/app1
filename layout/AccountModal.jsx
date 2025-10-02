import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Loader2, User, Mail, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ChangePasswordModal from './ChangePasswordModal';
import { userControl } from '@/api/functions';

export default function AccountModal({ isOpen, onClose, currentUser, onUpdate }) {
  const [name, setName] = useState(currentUser?.full_name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  React.useEffect(() => {
    if (currentUser) {
      setName(currentUser.full_name || '');
    }
  }, [currentUser]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Nome não pode estar vazio');
      return;
    }

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await userControl({
        action: 'update_profile',
        data: { name: name.trim() }
      });

      if (response.data.success) {
        setSuccess('Perfil atualizado com sucesso!');
        if (onUpdate) {
          onUpdate({ ...currentUser, full_name: name.trim() });
        }
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        throw new Error(response.data.error || 'Erro ao atualizar perfil');
      }
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      setError(error.message || 'Erro ao atualizar perfil. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <Card className="bg-gray-900 border-gray-700 w-full max-w-md">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-orange-400" />
                  Minha Conta
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 hover:bg-white h-8 w-8 p-0 rounded"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-300">
                  Nome Completo
                </Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                />
              </div>

              {/* Email (somente leitura) */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-300 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  E-mail
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={currentUser?.email || ''}
                  disabled
                  className="bg-gray-800 border-gray-700 text-gray-500 cursor-not-allowed"
                />
                <p className="text-xs text-gray-500">
                  O e-mail NÃO pode ser alterado.
                </p>
              </div>

              {/* Botão Alterar Senha */}
              <div className="pt-2">
                <Button
                  onClick={() => setShowPasswordModal(true)}
                  variant="outline"
                  className="w-full bg-gray-800 border-gray-600 text-white hover:text-white hover:bg-gray-700"
                >
                  <Lock className="w-4 h-4 mr-2 text-white" />
                  Alterar Senha
                </Button>
              </div>

              {/* Mensagens de erro/sucesso */}
              {error && (
                <div className="bg-red-900/20 border border-red-600/30 rounded p-3">
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              {success && (
                <div className="bg-green-900/20 border border-green-600/30 rounded p-3">
                  <p className="text-green-300 text-sm">{success}</p>
                </div>
              )}

              {/* Botões de ação */}
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={onClose}
                  variant="outline"
                  className="flex-1 bg-gray-800 border-gray-600 text-white hover:text-white hover:bg-gray-700"
                  disabled={isSaving}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleSave}
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                  disabled={isSaving || !name.trim() || name === currentUser?.full_name}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    'Salvar Alterações'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Modal de Alteração de Senha */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </AnimatePresence>
  );
}