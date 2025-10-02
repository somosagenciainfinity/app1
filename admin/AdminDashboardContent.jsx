
import React, { useState, useEffect, useCallback } from "react";
import { User } from "@/api/entities";
import { BulkOperation } from "@/api/entities";
import { SystemMetric } from "@/api/entities";
import { AuditLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { 
  Users, 
  Activity, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  BarChart3,
  Calendar,
  Target
} from "lucide-react";

export default function AdminDashboardContent() {
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    newUsersWeek: 0,
    newUsersMonth: 0,
    activeUsers: 0,
    totalOperations: 0,
    completedOperations: 0,
    failedOperations: 0,
    processingOperations: 0,
    successRate: 0
  });

  const [chartData, setChartData] = useState({
    userGrowth: [],
    operationsByStatus: [],
    operationsByType: [],
    activityTimeline: []
  });

  const [recentActivities, setRecentActivities] = useState([]);
  const [topUsers, setTopUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const prepareChartData = useCallback((users, operations) => {
    // Dados do chart de crescimento de usuários
    const userGrowthData = [];
    const operationsStatusData = [];
    
    // Preparar dados dos últimos 30 dias
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayLabel = date.getDate().toString();
      
      const usersOnDay = users.filter(u => {
        const userDate = new Date(u.created_date);
        return userDate.toDateString() === date.toDateString();
      }).length;
      
      userGrowthData.push({
        day: dayLabel,
        users: usersOnDay
      });
    }

    // Dados por status
    const statusCounts = {};
    operations.forEach(op => {
      statusCounts[op.status] = (statusCounts[op.status] || 0) + 1;
    });

    Object.entries(statusCounts).forEach(([status, count]) => {
      operationsStatusData.push({
        name: status,
        value: count,
        color: status === 'completed' ? '#10b981' : status === 'failed' ? '#ef4444' : '#f59e0b'
      });
    });

    setChartData({
      userGrowth: userGrowthData,
      operationsByStatus: operationsStatusData,
      operationsByType: [], // Keep as empty for now, as no chart for this type is implemented
      activityTimeline: [] // Keep as empty for now
    });
  }, []); // prepareChartData only depends on its arguments, not external state

  const loadDashboardData = useCallback(async () => {
    try {
      const users = await User.list();
      const operations = await BulkOperation.list("-created_date", 100);
      const auditLogs = await AuditLog.list("-created_date", 50);

      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const newUsersWeek = users.filter(u => new Date(u.created_date) >= weekAgo).length;
      const newUsersMonth = users.filter(u => new Date(u.created_date) >= monthAgo).length;
      const activeUsers = users.filter(u => u.status === 'active').length;

      const completedOps = operations.filter(op => op.status === 'completed').length;
      const failedOps = operations.filter(op => op.status === 'failed').length;
      const processingOps = operations.filter(op => op.status === 'processing').length;
      const successRate = operations.length > 0 ? (completedOps / operations.length) * 100 : 0;

      setMetrics({
        totalUsers: users.length,
        newUsersWeek,
        newUsersMonth,
        activeUsers,
        totalOperations: operations.length,
        completedOperations: completedOps,
        failedOperations: failedOps,
        processingOperations: processingOps,
        successRate
      });

      prepareChartData(users, operations);
      
      const userOperationCounts = {};
      operations.forEach(op => {
        const userId = op.created_by;
        userOperationCounts[userId] = (userOperationCounts[userId] || 0) + 1;
      });

      const topUsersList = Object.entries(userOperationCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([userId, count]) => {
          const user = users.find(u => u.email === userId);
          return {
            user: user ? user.full_name || user.email : userId,
            operations: count
          };
        });

      setTopUsers(topUsersList);
      setRecentActivities(auditLogs.slice(0, 10));

    } catch (error) {
      console.error("Erro ao carregar dashboard:", error);
    }
    setIsLoading(false);
  }, [prepareChartData]); // loadDashboardData depends on prepareChartData

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, [loadDashboardData]); // useEffect depends on loadDashboardData

  const StatCard = ({ title, value, icon: Icon, color, subtitle, trend }) => (
    <Card className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-300">{title}</CardTitle>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white mb-1">{value}</div>
        {subtitle && (
          <p className="text-xs text-gray-400 flex items-center gap-1">
            {trend && <TrendingUp className="w-3 h-3" />}
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-16 h-16 text-orange-500 animate-pulse mx-auto mb-4" />
          <p className="text-white text-lg">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Dashboard Administrativo
          </h1>
          <p className="text-gray-400 text-lg">
            Visão geral completa do sistema
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total de Usuários"
            value={metrics.totalUsers.toLocaleString()}
            icon={Users}
            color="text-blue-400"
            subtitle={`+${metrics.newUsersWeek} esta semana`}
            trend={true}
          />
          <StatCard
            title="Usuários Ativos"
            value={metrics.activeUsers.toLocaleString()}
            icon={CheckCircle}
            color="text-green-400"
            subtitle={`${metrics.totalUsers > 0 ? ((metrics.activeUsers / metrics.totalUsers) * 100).toFixed(1) : 0}% do total`}
          />
          <StatCard
            title="Total de Operações"
            value={metrics.totalOperations.toLocaleString()}
            icon={Activity}
            color="text-purple-400"
            subtitle={`${metrics.processingOperations} em andamento`}
          />
          <StatCard
            title="Taxa de Sucesso"
            value={`${metrics.successRate.toFixed(1)}%`}
            icon={Target}
            color="text-orange-400"
            subtitle={`${metrics.completedOperations} concluídas`}
            trend={true}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Crescimento de Usuários</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData.userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="day" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="users" 
                    stroke="#F59E0B" 
                    fill="#F59E0B" 
                    fillOpacity={0.2} 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Operações por Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData.operationsByStatus}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={(entry) => `${entry.name}: ${entry.value}`}
                  >
                    {chartData.operationsByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Top Usuários por Operações</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topUsers.map((user, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-gray-800 rounded-lg">
                    <span className="text-gray-300">{user.user}</span>
                    <Badge variant="outline" className="text-orange-400 border-orange-400">
                      {user.operations} ops
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Atividades Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-80 overflow-y-auto custom-scrollbar">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg">
                    <Activity className="w-4 h-4 text-blue-400 mt-1" />
                    <div className="flex-1">
                      <p className="text-gray-300 text-sm">{activity.action || 'Ação não especificada'}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.created_date).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
