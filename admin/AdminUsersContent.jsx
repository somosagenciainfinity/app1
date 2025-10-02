import React, { useState, useEffect, useCallback } from "react";
import { User } from "@/api/entities";
import { UserSubscription } from "@/api/entities";
import { AuditLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Search,
  Filter,
  UserCog,
  Ban,
  CheckCircle,
  Shield,
  User as UserIcon,
  Clock,
  Loader2,
  CreditCard
} from "lucide-react";

export default function AdminUsersContent() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [filteredSubscriptions, setFilteredSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    freeUsers: 0,
    paidUsers: 0
  });

  const loadSubscriptions = async () => {
    setIsLoading(true);
    try {
      // Buscar TODAS as assinaturas (representa os usuários reais do app)
      const allSubscriptions = await UserSubscription.list();
      setSubscriptions(allSubscriptions);
      
      // Calcular estatísticas baseadas nas assinaturas
      const totalUsers = allSubscriptions.length;
      const activeUsers = allSubscriptions.filter(s => s.status === "active").length;
      const freeUsers = allSubscriptions.filter(s => s.plan_name === "GRATUITO").length;
      const paidUsers = allSubscriptions.filter(s => 
        s.plan_name !== "GRATUITO" && s.status === "active"
      ).length;
      
      setStats({
        totalUsers,
        activeUsers,
        freeUsers,
        paidUsers
      });
    } catch (error) {
      console.error("Erro ao carregar assinaturas:", error);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadSubscriptions();
  }, []);

  const applyFilters = useCallback(() => {
    let filtered = [...subscriptions];

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(sub => 
        (sub.user_email && sub.user_email.toLowerCase().includes(searchLower))
      );
    }

    if (selectedPlan !== "all") {
      filtered = filtered.filter(sub => sub.plan_name === selectedPlan);
    }

    if (selectedStatus !== "all") {
      filtered = filtered.filter(sub => sub.status === selectedStatus);
    }

    setFilteredSubscriptions(filtered);
  }, [subscriptions, searchTerm, selectedPlan, selectedStatus]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  const handleChangeRole = async (userEmail, newRole) => {
    try {
      // Buscar usuário pelo email
      const users = await User.filter({ email: userEmail });
      if (users.length > 0) {
        await User.update(users[0].id, { role: newRole });
        
        // Registrar auditoria
        await AuditLog.create({
          user_id: users[0].id,
          action: "role_changed",
          entity_type: "user",
          entity_id: users[0].id,
          new_values: { role: newRole }
        });
      }
      
      loadSubscriptions();
    } catch (error) {
      console.error("Erro ao alterar role:", error);
      alert("Erro ao alterar permissão do usuário");
    }
  };

  const handleChangeStatus = async (userEmail, newStatus) => {
    try {
      // Buscar usuário pelo email
      const users = await User.filter({ email: userEmail });
      if (users.length > 0) {
        await User.update(users[0].id, { status: newStatus });
        
        // Registrar auditoria
        await AuditLog.create({
          user_id: users[0].id,
          action: "status_changed",
          entity_type: "user",
          entity_id: users[0].id,
          new_values: { status: newStatus }
        });
      }
      
      loadSubscriptions();
    } catch (error) {
      console.error("Erro ao alterar status:", error);
      alert("Erro ao alterar status do usuário");
    }
  };

  const getPlanBadge = (planName) => {
    const planColors = {
      "GRATUITO": "bg-gray-700 text-gray-300 border-gray-600",
      "BASIC": "bg-blue-900 text-blue-300 border-blue-600",
      "PRO": "bg-purple-900 text-purple-300 border-purple-600",
      "MASTER": "bg-orange-900 text-orange-300 border-orange-600"
    };
    
    return (
      <Badge className={`${planColors[planName] || planColors.GRATUITO} border`}>
        <CreditCard className="w-3 h-3 mr-1" />
        {planName}
      </Badge>
    );
  };

  const getRoleBadge = (role) => {
    if (role === "admin") {
      return <Badge className="bg-red-900 text-red-300 border-red-600"><Shield className="w-3 h-3 mr-1" />Admin</Badge>;
    }
    return <Badge className="bg-blue-900 text-blue-300 border-blue-600"><UserIcon className="w-3 h-3 mr-1" />Usuário</Badge>;
  };

  const getStatusBadge = (status) => {
    const colors = {
      active: "bg-green-900 text-green-300 border-green-600",
      inactive: "bg-gray-900 text-gray-300 border-gray-600",
      suspended: "bg-red-900 text-red-300 border-red-600",
      canceled: "bg-orange-900 text-orange-300 border-orange-600",
      past_due: "bg-yellow-900 text-yellow-300 border-yellow-600"
    };
    
    const icons = {
      active: <CheckCircle className="w-3 h-3 mr-1" />,
      inactive: <Clock className="w-3 h-3 mr-1" />,
      suspended: <Ban className="w-3 h-3 mr-1" />,
      canceled: <Ban className="w-3 h-3 mr-1" />,
      past_due: <Clock className="w-3 h-3 mr-1" />
    };
    
    const labels = {
      active: "Ativo",
      inactive: "Inativo",
      suspended: "Suspenso",
      canceled: "Cancelado",
      past_due: "Vencido"
    };

    return (
      <Badge className={`${colors[status] || colors.inactive} border`}>
        {icons[status]}
        {labels[status] || status}
      </Badge>
    );
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <Card className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-colors">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-300">{title}</CardTitle>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white">{value}</div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Gerenciamento de Usuários
          </h1>
          <p className="text-gray-400 text-lg">
            Baseado em assinaturas ativas da plataforma
          </p>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total de Usuários"
            value={stats.totalUsers}
            icon={Users}
            color="text-blue-400"
          />
          <StatCard
            title="Assinaturas Ativas"
            value={stats.activeUsers}
            icon={CheckCircle}
            color="text-green-400"
          />
          <StatCard
            title="Plano Gratuito"
            value={stats.freeUsers}
            icon={UserIcon}
            color="text-gray-400"
          />
          <StatCard
            title="Planos Pagos"
            value={stats.paidUsers}
            icon={CreditCard}
            color="text-orange-400"
          />
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-grow">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-700 text-white"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                  <SelectTrigger className="w-40 bg-gray-800 border-gray-700 text-white">
                    <SelectValue placeholder="Plano" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="all" className="text-white">Todos os Planos</SelectItem>
                    <SelectItem value="GRATUITO" className="text-white">Gratuito</SelectItem>
                    <SelectItem value="BASIC" className="text-white">Basic</SelectItem>
                    <SelectItem value="PRO" className="text-white">Pro</SelectItem>
                    <SelectItem value="MASTER" className="text-white">Master</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-40 bg-gray-800 border-gray-700 text-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="all" className="text-white">Todos</SelectItem>
                    <SelectItem value="active" className="text-white">Ativo</SelectItem>
                    <SelectItem value="canceled" className="text-white">Cancelado</SelectItem>
                    <SelectItem value="past_due" className="text-white">Vencido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Usuários */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <UserCog className="w-5 h-5 text-orange-400" />
              Usuários ({filteredSubscriptions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800 hover:bg-gray-800">
                    <TableHead className="text-gray-300">E-mail</TableHead>
                    <TableHead className="text-gray-300">Plano</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Produtos Processados</TableHead>
                    <TableHead className="text-gray-300">Data Criação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubscriptions.map((subscription) => (
                    <TableRow key={subscription.id} className="border-gray-800 hover:bg-gray-800">
                      <TableCell className="text-white font-medium">
                        {subscription.user_email}
                      </TableCell>
                      <TableCell>{getPlanBadge(subscription.plan_name)}</TableCell>
                      <TableCell>{getStatusBadge(subscription.status)}</TableCell>
                      <TableCell className="text-gray-300">
                        {subscription.products_processed_count || 0}
                      </TableCell>
                      <TableCell className="text-gray-300">
                        {subscription.created_date 
                          ? new Date(subscription.created_date).toLocaleDateString('pt-BR')
                          : "N/A"
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}