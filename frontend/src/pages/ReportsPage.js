import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { 
  Calendar as CalendarIcon, 
  Download, 
  TrendingUp,
  Clock,
  DollarSign,
  ShoppingCart,
  BarChart3
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const COLORS = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#8B5CF6', '#06B6D4'];

const ReportsPage = () => {
  const [period, setPeriod] = useState('week');
  const [summary, setSummary] = useState(null);
  const [salesTrend, setSalesTrend] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, [period]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [summaryRes, trendRes, productsRes, peakRes, anomalyRes] = await Promise.all([
        axios.get(`${API_URL}/api/reports/summary?period=${period}`, { withCredentials: true }),
        axios.get(`${API_URL}/api/reports/sales-trend?days=${period === 'week' ? 7 : period === 'month' ? 30 : 1}`, { withCredentials: true }),
        axios.get(`${API_URL}/api/reports/top-products?limit=6`, { withCredentials: true }),
        axios.get(`${API_URL}/api/reports/peak-hours`, { withCredentials: true }),
        axios.get(`${API_URL}/api/ai/anomalies`, { withCredentials: true })
      ]);

      setSummary(summaryRes.data);
      setSalesTrend(trendRes.data);
      setTopProducts(productsRes.data);
      
      // Format peak hours for chart
      const formattedPeakHours = peakRes.data.filter(h => h.orders > 0).map(h => ({
        hour: `${h.hour}:00`,
        orders: h.orders,
        revenue: h.revenue
      }));
      setPeakHours(formattedPeakHours);
      
      setAnomalies(anomalyRes.data.anomalies || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, subtitle }) => (
    <Card className="border border-[#E5E7EB]">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-[#475569]">{title}</p>
            <p className="text-3xl font-semibold text-[#0F172A] mt-2 font-['Outfit']">{value}</p>
            {subtitle && <p className="text-sm text-[#94A3B8] mt-1">{subtitle}</p>}
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
            <Icon className="w-6 h-6 text-[#2563EB]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="reports-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit']">Reports & Analytics</h1>
          <p className="text-[#475569] mt-1">Track your restaurant's performance</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[140px] border-[#E5E7EB]" data-testid="period-select">
              <CalendarIcon className="w-4 h-4 mr-2 text-[#475569]" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={`$${summary?.total_sales?.toLocaleString() || '0'}`}
          icon={DollarSign}
          subtitle={`${period === 'today' ? 'Today' : period === 'week' ? 'This week' : 'This month'}`}
        />
        <StatCard
          title="Total Orders"
          value={summary?.total_orders || 0}
          icon={ShoppingCart}
          subtitle="Completed orders"
        />
        <StatCard
          title="Avg. Order Value"
          value={`$${summary?.avg_order_value?.toFixed(2) || '0.00'}`}
          icon={TrendingUp}
          subtitle="Per transaction"
        />
        <StatCard
          title="Today's Orders"
          value={summary?.today_orders || 0}
          icon={Clock}
          subtitle="Active today"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend */}
        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#2563EB]" />
              Sales Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                    formatter={(value) => [`$${value}`, 'Sales']}
                  />
                  <Line type="monotone" dataKey="sales" stroke="#2563EB" strokeWidth={2} dot={{ fill: '#2563EB' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Peak Hours */}
        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#F59E0B]" />
              Peak Hours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {peakHours.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={peakHours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="hour" stroke="#94A3B8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                    />
                    <Bar dataKey="orders" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-[#94A3B8]">
                  <p>No data available yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit']">
              Top Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length > 0 ? (
              <div className="flex items-start gap-6">
                <div className="w-40 h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topProducts.slice(0, 6)}
                        dataKey="quantity"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={60}
                      >
                        {topProducts.slice(0, 6).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-3">
                  {topProducts.slice(0, 6).map((product, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="text-sm text-[#0F172A]">{product.name}</span>
                      </div>
                      <span className="text-sm font-medium text-[#475569]">{product.quantity} sold</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-40 flex items-center justify-center text-[#94A3B8]">
                <p>No sales data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Anomalies */}
        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#DC2626]" />
              Sales Anomalies
            </CardTitle>
          </CardHeader>
          <CardContent>
            {anomalies.length > 0 ? (
              <div className="space-y-3">
                {anomalies.map((anomaly, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-4 rounded-xl border ${
                      anomaly.type === 'spike' 
                        ? 'bg-[#16A34A]/5 border-[#16A34A]/20' 
                        : 'bg-[#DC2626]/5 border-[#DC2626]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`font-medium ${anomaly.type === 'spike' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                          {anomaly.type === 'spike' ? 'Sales Spike' : 'Sales Drop'}
                        </p>
                        <p className="text-sm text-[#475569]">{anomaly.date}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-[#0F172A]">${anomaly.sales?.toFixed(2)}</p>
                        <p className="text-xs text-[#94A3B8]">{anomaly.deviation}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="h-40 flex items-center justify-center text-[#94A3B8]">
                <div className="text-center">
                  <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No anomalies detected</p>
                  <p className="text-sm">Sales patterns are normal</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsPage;
