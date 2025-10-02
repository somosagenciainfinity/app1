import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User } from '@/api/entities';
import { ShopifyConnection } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from '@/components/ui/select';
import { Settings, HelpCircle, UserCircle, Bell, Sun, Moon, LogOut, Store, X, MessageCircle, Link2 } from 'lucide-react';
import AccountModal from './AccountModal';
import { motion, AnimatePresence } from 'framer-motion';

export default function TopNavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  
  // Inicializa com valores do localStorage para evitar piscar
  const [connections, setConnections] = useState(() => {
    const stored = localStorage.getItem('topnav_connections');
    return stored ? JSON.parse(stored) : [];
  });
  
  const [selectedStore, setSelectedStore] = useState(() => {
    const stored = localStorage.getItem('topnav_selected_store');
    return stored ? JSON.parse(stored) : null;
  });
  
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Salva no localStorage sempre que mudar
  useEffect(() => {
    if (connections.length > 0) {
      localStorage.setItem('topnav_connections', JSON.stringify(connections));
    } else {
      localStorage.removeItem('topnav_connections');
    }
  }, [connections]);

  useEffect(() => {
    if (selectedStore) {
      localStorage.setItem('topnav_selected_store', JSON.stringify(selectedStore));
    } else {
      localStorage.removeItem('topnav_selected_store');
    }
  }, [selectedStore]);

  // Carregar usuário atual
  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
      } catch (error) {
        console.error('Erro ao carregar usuário:', error);
      }
    };
    loadUser();
  }, []);

  // Verificar conexão apenas na montagem inicial
  useEffect(() => {
    const checkConnection = async () => {
      const manualConnectionActive = sessionStorage.getItem('manual_connection_active') === 'true';
      
      // Se não tem conexão manual ativa, limpa tudo
      if (!manualConnectionActive) {
        setConnections([]);
        setSelectedStore(null);
        localStorage.removeItem('topnav_connections');
        localStorage.removeItem('topnav_selected_store');
        return;
      }

      // Se já tem dados no state (do localStorage), não precisa recarregar
      if (selectedStore && connections.length > 0) {
        return;
      }

      // Só carrega do banco se não tem nada no state
      try {
        const conns = await ShopifyConnection.list();
        if (conns && conns.length > 0) {
          setConnections(conns);
          setSelectedStore(conns[0]);
        }
      } catch (error) {
        console.error('Erro ao carregar conexões:', error);
      }
    };

    checkConnection();
  }, []); // Só executa uma vez

  // Listener APENAS para os eventos de conexão/desconexão
  useEffect(() => {
    const handleConnectionChange = (event) => {
      console.log('🔄 Evento de mudança de conexão recebido:', event.detail);
      
      if (event.detail) {
        if (event.detail.connected && event.detail.store) {
          // Conexão estabelecida - atualiza imediatamente
          setConnections([event.detail.store]);
          setSelectedStore(event.detail.store);
        } else if (!event.detail.connected) {
          // Desconexão - limpa imediatamente
          setConnections([]);
          setSelectedStore(null);
          localStorage.removeItem('topnav_connections');
          localStorage.removeItem('topnav_selected_store');
        }
      }
    };

    window.addEventListener('shopify-connection-changed', handleConnectionChange);
    return () => {
      window.removeEventListener('shopify-connection-changed', handleConnectionChange);
    };
  }, []);

  const handleStoreChange = (storeId) => {
    const store = connections.find(c => c.id === storeId);
    setSelectedStore(store);
  };

  const handleSupport = () => {
    window.open('https://wa.me/5519995986409?text=Olá, preciso de suporte!', '_blank');
  };

  const handleLogout = async () => {
    try {
      await User.logout();
      localStorage.clear();
      sessionStorage.clear();
      navigate('/');
      window.location.reload();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const LogoutConfirmModal = () => (
    <AnimatePresence>
      {showLogoutConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-md w-full mx-4"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Confirmar Saída</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowLogoutConfirm(false)}
                className="text-gray-400 hover:text-white h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-gray-300 mb-6">
              Deseja realmente sair da aplicação?
            </p>
            <div className="flex justify-end gap-3">
              <Button
                onClick={() => setShowLogoutConfirm(false)}
                variant="outline"
                className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  handleLogout();
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Sair
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Verifica se está conectado
  const manualConnectionActive = sessionStorage.getItem('manual_connection_active') === 'true';
  const isConnected = manualConnectionActive && selectedStore !== null && connections.length > 0;

  return (
    <>
      <div className="sticky top-0 z-40 bg-gray-900 border-b border-gray-800 shadow-lg">
        <div className="flex items-center justify-between h-16 px-6">
          {/* Seletor de Loja ou Indicador */}
          <div className="flex items-center gap-6">
            {isConnected ? (
              <div className="hidden md:block">
                <Select value={selectedStore?.id} onValueChange={handleStoreChange}>
                  <SelectTrigger className="w-48 bg-gray-800 border-gray-700 text-white">
                    <div className="flex items-center gap-2">
                      <Store className="w-4 h-4 text-orange-400" />
                      <SelectValue>
                        {selectedStore?.store_info?.name || selectedStore?.store_name || 'Selecione a loja'}
                      </SelectValue>
                    </div>
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {connections.map(conn => (
                      <SelectItem key={conn.id} value={conn.id} className="text-white">
                        {conn.store_info?.name || conn.store_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2 opacity-50">
                <Store className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-500">Loja Desconectada</span>
              </div>
            )}
          </div>

          {/* Menu de Usuário */}
          <div className="flex items-center gap-2">
            {/* Conectar Loja */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/Connection')}
              className="text-gray-400 hover:text-white hover:bg-gray-800"
              title="Conectar Loja"
            >
              <Link2 className="w-5 h-5" />
            </Button>

            {/* Suporte WhatsApp */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSupport}
              className="text-gray-400 hover:text-white hover:bg-gray-800"
              title="Falar com Suporte"
            >
              <MessageCircle className="w-5 h-5" />
            </Button>

            {/* Menu do Usuário */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 text-gray-300 hover:text-white hover:bg-gray-800"
                >
                  <UserCircle className="w-5 h-5" />
                  <span className="hidden md:block">{currentUser?.full_name || 'Usuário'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 bg-gray-800 border-gray-700" align="end">
                <DropdownMenuLabel className="text-white">
                  Minha Conta
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-gray-700" />
                <DropdownMenuItem
                  onClick={() => setShowAccountModal(true)}
                  className="text-gray-300 hover:text-white hover:bg-gray-700 cursor-pointer"
                >
                  <UserCircle className="w-4 h-4 mr-2" />
                  Editar Perfil
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-gray-700" />
                <DropdownMenuItem
                  onClick={() => setShowLogoutConfirm(true)}
                  className="text-red-400 hover:text-red-300 hover:bg-gray-700 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AccountModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        currentUser={currentUser}
        onUpdate={(updatedUser) => setCurrentUser(updatedUser)}
      />
      <LogoutConfirmModal />
    </>
  );
}