import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  DollarSign, 
  ShoppingCart, 
  TrendingUp, 
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  BarChart3,
  Activity,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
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
  Area,
  AreaChart
} from 'recharts';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [salesTrend, setSalesTrend] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [insights, setInsights] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [summaryRes, trendRes, productsRes, insightsRes, predictionRes] = await Promise.all([
        axios.get(`${API_URL}/api/reports/summary?period=month`, { withCredentials: true }),
        axios.get(`${API_URL}/api/reports/sales-trend?days=7`, { withCredentials: true }),
        axios.get(`${API_URL}/api/reports/top-products?limit=5`, { withCredentials: true }),
        axios.get(`${API_URL}/api/ai/insights`, { withCredentials: true }),
        axios.get(`${API_URL}/api/ai/predict-sales`, { withCredentials: true })
      ]);

      setSummary(summaryRes.data);
      setSalesTrend(trendRes.data);
      setTopProducts(productsRes.data);
      setInsights(insightsRes.data.insights || []);
      setPrediction(predictionRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
    }
  };

  const StatCard = ({ title, value, icon: Icon, trend, trendValue, color, delay }) => (
    <motion.div
      className="h-full"
      variants={itemVariants}
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="h-full border border-[#E5E7EB] bg-white hover:shadow-xl hover:border-[#2563EB]/30 transition-all duration-300 overflow-hidden group">
        <CardContent className="h-full p-6 relative">
          {/* Background decoration */}
          <div 
            className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity duration-500"
            style={{ backgroundColor: color || '#2563EB' }}
          />
          
          <div className="flex items-start justify-between relative">
            <div>
              <p className="text-sm font-medium text-[#475569]">{title}</p>
              <motion.p 
                className="text-3xl font-bold text-[#0F172A] mt-2 font-['Outfit']"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delay * 0.1, duration: 0.5, type: 'spring' }}
              >
                {value}
              </motion.p>
              <div className="mt-2 min-h-[20px]">
                {trend ? (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: delay * 0.1 + 0.2 }}
                    className={`flex items-center gap-1 text-sm ${trend === 'up' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}
                  >
                    {trend === 'up' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    <span className="font-medium">{trendValue}</span>
                  </motion.div>
                ) : (
                  <div aria-hidden="true" className="h-5" />
                )}
              </div>
            </div>
            <motion.div 
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${color || '#2563EB'}15` }}
              whileHover={{ rotate: 10, scale: 1.1 }}
              transition={{ type: 'spring', stiffness: 400 }}
            >
              <Icon className="w-7 h-7" style={{ color: color || '#2563EB' }} />
            </motion.div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 rounded-full border-4 border-[#E5E7EB] border-t-[#2563EB]"
        />
      </div>
    );
  }

  return (
    <motion.div 
      className="p-6 lg:p-8 space-y-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      data-testid="dashboard-page"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#0F172A] font-['Outfit']">Dashboard</h1>
          <p className="text-[#475569] mt-1">Welcome back! Here's your restaurant overview.</p>
        </div>
        <motion.div 
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#16A34A]/10 text-[#16A34A]"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Activity className="w-4 h-4" />
          <span className="text-sm font-medium">Live</span>
        </motion.div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        variants={containerVariants}
      >
        <StatCard
          title="Total Revenue"
          value={`$${summary?.total_sales?.toLocaleString() || '0'}`}
          icon={DollarSign}
          trend="up"
          trendValue="+12% vs last month"
          color="#16A34A"
          delay={0}
        />
        <StatCard
          title="Total Orders"
          value={summary?.total_orders || 0}
          icon={ShoppingCart}
          trend="up"
          trendValue="+8% this month"
          color="#2563EB"
          delay={1}
        />
        <StatCard
          title="Avg. Order Value"
          value={`$${summary?.avg_order_value?.toFixed(2) || '0.00'}`}
          icon={TrendingUp}
          color="#8B5CF6"
          delay={2}
        />
        <StatCard
          title="Today's Orders"
          value={summary?.today_orders || 0}
          icon={Clock}
          color="#F59E0B"
          delay={3}
        />
      </motion.div>

      {/* Charts Row */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        variants={containerVariants}
      >
        {/* Sales Trend Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border border-[#E5E7EB] overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2 border-b border-[#E5E7EB] bg-gradient-to-r from-[#F8FAFC] to-white">
              <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                </div>
                Sales Trend
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesTrend}>
                    <defs>
                      <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis 
                      dataKey="day" 
                      stroke="#94A3B8" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#94A3B8" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '12px',
                        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(value) => [`$${value}`, 'Sales']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="sales" 
                      stroke="#2563EB" 
                      strokeWidth={3}
                      fill="url(#salesGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Prediction Card */}
        <motion.div variants={itemVariants}>
          <Card className="border border-[#E5E7EB] h-full overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2 border-b border-[#E5E7EB] bg-gradient-to-r from-[#F8FAFC] to-white">
              <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
                <motion.div 
                  className="w-8 h-8 rounded-lg bg-[#F59E0B]/10 flex items-center justify-center"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                </motion.div>
                AI Prediction
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <motion.div 
                className="p-6 bg-gradient-to-br from-[#2563EB]/5 to-[#8B5CF6]/5 rounded-2xl border border-[#2563EB]/10"
                whileHover={{ scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <p className="text-sm text-[#475569] mb-2">Tomorrow's Predicted Sales</p>
                <motion.p 
                  className="text-5xl font-bold gradient-text font-['Outfit']"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, type: 'spring' }}
                >
                  ${prediction?.prediction?.toLocaleString() || '0'}
                </motion.p>
                <div className="flex items-center gap-2 mt-4">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                    prediction?.confidence === 'high' ? 'bg-[#16A34A]/10 text-[#16A34A]' :
                    prediction?.confidence === 'medium' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' :
                    'bg-[#94A3B8]/10 text-[#94A3B8]'
                  }`}>
                    {prediction?.confidence || 'N/A'} confidence
                  </span>
                </div>
              </motion.div>
              
              <div className="flex items-center gap-3 p-4 bg-[#F8FAFC] rounded-xl">
                <Zap className="w-5 h-5 text-[#2563EB]" />
                <p className="text-sm text-[#475569]">
                  Based on <span className="font-semibold text-[#0F172A]">{prediction?.based_on_days || 0} days</span> of data
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Bottom Row */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        variants={containerVariants}
      >
        {/* Top Products */}
        <motion.div variants={itemVariants}>
          <Card className="border border-[#E5E7EB] overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2 border-b border-[#E5E7EB] bg-gradient-to-r from-[#F8FAFC] to-white">
              <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit']">
                Top Products
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducts.slice(0, 5)} layout="vertical">
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="100%" stopColor="#8B5CF6" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={true} vertical={false} />
                    <XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis 
                      type="category" 
                      dataKey="name" 
                      stroke="#94A3B8" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                      width={100}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '12px'
                      }}
                    />
                    <Bar dataKey="quantity" fill="url(#barGradient)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Insights */}
        <motion.div variants={itemVariants}>
          <Card className="border border-[#E5E7EB] overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2 border-b border-[#E5E7EB] bg-gradient-to-r from-[#F8FAFC] to-white">
              <CardTitle className="text-lg font-semibold text-[#0F172A] font-['Outfit'] flex items-center gap-2">
                <motion.div 
                  className="w-8 h-8 rounded-lg bg-[#8B5CF6]/10 flex items-center justify-center"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Sparkles className="w-4 h-4 text-[#8B5CF6]" />
                </motion.div>
                AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <AnimatePresence>
                  {insights.length > 0 ? (
                    insights.map((insight, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ x: 5 }}
                        className="p-4 bg-gradient-to-r from-[#F8FAFC] to-white rounded-xl border border-[#E5E7EB] hover:border-[#2563EB]/30 hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            insight.type === 'sales' ? 'bg-[#2563EB]/10' :
                            insight.type === 'product' ? 'bg-[#16A34A]/10' :
                            insight.type === 'trend' ? 'bg-[#F59E0B]/10' :
                            'bg-[#8B5CF6]/10'
                          }`}>
                            {insight.type === 'sales' && <DollarSign className="w-5 h-5 text-[#2563EB]" />}
                            {insight.type === 'product' && <ShoppingCart className="w-5 h-5 text-[#16A34A]" />}
                            {insight.type === 'trend' && <TrendingUp className="w-5 h-5 text-[#F59E0B]" />}
                            {insight.type === 'ai' && <Sparkles className="w-5 h-5 text-[#8B5CF6]" />}
                          </div>
                          <div>
                            <p className="font-semibold text-[#0F172A]">{insight.title}</p>
                            <p className="text-sm text-[#475569] mt-1 leading-relaxed">{insight.description}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-[#94A3B8]">
                      <motion.div
                        animate={{ y: [0, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      </motion.div>
                      <p className="font-medium">No insights available yet</p>
                      <p className="text-sm mt-1">Complete more orders to generate insights</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
