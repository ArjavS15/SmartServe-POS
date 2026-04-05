import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { 
  Search, 
  Filter,
  Eye,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const OrdersListPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    try {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const response = await axios.get(`${API_URL}/api/orders${params}`, { withCredentials: true });
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const configs = {
      created: { color: 'bg-[#94A3B8]/10 text-[#94A3B8]', label: 'Created' },
      sent: { color: 'bg-[#F59E0B]/10 text-[#F59E0B]', label: 'Sent to Kitchen' },
      preparing: { color: 'bg-[#2563EB]/10 text-[#2563EB]', label: 'Preparing' },
      completed: { color: 'bg-[#16A34A]/10 text-[#16A34A]', label: 'Completed' },
      paid: { color: 'bg-[#16A34A]/10 text-[#16A34A]', label: 'Paid' },
      cancelled: { color: 'bg-[#DC2626]/10 text-[#DC2626]', label: 'Cancelled' },
    };
    const config = configs[status] || configs.created;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredOrders = orders.filter(order => {
    if (!searchQuery) return true;
    return order.id.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8" data-testid="orders-list-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit']">Orders</h1>
          <p className="text-[#475569] mt-1">View and manage all orders</p>
        </div>
        <Button
          onClick={() => navigate('/tables')}
          className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          data-testid="new-order-btn"
        >
          New Order
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
          <Input
            type="text"
            placeholder="Search by order ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 border-[#E5E7EB]"
            data-testid="order-search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] border-[#E5E7EB]" data-testid="status-filter">
            <Filter className="w-4 h-4 mr-2 text-[#475569]" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Orders</SelectItem>
            <SelectItem value="created">Created</SelectItem>
            <SelectItem value="sent">Sent to Kitchen</SelectItem>
            <SelectItem value="preparing">Preparing</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16">
          <AlertCircle className="w-16 h-16 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-lg text-[#475569]">No orders found</p>
          <p className="text-sm text-[#94A3B8]">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card 
                className="border border-[#E5E7EB] cursor-pointer hover:border-[#2563EB]/50 hover:shadow-md transition-all"
                onClick={() => navigate(`/orders/${order.id}`)}
                data-testid={`order-card-${order.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] flex items-center justify-center">
                        {order.status === 'paid' ? (
                          <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
                        ) : (
                          <Clock className="w-6 h-6 text-[#475569]" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-[#0F172A] font-['Outfit']">
                          Order #{order.id?.slice(0, 8)}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-sm text-[#475569]">{formatDate(order.created_at)}</span>
                          <span className="text-[#E5E7EB]">•</span>
                          <span className="text-sm text-[#475569]">{order.items?.length || 0} items</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xl font-bold text-[#0F172A] font-['Outfit']">
                          ${order.total?.toFixed(2)}
                        </p>
                        {getStatusBadge(order.status)}
                      </div>
                      <Eye className="w-5 h-5 text-[#94A3B8]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersListPage;
