import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  Utensils,
  Clock, 
  CheckCircle2, 
  ChefHat,
  ShoppingBag,
  Bell,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Timer,
  Package,
  ThumbsUp,
  Flame
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace('https://', 'wss://').replace('http://', 'ws://');

const TIMELINE_STEPS = [
  { key: 'pending', label: 'Order Received', icon: ShoppingBag },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: CheckCircle2 },
];

const mapToDisplayStatus = (status) => {
  if (status === 'preparing') return 'preparing';
  if (status === 'ready' || status === 'completed' || status === 'paid') return 'ready';
  return 'pending';
};

const CustomerDisplay = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order');
  
  const [order, setOrder] = useState(null);
  const [queueOrders, setQueueOrders] = useState([]);
  const [waitTime, setWaitTime] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [specials, setSpecials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [previousStatus, setPreviousStatus] = useState(null);
  const [statusBlink, setStatusBlink] = useState(false);
  const activeOrderCardRef = useRef(null);
  
  // Fetch order data
  const fetchOrder = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await axios.get(`${API_URL}/api/orders/${orderId}`, { withCredentials: true });
      const newOrder = response.data;
      
      // Check if status changed to ready stage (supports both ready/completed server states)
      if (
        previousStatus &&
        mapToDisplayStatus(previousStatus) !== 'ready' &&
        mapToDisplayStatus(newOrder.status) === 'ready'
      ) {
        playReadyAlert(newOrder.id);
        setShowFeedback(true);
      }
      if (previousStatus && previousStatus !== newOrder.status) {
        setStatusBlink(true);
      }
      
      setPreviousStatus(newOrder.status);
      setOrder(newOrder);
    } catch (error) {
      console.error('Error fetching order:', error);
    } finally {
      setLoading(false);
    }
  }, [orderId, previousStatus]);

  const fetchQueue = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/orders/queue/display`, { withCredentials: true });
      setQueueOrders(response.data?.orders || []);
    } catch (error) {
      console.error('Error fetching display queue:', error);
    }
  }, []);

  // Fetch wait time prediction
  const fetchWaitTime = useCallback(async () => {
    if (!orderId) return;
    
    try {
      const response = await axios.get(`${API_URL}/api/ai/wait-time/${orderId}`, { withCredentials: true });
      setWaitTime(response.data);
    } catch (error) {
      console.error('Error fetching wait time:', error);
    }
  }, [orderId]);

  // Fetch recommendations
  const fetchRecommendations = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/ai/customer-recommendations`, { withCredentials: true });
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  }, []);

  // Fetch today's specials
  const fetchSpecials = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/ai/todays-specials`, { withCredentials: true });
      setSpecials(response.data.specials || []);
    } catch (error) {
      console.error('Error fetching specials:', error);
    }
  }, []);

  // Play ready alert
  const playReadyAlert = (orderNum) => {
    if (!soundEnabled) return;
    
    // Play notification sound
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.3;
      
      oscillator.start();
      setTimeout(() => {
        oscillator.frequency.value = 1000;
      }, 200);
      setTimeout(() => {
        oscillator.frequency.value = 1200;
      }, 400);
      setTimeout(() => {
        oscillator.stop();
      }, 600);
    } catch (e) {
      console.log('Audio not supported');
    }
    
    // Text-to-speech
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`Order number ${orderNum?.slice(0, 4)} is ready for pickup!`);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  // WebSocket connection
  useEffect(() => {
    fetchOrder();
    fetchWaitTime();
    fetchQueue();
    fetchRecommendations();
    fetchSpecials();

    let ws;
    const connectWebSocket = () => {
      try {
        ws = new WebSocket(`${WS_URL}/ws/customer`);
        
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === 'new_order' || data.type === 'order_update' || data.type === 'payment_complete') {
            fetchQueue();
          }
          if (orderId && data.order_id === orderId) {
            fetchOrder();
            fetchWaitTime();
          }
        };

        ws.onclose = () => {
          setTimeout(connectWebSocket, 3000);
        };
      } catch (error) {
        console.error('WebSocket error:', error);
      }
    };

    connectWebSocket();

    // Polling fallback
    const pollInterval = setInterval(() => {
      fetchOrder();
      fetchWaitTime();
      fetchQueue();
    }, 5000);

    // Promo rotation for idle mode
    const promoInterval = setInterval(() => {
      setPromoIndex(prev => (prev + 1) % Math.max(specials.length, 1));
    }, 5000);

    return () => {
      if (ws) ws.close();
      clearInterval(pollInterval);
      clearInterval(promoInterval);
    };
  }, [orderId, fetchOrder, fetchWaitTime, fetchQueue, fetchRecommendations, fetchSpecials, specials.length]);

  useEffect(() => {
    if (!statusBlink) return;
    const timer = setTimeout(() => setStatusBlink(false), 1800);
    return () => clearTimeout(timer);
  }, [statusBlink]);

  useEffect(() => {
    if (activeOrderCardRef.current) {
      activeOrderCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [orderId, queueOrders, order?.status]);

  // Get current step index
  const getCurrentStepIndex = () => {
    if (!order) return 0;
    const normalizedStatus = mapToDisplayStatus(order.status);
    const index = TIMELINE_STEPS.findIndex(step => step.key === normalizedStatus);
    return index >= 0 ? index : 0;
  };

  // Calculate progress percentage
  const getProgressPercent = () => {
    const currentIndex = getCurrentStepIndex();
    return ((currentIndex + 1) / TIMELINE_STEPS.length) * 100;
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (mapToDisplayStatus(status)) {
      case 'pending': return '#F59E0B';
      case 'preparing': return '#2563EB';
      case 'ready': return '#16A34A';
      default: return '#94A3B8';
    }
  };

  const getQueueStatusClasses = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/30';
      case 'preparing':
        return 'bg-[#2563EB]/15 text-[#1D4ED8] border-[#2563EB]/30';
      case 'ready':
        return 'bg-[#16A34A]/15 text-[#15803D] border-[#16A34A]/30';
      default:
        return 'bg-[#94A3B8]/15 text-[#64748B] border-[#94A3B8]/30';
    }
  };

  const normalizedCurrentStatus = mapToDisplayStatus(order?.status);
  const currentQueueIndex = queueOrders.findIndex((q) => q.id === order?.id);
  const ordersAhead = currentQueueIndex > 0 ? currentQueueIndex : 0;
  const ordersBehind = currentQueueIndex >= 0 ? Math.max(queueOrders.length - currentQueueIndex - 1, 0) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[#2563EB] mx-auto mb-4"></div>
          <p className="text-2xl text-[#475569]">Loading...</p>
        </div>
      </div>
    );
  }

  // IDLE MODE - No active order
  if (!orderId || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-white to-[#F8FAFC]" data-testid="customer-display-idle">
        {/* Header */}
        <div className="p-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#2563EB] flex items-center justify-center">
              <Utensils className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-[#0F172A] font-['Outfit']">SmartServe</h1>
              <p className="text-xl text-[#475569]">Smart Serving, Seamless Dining</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold text-[#0F172A]">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            <p className="text-lg text-[#475569]">{new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>

        {/* Promo Banner */}
        <div className="px-8 mb-8">
          <motion.div
            key={promoIndex}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] rounded-3xl p-8 text-white"
          >
            <div className="flex items-center gap-3 mb-4">
              <Flame className="w-8 h-8" />
              <span className="text-2xl font-semibold">Today's Special Offers!</span>
            </div>
            <p className="text-xl text-white/80">Discover our chef's recommendations and exclusive deals</p>
          </motion.div>
        </div>

        {/* Live Queue in Idle Mode */}
        <div className="px-8 mb-8">
          <Card className="border-2 border-[#E5E7EB]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-3xl font-bold text-[#0F172A] font-['Outfit']">Live Order Queue</h2>
                <span className="text-sm text-[#64748B]">Real-time • FIFO</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {queueOrders.slice(0, 8).map((queueOrder) => (
                  <motion.div
                    key={queueOrder.id}
                    layout
                    initial={{ opacity: 0.8, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-2xl font-semibold text-[#0F172A] font-['Outfit']">
                        #{queueOrder.id?.slice(0, 6).toUpperCase()}
                      </p>
                      <span className={`px-3 py-1 text-sm font-semibold rounded-full border capitalize ${getQueueStatusClasses(queueOrder.status)}`}>
                        {queueOrder.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      {(queueOrder.preview_items || []).slice(0, 2).map((item, idx) => (
                        <img
                          key={`${queueOrder.id}-preview-${idx}`}
                          src={item.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                          alt={item.product_name}
                          className="w-10 h-10 rounded-lg object-cover border border-[#E5E7EB]"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#475569] truncate">
                      {(queueOrder.preview_items || []).slice(0, 2).map((item) => `${item.quantity}x ${item.product_name}`).join(' • ') || 'Order items'}
                    </p>
                    <p className="text-sm text-[#64748B]">
                      {new Date(queueOrder.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </motion.div>
                ))}
                {queueOrders.length === 0 && (
                  <div className="col-span-full rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-[#94A3B8]">
                    No active orders right now
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Specials Grid */}
        <div className="px-8">
          <h2 className="text-3xl font-bold text-[#0F172A] font-['Outfit'] mb-6 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-[#F59E0B]" />
            Featured Items
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <AnimatePresence>
              {specials.map((special, index) => (
                <motion.div
                  key={special.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="border-2 border-[#E5E7EB] hover:border-[#2563EB] transition-all overflow-hidden h-full">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img 
                        src={special.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                        alt={special.name}
                        className="w-full h-full object-cover"
                      />
                      {special.badge && (
                        <div className="absolute top-3 left-3 px-3 py-1 bg-[#DC2626] text-white text-sm font-semibold rounded-full">
                          {special.badge}
                        </div>
                      )}
                      {special.discount_percent && (
                        <div className="absolute top-3 right-3 px-3 py-1 bg-[#16A34A] text-white text-sm font-bold rounded-full">
                          -{special.discount_percent}%
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="text-xl font-semibold text-[#0F172A] mb-2">{special.name}</h3>
                      <p className="text-sm text-[#475569] mb-3">{special.category}</p>
                      <div className="flex items-center gap-3">
                        {special.discounted_price ? (
                          <>
                            <span className="text-2xl font-bold text-[#16A34A]">${special.discounted_price}</span>
                            <span className="text-lg text-[#94A3B8] line-through">${special.original_price}</span>
                          </>
                        ) : (
                          <span className="text-2xl font-bold text-[#2563EB]">${special.price}</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-md border-t border-[#E5E7EB]">
          <div className="flex items-center justify-center gap-8">
            <div className="flex items-center gap-3 text-[#475569]">
              <Users className="w-6 h-6" />
              <span className="text-lg">Place your order at the counter</span>
            </div>
            <div className="w-px h-8 bg-[#E5E7EB]" />
            <div className="flex items-center gap-3 text-[#475569]">
              <Bell className="w-6 h-6" />
              <span className="text-lg">We'll call your number when ready</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ORDER TRACKING MODE
  return (
    <div className="min-h-screen bg-gradient-to-br from-white to-[#F8FAFC] p-8" data-testid="customer-display-active">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#2563EB] flex items-center justify-center">
            <Utensils className="w-7 h-7 text-white" />
          </div>
          <span className="text-3xl font-bold text-[#0F172A] font-['Outfit']">SmartServe</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-3 rounded-xl ${soundEnabled ? 'bg-[#2563EB] text-white' : 'bg-[#F8FAFC] text-[#475569]'}`}
            data-testid="sound-toggle"
          >
            {soundEnabled ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
          </button>
          <div className="text-right">
            <p className="text-xl font-semibold text-[#0F172A]">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Order Status - Left 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Number Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-2 border-[#E5E7EB] overflow-hidden">
              <div 
                className="p-6"
                style={{ backgroundColor: `${getStatusColor(order.status)}15` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg text-[#475569] mb-2">Your Order Number</p>
                    <p className="text-6xl font-bold font-['Outfit']" style={{ color: getStatusColor(order.status) }}>
                      #{order.id?.slice(0, 6).toUpperCase()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg text-[#475569] mb-2">Status</p>
                    <p className="text-3xl font-semibold" style={{ color: getStatusColor(order.status) }}>
                      {mapToDisplayStatus(order.status) === 'ready'
                        ? 'Ready for Pickup'
                        : mapToDisplayStatus(order.status) === 'preparing'
                          ? 'Preparing'
                          : 'Pending'}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Live Status Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-2 border-[#E5E7EB]">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-[#0F172A] mb-6">Live Status Timeline</h3>
                
                {/* Progress Bar */}
                <div className="mb-8">
                  <Progress value={getProgressPercent()} className="h-3" />
                </div>
                
                {/* Steps */}
                <div className="flex justify-between">
                  {TIMELINE_STEPS.map((step, index) => {
                    const currentIndex = getCurrentStepIndex();
                    const isCompleted = index <= currentIndex;
                    const isCurrent = index === currentIndex;
                    
                    return (
                      <motion.div
                        key={step.key}
                        className="flex flex-col items-center"
                        animate={isCurrent ? { scale: [1, 1.05, 1] } : {}}
                        transition={{ repeat: isCurrent ? Infinity : 0, duration: 2 }}
                      >
                        <div 
                          className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-all ${
                            isCompleted 
                              ? 'bg-[#16A34A] text-white' 
                              : 'bg-[#F8FAFC] text-[#94A3B8] border-2 border-[#E5E7EB]'
                          } ${isCurrent ? 'ring-4 ring-[#2563EB]/30 shadow-[0_0_0_8px_rgba(37,99,235,0.1)]' : ''}`}
                        >
                          <step.icon className="w-8 h-8" />
                        </div>
                        <p className={`text-sm font-medium ${isCompleted ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                          {step.label}
                        </p>
                        {isCurrent && (
                          <motion.div
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            className="w-2 h-2 rounded-full bg-[#2563EB] mt-2"
                          />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Order Queue */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="border-2 border-[#E5E7EB]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-semibold text-[#0F172A]">Order Queue</h3>
                  <div className="text-sm text-[#475569]">FIFO</div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                    <p className="text-xs text-[#64748B]">Orders Ahead</p>
                    <p className="text-2xl font-bold text-[#0F172A] font-['Outfit']">{ordersAhead}</p>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                    <p className="text-xs text-[#64748B]">Orders Behind</p>
                    <p className="text-2xl font-bold text-[#0F172A] font-['Outfit']">{ordersBehind}</p>
                  </div>
                </div>

                <div className="max-h-[260px] overflow-y-auto pr-1 space-y-3">
                  {queueOrders.map((queueOrder) => {
                    const isCurrent = queueOrder.id === order?.id;
                    return (
                      <motion.div
                        key={queueOrder.id}
                        ref={isCurrent ? activeOrderCardRef : null}
                        layout
                        initial={{ opacity: 0.8, y: 8 }}
                        animate={
                          isCurrent
                            ? {
                                opacity: 1,
                                scale: statusBlink ? [1, 1.03, 1] : 1
                              }
                            : { opacity: 0.55, scale: 1 }
                        }
                        transition={{ duration: 0.35 }}
                        className={`rounded-xl border p-4 transition-all ${
                          isCurrent
                            ? 'border-[#2563EB] bg-[#EFF6FF] shadow-[0_0_0_2px_rgba(37,99,235,0.25),0_12px_35px_-18px_rgba(37,99,235,0.9)]'
                            : 'border-[#E5E7EB] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xl font-semibold text-[#0F172A] font-['Outfit']">
                              #{queueOrder.id?.slice(0, 6).toUpperCase()}
                            </p>
                            <div className="flex items-center gap-2 mt-2 mb-2">
                              {(queueOrder.preview_items || []).slice(0, 2).map((item, idx) => (
                                <img
                                  key={`${queueOrder.id}-active-preview-${idx}`}
                                  src={item.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                                  alt={item.product_name}
                                  className="w-10 h-10 rounded-lg object-cover border border-[#E5E7EB]"
                                />
                              ))}
                            </div>
                            <p className="text-sm text-[#475569] max-w-[280px] truncate">
                              {(queueOrder.preview_items || []).slice(0, 2).map((item) => `${item.quantity}x ${item.product_name}`).join(' • ') || 'Order items'}
                            </p>
                            <p className="text-sm text-[#64748B]">
                              {new Date(queueOrder.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <span className={`px-3 py-1 text-sm font-semibold rounded-full border capitalize ${getQueueStatusClasses(queueOrder.status)}`}>
                            {queueOrder.status}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                  {queueOrders.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-[#94A3B8]">
                      No active orders in queue
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Wait Time & Kitchen Info */}
          <div className="grid grid-cols-2 gap-6">
            {/* Estimated Wait Time */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-2 border-[#E5E7EB] h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center">
                      <Timer className="w-6 h-6 text-[#F59E0B]" />
                    </div>
                    <div>
                      <p className="text-sm text-[#475569]">Estimated Wait</p>
                      <p className="text-3xl font-bold text-[#0F172A] font-['Outfit']">
                        {normalizedCurrentStatus === 'ready' ? 'Ready!' : `~${waitTime?.estimated_minutes || '...'} min`}
                      </p>
                    </div>
                  </div>
                  {waitTime?.confidence && normalizedCurrentStatus !== 'ready' && (
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#2563EB]" />
                      <span className="text-sm text-[#475569]">AI Prediction • {waitTime.confidence} confidence</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Kitchen Transparency */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="border-2 border-[#E5E7EB] h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
                      <Users className="w-6 h-6 text-[#2563EB]" />
                    </div>
                    <div>
                      <p className="text-sm text-[#475569]">Orders Ahead</p>
                      <p className="text-3xl font-bold text-[#0F172A] font-['Outfit']">
                        {ordersAhead}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#475569] flex items-center gap-2">
                    <ChefHat className="w-4 h-4" />
                    {normalizedCurrentStatus === 'ready'
                      ? 'Please collect your order at counter'
                      : `You are #${currentQueueIndex >= 0 ? currentQueueIndex + 1 : '-'} in active queue`}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Order Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="border-2 border-[#E5E7EB]">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Your Order
                </h3>
                <div className="space-y-3">
                  {order.items?.map((item, index) => (
                    <div 
                      key={index}
                      className="flex items-center justify-between py-3 border-b border-[#E5E7EB] last:border-0"
                    >
                      <div className="flex items-center gap-4">
                        <span className="w-10 h-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center text-lg font-bold text-[#2563EB]">
                          {item.quantity}x
                        </span>
                        <span className="text-lg text-[#0F172A]">{item.product_name}</span>
                      </div>
                      <span className="text-lg font-medium text-[#475569]">
                        ${(item.quantity * item.unit_price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
                  <span className="text-xl font-medium text-[#0F172A]">Total</span>
                  <span className="text-3xl font-bold text-[#2563EB] font-['Outfit']">
                    ${order.total?.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right Sidebar - Recommendations */}
        <div className="space-y-6">
          {/* Recommendations */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="border-2 border-[#E5E7EB]">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                  You Might Also Like
                </h3>
                <div className="space-y-4">
                  {recommendations.slice(0, 4).map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + index * 0.1 }}
                      className="flex items-center gap-4 p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]"
                    >
                      <img 
                        src={item.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                        alt={item.name}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-[#0F172A]">{item.name}</p>
                        <p className="text-sm text-[#475569]">{item.category}</p>
                      </div>
                      <p className="text-lg font-bold text-[#2563EB]">${item.price}</p>
                    </motion.div>
                  ))}
                </div>
                {recommendations.length > 0 && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-[#475569]">
                    <TrendingUp className="w-4 h-4" />
                    <span>Popular with other customers</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Feedback Section */}
          <AnimatePresence>
            {(showFeedback || normalizedCurrentStatus === 'ready') && !feedbackGiven && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Card className="border-2 border-[#16A34A] bg-[#16A34A]/5">
                  <CardContent className="p-6 text-center">
                    <h3 className="text-xl font-semibold text-[#0F172A] mb-4">
                      How was your experience?
                    </h3>
                    <div className="flex justify-center gap-4 mb-4">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          onClick={() => setFeedbackGiven(true)}
                          className="p-3 rounded-xl hover:bg-[#F59E0B]/20 transition-colors"
                          data-testid={`rating-${rating}`}
                        >
                          <Star 
                            className={`w-10 h-10 ${rating <= 4 ? 'text-[#F59E0B]' : 'text-[#E5E7EB]'}`}
                            fill={rating <= 4 ? '#F59E0B' : 'none'}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-sm text-[#475569]">Tap to rate</p>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {feedbackGiven && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card className="border-2 border-[#16A34A] bg-[#16A34A]/5">
                <CardContent className="p-6 text-center">
                  <ThumbsUp className="w-12 h-12 text-[#16A34A] mx-auto mb-3" />
                  <h3 className="text-xl font-semibold text-[#16A34A]">Thank You!</h3>
                  <p className="text-[#475569]">We appreciate your feedback</p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>

      {/* Ready Alert Banner */}
      <AnimatePresence>
        {normalizedCurrentStatus === 'ready' && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-0 left-0 right-0 p-6 bg-[#16A34A] text-white"
          >
            <div className="flex items-center justify-center gap-6">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                <Bell className="w-10 h-10" />
              </motion.div>
              <div className="text-center">
                <p className="text-3xl font-bold font-['Outfit']">Your Order is Ready!</p>
                <p className="text-xl text-white/80">Please collect at the counter</p>
              </div>
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1, delay: 0.5 }}
              >
                <CheckCircle2 className="w-10 h-10" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CustomerDisplay;
