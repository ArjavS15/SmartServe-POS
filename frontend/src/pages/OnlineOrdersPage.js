import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Plus, Phone, User, ShoppingBag, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { ScrollArea } from '../components/ui/scroll-area';
import { toast } from '../hooks/use-toast';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const OnlineOrdersPage = () => {
  const [products, setProducts] = useState([]);
  const [onlineOrders, setOnlineOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQty, setSelectedQty] = useState(1);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    customer_name: '',
    phone_number: '',
    order_type: 'takeaway',
    notes: '',
    items: []
  });

  const fetchProducts = useCallback(async () => {
    const response = await axios.get(`${API_URL}/api/products`, { withCredentials: true });
    const availableProducts = response.data.filter((p) => p.is_available);
    setProducts(availableProducts);
    if (!selectedProductId && availableProducts.length > 0) {
      setSelectedProductId(availableProducts[0].id);
    }
  }, [selectedProductId]);

  const fetchOnlineOrders = useCallback(async () => {
    const query = new URLSearchParams();
    if (statusFilter !== 'all') query.set('status', statusFilter);
    if (typeFilter !== 'all') query.set('order_type', typeFilter);
    const response = await axios.get(`${API_URL}/api/online-orders?${query.toString()}`, {
      withCredentials: true
    });
    setOnlineOrders(response.data);
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([fetchProducts(), fetchOnlineOrders()]);
      } catch (error) {
        console.error('Online orders load error:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchOnlineOrders, fetchProducts]);

  useEffect(() => {
    fetchOnlineOrders().catch((error) => console.error(error));
  }, [fetchOnlineOrders]);

  useEffect(() => {
    const poll = setInterval(() => {
      fetchOnlineOrders().catch((error) => console.error(error));
    }, 5000);
    return () => clearInterval(poll);
  }, [fetchOnlineOrders]);

  const addItem = () => {
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;
    const qty = Math.max(1, Number(selectedQty) || 1);

    setForm((prev) => {
      const existing = prev.items.find((item) => item.product_id === product.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.product_id === product.id
              ? { ...item, quantity: item.quantity + qty }
              : item
          )
        };
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            product_id: product.id,
            product_name: product.name,
            quantity: qty,
            unit_price: product.price,
            variants: [],
            notes: ''
          }
        ]
      };
    });
  };

  const updateItemQty = (productId, qty) => {
    const safeQty = Math.max(1, Number(qty) || 1);
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.product_id === productId ? { ...item, quantity: safeQty } : item
      )
    }));
  };

  const removeItem = (productId) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.product_id !== productId)
    }));
  };

  const total = useMemo(
    () => form.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0),
    [form.items]
  );

  const placeOrder = async () => {
    if (form.items.length === 0) {
      toast({
        title: 'Add items first',
        description: 'Please add at least one menu item to the order.',
        variant: 'destructive'
      });
      return;
    }
    setCreating(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/online-orders`,
        {
          customer_name: form.customer_name,
          phone_number: form.phone_number,
          order_type: form.order_type,
          notes: form.notes,
          items: form.items
        },
        { withCredentials: true }
      );

      const createdOrder = response?.data;
      if (createdOrder?.id) {
        setOnlineOrders((prev) => [createdOrder, ...prev]);
      }

      toast({
        title: 'Online order placed',
        description: 'Order sent to kitchen instantly.'
      });
      setForm({
        customer_name: '',
        phone_number: '',
        order_type: 'takeaway',
        notes: '',
        items: []
      });

      // Refresh list in background; do not show false error toast if this refresh fails.
      fetchOnlineOrders().catch((error) => {
        console.error('Online orders refresh after create failed:', error);
      });
    } catch (error) {
      toast({
        title: 'Unable to place order',
        description: error?.response?.data?.detail || 'Please try again.',
        variant: 'destructive'
      });
    } finally {
      setCreating(false);
    }
  };

  const statusBadge = (status) => {
    const map = {
      pending: 'bg-[#F59E0B]/10 text-[#F59E0B]',
      preparing: 'bg-[#2563EB]/10 text-[#2563EB]',
      ready: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
      completed: 'bg-[#16A34A]/10 text-[#16A34A]'
    };
    return <Badge className={map[status] || 'bg-[#94A3B8]/10 text-[#94A3B8]'}>{status}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6" data-testid="online-orders-page">
      <div>
        <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit']">Online Orders</h1>
        <p className="text-[#475569] mt-1">Create and manage takeaway/delivery orders for kitchen.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="font-['Outfit'] flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#2563EB]" />
              New Online Order
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Customer Name (Optional)</Label>
                <Input
                  value={form.customer_name}
                  onChange={(e) => setForm((p) => ({ ...p, customer_name: e.target.value }))}
                  placeholder="Walk-in / Phone customer"
                />
              </div>
              <div>
                <Label>Phone Number (Optional)</Label>
                <Input
                  value={form.phone_number}
                  onChange={(e) => setForm((p) => ({ ...p, phone_number: e.target.value }))}
                  placeholder="+91..."
                />
              </div>
            </div>

            <div>
              <Label>Order Type</Label>
              <Select
                value={form.order_type}
                onValueChange={(value) => setForm((p) => ({ ...p, order_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="takeaway">Takeaway</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="border border-[#E5E7EB] rounded-xl p-3 space-y-3">
              <Label>Add Items</Label>
              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-7">
                  <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select menu item" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} - ${Number(product.price).toFixed(2)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min="1"
                    value={selectedQty}
                    onChange={(e) => setSelectedQty(e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <Button type="button" className="w-full" onClick={addItem}>
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-2 max-h-52 overflow-auto pr-1">
                {form.items.length === 0 && <p className="text-sm text-[#94A3B8]">No items selected</p>}
                {form.items.map((item) => (
                  <div key={item.product_id} className="flex items-center gap-2 border border-[#E5E7EB] rounded-lg p-2">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#0F172A]">{item.product_name}</p>
                      <p className="text-xs text-[#475569]">${item.unit_price.toFixed(2)} each</p>
                    </div>
                    <Input
                      type="number"
                      min="1"
                      className="w-20"
                      value={item.quantity}
                      onChange={(e) => updateItemQty(item.product_id, e.target.value)}
                    />
                    <Button type="button" variant="outline" onClick={() => removeItem(item.product_id)}>
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Notes (Optional)</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Special packaging / no onions..."
              />
            </div>

            <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
              <span className="text-[#475569]">Total Price</span>
              <span className="text-2xl font-bold text-[#0F172A] font-['Outfit']">${total.toFixed(2)}</span>
            </div>

            <Button onClick={placeOrder} disabled={creating} className="w-full bg-[#2563EB] hover:bg-[#1D4ED8]">
              {creating ? 'Placing...' : 'Place Order'}
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-[#E5E7EB]">
          <CardHeader>
            <CardTitle className="font-['Outfit'] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#2563EB]" />
              Online Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="takeaway">Takeaway</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <ScrollArea className="h-[560px] pr-2">
              <div className="space-y-3">
                {onlineOrders.map((order) => (
                  <motion.div key={order.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="border border-[#E5E7EB] rounded-xl p-3 bg-white">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#0F172A]">#{order.id?.slice(0, 8)}</p>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-[#2563EB]/10 text-[#2563EB]">Online</Badge>
                          {statusBadge(order.status)}
                        </div>
                      </div>
                      <div className="text-sm text-[#475569] mt-2 space-y-1">
                        <p className="capitalize">Type: {order.order_type}</p>
                        {order.customer_name && (
                          <p className="flex items-center gap-1"><User className="w-3 h-3" /> {order.customer_name}</p>
                        )}
                        {order.phone_number && (
                          <p className="flex items-center gap-1"><Phone className="w-3 h-3" /> {order.phone_number}</p>
                        )}
                        <p className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(order.created_at).toLocaleString()}</p>
                        {order.notes && <p>Notes: {order.notes}</p>}
                      </div>
                      <div className="mt-2 text-sm">
                        {order.items?.map((item, idx) => (
                          <div key={`${order.id}-${idx}`} className="flex justify-between text-[#0F172A]">
                            <span>{item.quantity}x {item.product_name}</span>
                            <span>${(item.quantity * item.unit_price).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 flex justify-end">
                        <span className="font-bold text-[#0F172A]">${Number(order.total || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {onlineOrders.length === 0 && <p className="text-sm text-[#94A3B8]">No online orders found.</p>}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OnlineOrdersPage;
