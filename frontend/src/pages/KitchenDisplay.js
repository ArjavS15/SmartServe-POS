import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  ChefHat, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace('https://', 'wss://').replace('http://', 'ws://');

const KitchenDisplay = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/kitchen/orders`, { withCredentials: true });
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching kitchen orders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();

    // WebSocket connection
    let ws;
    const connectWebSocket = () => {
      try {
        ws = new WebSocket(`${WS_URL}/ws/kitchen`);
        
        ws.onopen = () => {
          setConnected(true);
          console.log('Kitchen WebSocket connected');
        };

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          console.log('Kitchen WS message:', data);
          
          if (data.type === 'new_order' || data.type === 'order_update') {
            fetchOrders();
          }
        };

        ws.onclose = () => {
          setConnected(false);
          console.log('Kitchen WebSocket disconnected, reconnecting...');
          setTimeout(connectWebSocket, 3000);
        };

        ws.onerror = (error) => {
          console.error('Kitchen WebSocket error:', error);
        };
      } catch (error) {
        console.error('WebSocket connection error:', error);
      }
    };

    connectWebSocket();

    // Polling fallback
    const pollInterval = setInterval(fetchOrders, 10000);

    return () => {
      if (ws) ws.close();
      clearInterval(pollInterval);
    };
  }, [fetchOrders]);

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await axios.put(
        `${API_URL}/api/kitchen/orders/${orderId}/status`,
        { status: newStatus },
        { withCredentials: true }
      );
      fetchOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const getOrdersByStatus = (status) => {
    return orders.filter(order => order.status === status);
  };

  const getOrdersByStatuses = (statuses) => {
    return orders.filter(order => statuses.includes(order.status));
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getTimeSince = (timestamp) => {
    const minutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes === 1) return '1 min ago';
    return `${minutes} mins ago`;
  };

  const OrderCard = ({ order, showAction, actionLabel, onAction }) => (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="mb-4"
    >
      <Card className="border border-[#E5E7EB] bg-white overflow-hidden">
        <CardContent className="p-0">
          {/* Header */}
          <div className="p-4 bg-[#F8FAFC] border-b border-[#E5E7EB]">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#0F172A] font-['Outfit']">
                  Order #{order.id?.slice(0, 8)}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {order.is_online ? (
                    <>
                      <Badge className="bg-[#2563EB]/10 text-[#2563EB]">Online Order</Badge>
                      <Badge className="bg-[#8B5CF6]/10 text-[#8B5CF6] capitalize">{order.order_type}</Badge>
                    </>
                  ) : (
                    <Badge className="bg-[#94A3B8]/10 text-[#475569]">Table Order</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 text-sm text-[#475569]">
                  <Clock className="w-4 h-4" />
                  <span>{formatTime(order.created_at)}</span>
                  <span className="text-[#94A3B8]">•</span>
                  <span className="text-[#F59E0B]">{getTimeSince(order.created_at)}</span>
                </div>
              </div>
              <Badge className={`${
                (order.status === 'sent' || order.status === 'pending') ? 'bg-[#F59E0B]/10 text-[#F59E0B]' :
                order.status === 'preparing' ? 'bg-[#2563EB]/10 text-[#2563EB]' :
                order.status === 'ready' ? 'bg-[#8B5CF6]/10 text-[#8B5CF6]' :
                'bg-[#16A34A]/10 text-[#16A34A]'
              }`}>
                {order.status}
              </Badge>
            </div>
          </div>

          {/* Items */}
          <div className="p-4">
            <div className="space-y-2">
              {order.items?.map((item, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between py-2 border-b border-[#E5E7EB] last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center text-sm font-semibold text-[#2563EB]">
                      {item.quantity}x
                    </span>
                    <span className="font-medium text-[#0F172A]">{item.product_name}</span>
                  </div>
                  {item.notes && (
                    <span className="text-sm text-[#F59E0B]">{item.notes}</span>
                  )}
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="mt-3 p-2 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#475569]">
                Notes: {order.notes}
              </div>
            )}

            {/* Action Button */}
            {showAction && (
              <Button
                onClick={() => onAction(order.id)}
                className="w-full mt-4 h-12 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium"
                data-testid={`kitchen-action-${order.id}`}
              >
                {actionLabel}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#F8FAFC]" data-testid="kitchen-display">
      {/* Header */}
      <div className="p-6 bg-white border-b border-[#E5E7EB]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#2563EB] flex items-center justify-center">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-[#0F172A] font-['Outfit']">Kitchen Display</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`}></span>
                <span className="text-sm text-[#475569]">
                  {connected ? 'Real-time updates active' : 'Reconnecting...'}
                </span>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={fetchOrders}
            className="border-[#E5E7EB]"
            data-testid="kitchen-refresh-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex-1 p-6 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
          {/* To Cook Column */}
          <div className="flex flex-col bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="p-4 bg-[#F59E0B]/10 border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#F59E0B]" />
                  <h2 className="font-semibold text-[#0F172A] font-['Outfit']">To Cook</h2>
                </div>
                <span className="px-2 py-1 bg-[#F59E0B] text-white text-sm rounded-full font-medium">
                  {getOrdersByStatuses(['sent', 'pending']).length}
                </span>
              </div>
            </div>
            <ScrollArea className="flex-1 p-4">
              <AnimatePresence>
                {getOrdersByStatuses(['sent', 'pending']).map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    showAction
                    actionLabel="Start Preparing"
                    onAction={(id) => updateOrderStatus(id, 'preparing')}
                  />
                ))}
              </AnimatePresence>
              {getOrdersByStatuses(['sent', 'pending']).length === 0 && (
                <div className="text-center py-12 text-[#94A3B8]">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No orders waiting</p>
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Preparing Column */}
          <div className="flex flex-col bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="p-4 bg-[#2563EB]/10 border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ChefHat className="w-5 h-5 text-[#2563EB]" />
                  <h2 className="font-semibold text-[#0F172A] font-['Outfit']">Preparing</h2>
                </div>
                <span className="px-2 py-1 bg-[#2563EB] text-white text-sm rounded-full font-medium">
                  {getOrdersByStatus('preparing').length}
                </span>
              </div>
            </div>
            <ScrollArea className="flex-1 p-4">
              <AnimatePresence>
                {getOrdersByStatus('preparing').map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    showAction
                    actionLabel={order.is_online ? 'Mark Ready' : 'Mark Complete'}
                    onAction={(id) => updateOrderStatus(id, order.is_online ? 'ready' : 'completed')}
                  />
                ))}
              </AnimatePresence>
              {getOrdersByStatus('preparing').length === 0 && (
                <div className="text-center py-12 text-[#94A3B8]">
                  <ChefHat className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Nothing being prepared</p>
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Completed Column */}
          <div className="flex flex-col bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="p-4 bg-[#16A34A]/10 border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                  <h2 className="font-semibold text-[#0F172A] font-['Outfit']">Completed</h2>
                </div>
                <span className="px-2 py-1 bg-[#16A34A] text-white text-sm rounded-full font-medium">
                  {getOrdersByStatuses(['ready', 'completed']).length}
                </span>
              </div>
            </div>
            <ScrollArea className="flex-1 p-4">
              <AnimatePresence>
                {getOrdersByStatuses(['ready', 'completed']).map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    showAction={order.is_online && order.status === 'ready'}
                    actionLabel="Mark Complete"
                    onAction={(id) => updateOrderStatus(id, 'completed')}
                  />
                ))}
              </AnimatePresence>
              {getOrdersByStatuses(['ready', 'completed']).length === 0 && (
                <div className="text-center py-12 text-[#94A3B8]">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No completed orders</p>
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KitchenDisplay;
