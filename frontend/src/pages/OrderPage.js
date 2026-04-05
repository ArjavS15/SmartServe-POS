import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  Plus, 
  Minus, 
  ShoppingCart, 
  Trash2,
  Send,
  CreditCard,
  Search,
  Sparkles,
  ChevronRight,
  FolderPlus,
  UtensilsCrossed,
  Upload
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { toast } from '../hooks/use-toast';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/rbac';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const OrderPage = () => {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [order, setOrder] = useState(null);
  const [table, setTable] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [quantityInputs, setQuantityInputs] = useState({});
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    iconFile: null,
    iconPreview: ''
  });
  const [foodForm, setFoodForm] = useState({
    category: '',
    name: '',
    price: '',
    imageFile: null,
    imagePreview: ''
  });
  const [categoryError, setCategoryError] = useState('');
  const [foodErrors, setFoodErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const tableId = searchParams.get('table');
  const isNewOrder = !orderId || orderId === 'new';

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  useEffect(() => {
    fetchProducts();
    if (!isNewOrder) {
      fetchOrder();
    } else if (tableId) {
      fetchTable();
    }
  }, [orderId, tableId]);

  useEffect(() => {
    if (order?.id) {
      fetchRecommendations();
    }
  }, [order?.id]);

  useEffect(() => {
    if (!foodForm.category) {
      const firstCategory = categories.find((c) => c !== 'all');
      if (firstCategory) {
        setFoodForm((prev) => ({ ...prev, category: firstCategory }));
      }
    }
  }, [categories, foodForm.category]);

  useEffect(() => {
    const inputs = {};
    cart.forEach((item) => {
      inputs[item.product_id] = String(item.quantity);
    });
    setQuantityInputs(inputs);
  }, [cart]);

  const fetchProducts = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        axios.get(`${API_URL}/api/products`, { withCredentials: true }),
        axios.get(`${API_URL}/api/products/categories`, { withCredentials: true })
      ]);
      setProducts(productsRes.data);
      const uniqueCategories = [...new Set((categoriesRes.data || []).map((c) => c.trim()).filter(Boolean))];
      setCategories(['all', ...uniqueCategories]);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrder = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/orders/${orderId}`, { withCredentials: true });
      setOrder(response.data);
      setCart(response.data.items || []);
      
      // Fetch table info
      const tableRes = await axios.get(`${API_URL}/api/tables/${response.data.table_id}`, { withCredentials: true });
      setTable(tableRes.data);
    } catch (error) {
      console.error('Error fetching order:', error);
    }
  };

  const fetchTable = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/tables/${tableId}`, { withCredentials: true });
      setTable(response.data);
    } catch (error) {
      console.error('Error fetching table:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/ai/recommendations/${order.id}`, { withCredentials: true });
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.product_id === product.id);
    if (existingItem) {
      setCart(cart.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        product_name: product.name,
        quantity: 1,
        unit_price: product.price,
        variants: [],
        notes: ''
      }]);
    }
  };

  const updateQuantity = (productId, delta) => {
    setCart(cart.map(item => {
      if (item.product_id === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  const setItemQuantity = (productId, quantity) => {
    setCart(cart.map(item =>
      item.product_id === productId
        ? { ...item, quantity: Math.max(1, quantity) }
        : item
    ));
  };

  const handleQuantityInputChange = (productId, value) => {
    if (value === '') {
      setQuantityInputs((prev) => ({ ...prev, [productId]: '' }));
      return;
    }

    if (!/^\d+$/.test(value)) return;

    setQuantityInputs((prev) => ({ ...prev, [productId]: value }));
    setItemQuantity(productId, parseInt(value, 10));
  };

  const handleQuantityInputBlur = (productId) => {
    const rawValue = quantityInputs[productId];
    const parsedValue = parseInt(rawValue, 10);
    const safeValue = Number.isNaN(parsedValue) || parsedValue < 1 ? 1 : parsedValue;

    setQuantityInputs((prev) => ({ ...prev, [productId]: String(safeValue) }));
    setItemQuantity(productId, safeValue);
  };

  const handleCategoryImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);
    setCategoryForm((prev) => ({ ...prev, iconFile: file, iconPreview: preview }));
  };

  const handleFoodImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);
    setFoodForm((prev) => ({ ...prev, imageFile: file, imagePreview: preview }));
    setFoodErrors((prev) => ({ ...prev, imageFile: '' }));
  };

  const resetCategoryForm = () => {
    if (categoryForm.iconPreview) URL.revokeObjectURL(categoryForm.iconPreview);
    setCategoryForm({ name: '', iconFile: null, iconPreview: '' });
    setCategoryError('');
  };

  const resetFoodForm = () => {
    if (foodForm.imagePreview) URL.revokeObjectURL(foodForm.imagePreview);
    setFoodForm({
      category: categories.find((c) => c !== 'all') || '',
      name: '',
      price: '',
      imageFile: null,
      imagePreview: ''
    });
    setFoodErrors({});
  };

  const handleAddCategory = async () => {
    const name = categoryForm.name.trim();
    if (!name) {
      setCategoryError('Category name is required');
      return;
    }

    const exists = categories.some((c) => c.toLowerCase() === name.toLowerCase());
    if (exists) {
      setCategoryError('Category already exists');
      return;
    }

    try {
      const icon_url = categoryForm.iconFile ? await readFileAsDataUrl(categoryForm.iconFile) : '';
      const response = await axios.post(
        `${API_URL}/api/products/categories`,
        { name, icon_url },
        { withCredentials: true }
      );

      const createdCategory = response.data?.name || name;
      setCategories((prev) => {
        if (prev.some((c) => c.toLowerCase() === createdCategory.toLowerCase())) return prev;
        return [...prev, createdCategory];
      });
      setFoodForm((prev) => ({ ...prev, category: createdCategory }));

      toast({
        title: 'Category added',
        description: `${createdCategory} is now available in tabs and food form.`
      });

      setIsAddCategoryOpen(false);
      resetCategoryForm();
    } catch (error) {
      const message = error?.response?.data?.detail || 'Unable to add category';
      setCategoryError(message);
    }
  };

  const handleAddFood = async () => {
    const errors = {};
    if (!foodForm.category) errors.category = 'Category is required';
    if (!foodForm.name.trim()) errors.name = 'Food name is required';
    if (!foodForm.price || Number(foodForm.price) <= 0) errors.price = 'Price must be greater than 0';
    if (!foodForm.imageFile) errors.imageFile = 'Food image is required';

    if (Object.keys(errors).length > 0) {
      setFoodErrors(errors);
      return;
    }

    try {
      const image_url = await readFileAsDataUrl(foodForm.imageFile);
      const payload = {
        category: foodForm.category,
        name: foodForm.name.trim(),
        price: Number(foodForm.price),
        image_url,
        description: '',
        variants: [],
        is_available: true
      };

      const response = await axios.post(
        `${API_URL}/api/products`,
        payload,
        { withCredentials: true }
      );

      const createdProduct = response.data;
      setProducts((prev) => [createdProduct, ...prev]);
      setCategories((prev) => {
        if (prev.some((c) => c.toLowerCase() === foodForm.category.toLowerCase())) return prev;
        return [...prev, foodForm.category];
      });

      toast({
        title: 'Food item added successfully',
        description: `${createdProduct.name} is now available in the menu.`
      });

      setIsAddFoodOpen(false);
      resetFoodForm();
    } catch (error) {
      toast({
        title: 'Unable to add food item',
        description: error?.response?.data?.detail || 'Please try again.',
        variant: 'destructive'
      });
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  };

  const handleCreateOrder = async () => {
    if (cart.length === 0) {
      alert('Please add items to the order');
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/api/orders`,
        { table_id: tableId, items: cart },
        { withCredentials: true }
      );
      navigate(`/orders/${response.data.id}`);
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Error creating order');
    }
  };

  const handleSendToKitchen = async () => {
    try {
      await axios.put(
        `${API_URL}/api/orders/${order.id}/status`,
        { status: 'sent' },
        { withCredentials: true }
      );
      setOrder({ ...order, status: 'sent' });
      toast({
        title: 'Sent to kitchen',
        description: 'Order sent to kitchen successfully.'
      });
    } catch (error) {
      console.error('Error sending to kitchen:', error);
      toast({
        title: 'Unable to send order',
        description: error?.response?.data?.detail || 'Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleProceedToPayment = () => {
    navigate(`/payment/${order.id}`);
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return products.filter(product => {
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
      const matchesSearch = product.name.toLowerCase().includes(query);
      return matchesCategory && matchesSearch && product.is_available;
    });
  }, [products, selectedCategory, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col lg:flex-row" data-testid="order-page">
      {/* Products Section */}
      <div className="flex-1 flex flex-col p-6 lg:p-8 overflow-hidden">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-[#475569] text-sm mb-2">
            <span>Tables</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-[#0F172A]">Table {table?.table_number || 'N/A'}</span>
          </div>
          <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit']">
            {isNewOrder ? 'New Order' : `Order #${order?.id?.slice(0, 8)}`}
          </h1>
          {order?.status && (
            <Badge className={`mt-2 ${
              order.status === 'sent' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' :
              order.status === 'preparing' ? 'bg-[#2563EB]/10 text-[#2563EB]' :
              order.status === 'completed' ? 'bg-[#16A34A]/10 text-[#16A34A]' :
              'bg-[#94A3B8]/10 text-[#94A3B8]'
            }`}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          )}
        </div>

        {/* Admin Actions */}
        {user?.role === ROLES.ADMIN && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Dialog
            open={isAddCategoryOpen}
            onOpenChange={(open) => {
              setIsAddCategoryOpen(open);
              if (!open) resetCategoryForm();
            }}
          >
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="h-10 border-[#2563EB]/30 text-[#2563EB] hover:bg-[#2563EB]/10"
                data-testid="open-add-category-modal"
              >
                <FolderPlus className="w-4 h-4 mr-2" />
                Add Category
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Category</DialogTitle>
                <DialogDescription>
                  Add a category to menu tabs and food selection instantly.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="categoryName">Category Name</Label>
                  <Input
                    id="categoryName"
                    value={categoryForm.name}
                    onChange={(e) => {
                      setCategoryForm((prev) => ({ ...prev, name: e.target.value }));
                      setCategoryError('');
                    }}
                    placeholder="e.g. Wraps"
                    data-testid="category-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="categoryIcon">Category Icon/Image (Optional)</Label>
                  <Input
                    id="categoryIcon"
                    type="file"
                    accept="image/*"
                    onChange={handleCategoryImageChange}
                    data-testid="category-icon-input"
                  />
                  {categoryForm.iconPreview && (
                    <img
                      src={categoryForm.iconPreview}
                      alt="Category preview"
                      className="w-16 h-16 object-cover rounded-lg border border-[#E5E7EB]"
                    />
                  )}
                </div>
                {categoryError && <p className="text-sm text-[#DC2626]">{categoryError}</p>}
              </div>
              <DialogFooter>
                <Button type="button" onClick={handleAddCategory} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
                  Add Category
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog
            open={isAddFoodOpen}
            onOpenChange={(open) => {
              setIsAddFoodOpen(open);
              if (!open) resetFoodForm();
            }}
          >
            <DialogTrigger asChild>
              <Button
                type="button"
                className="h-10 bg-[#16A34A] hover:bg-[#15803D] text-white"
                data-testid="open-add-food-modal"
              >
                <UtensilsCrossed className="w-4 h-4 mr-2" />
                Add Food
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Food Item</DialogTitle>
                <DialogDescription>
                  Create a food item and publish it directly to the live menu grid.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Category</Label>
                  <Select
                    value={foodForm.category}
                    onValueChange={(value) => {
                      setFoodForm((prev) => ({ ...prev, category: value }));
                      setFoodErrors((prev) => ({ ...prev, category: '' }));
                    }}
                  >
                    <SelectTrigger data-testid="food-category-select">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.filter((c) => c !== 'all').map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {foodErrors.category && <p className="text-sm text-[#DC2626]">{foodErrors.category}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="foodName">Food Name</Label>
                  <Input
                    id="foodName"
                    value={foodForm.name}
                    onChange={(e) => {
                      setFoodForm((prev) => ({ ...prev, name: e.target.value }));
                      setFoodErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="e.g. Veg Burger"
                    data-testid="food-name-input"
                  />
                  {foodErrors.name && <p className="text-sm text-[#DC2626]">{foodErrors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="foodPrice">Price</Label>
                  <Input
                    id="foodPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={foodForm.price}
                    onChange={(e) => {
                      setFoodForm((prev) => ({ ...prev, price: e.target.value }));
                      setFoodErrors((prev) => ({ ...prev, price: '' }));
                    }}
                    placeholder="0.00"
                    data-testid="food-price-input"
                  />
                  {foodErrors.price && <p className="text-sm text-[#DC2626]">{foodErrors.price}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="foodImage">Food Image</Label>
                  <Input
                    id="foodImage"
                    type="file"
                    accept="image/*"
                    onChange={handleFoodImageChange}
                    data-testid="food-image-input"
                  />
                  {foodForm.imagePreview && (
                    <div className="rounded-xl border border-dashed border-[#16A34A]/40 p-3 bg-[#16A34A]/5">
                      <div className="flex items-center gap-3">
                        <Upload className="w-4 h-4 text-[#16A34A]" />
                        <span className="text-sm text-[#166534]">Image ready</span>
                      </div>
                      <img
                        src={foodForm.imagePreview}
                        alt="Food preview"
                        className="mt-2 h-32 w-full object-cover rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                  )}
                  {foodErrors.imageFile && <p className="text-sm text-[#DC2626]">{foodErrors.imageFile}</p>}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" onClick={handleAddFood} className="bg-[#16A34A] hover:bg-[#15803D]">
                  Add Food
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        )}

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
          <Input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 border-[#E5E7EB]"
            data-testid="product-search-input"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === category
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#E5E7EB]'
              }`}
              data-testid={`category-btn-${category}`}
            >
              {category === 'all' ? 'All Items' : category}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card
                  className="cursor-pointer border border-[#E5E7EB] hover:border-[#2563EB]/50 hover:shadow-md transition-all overflow-hidden"
                  onClick={() => addToCart(product)}
                  data-testid={`product-card-${product.id}`}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F8FAFC]">
                    <img
                      src={product.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <CardContent className="p-3">
                    <p className="font-medium text-[#0F172A] truncate">{product.name}</p>
                    <p className="text-sm text-[#475569]">{product.category}</p>
                    <p className="text-lg font-semibold text-[#2563EB] mt-1">${product.price.toFixed(2)}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Cart Section */}
      <div className="w-full lg:w-[400px] border-t lg:border-t-0 lg:border-l border-[#E5E7EB] bg-[#F8FAFC] flex flex-col">
        <div className="p-6 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-[#2563EB]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#0F172A] font-['Outfit']">Current Order</h2>
              <p className="text-sm text-[#475569]">{cart.length} items</p>
            </div>
          </div>
        </div>

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <div className="p-4 bg-[#2563EB]/5 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              <span className="text-sm font-medium text-[#2563EB]">Recommended</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {recommendations.slice(0, 3).map((rec, index) => (
                <button
                  key={index}
                  onClick={() => {
                    const product = products.find(p => p.name === rec.name);
                    if (product) addToCart(product);
                  }}
                  className="flex-shrink-0 px-3 py-2 bg-white rounded-lg border border-[#E5E7EB] text-sm text-[#0F172A] hover:border-[#2563EB] transition-colors"
                >
                  + {rec.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cart Items */}
        <ScrollArea className="flex-1 p-4">
          <AnimatePresence>
            {cart.length === 0 ? (
              <div className="text-center py-12 text-[#94A3B8]">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No items in order</p>
                <p className="text-sm">Click on products to add them</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <motion.div
                    key={item.product_id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white rounded-xl p-4 border border-[#E5E7EB]"
                    data-testid={`cart-item-${item.product_id}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-[#0F172A]">{item.product_name}</p>
                        <p className="text-sm text-[#475569]">${item.unit_price.toFixed(2)} each</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product_id)}
                        className="p-1 text-[#94A3B8] hover:text-[#DC2626] transition-colors"
                        data-testid={`remove-item-${item.product_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => updateQuantity(item.product_id, -1)}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC]"
                          data-testid={`decrease-qty-${item.product_id}`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <Input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={quantityInputs[item.product_id] ?? String(item.quantity)}
                          onChange={(e) => handleQuantityInputChange(item.product_id, e.target.value)}
                          onBlur={() => handleQuantityInputBlur(item.product_id)}
                          className="w-14 h-8 text-center px-1 border-[#E5E7EB] font-medium text-[#0F172A]"
                          data-testid={`quantity-input-${item.product_id}`}
                          aria-label={`Quantity for ${item.product_name}`}
                        />
                        <button
                          onClick={() => updateQuantity(item.product_id, 1)}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC]"
                          data-testid={`increase-qty-${item.product_id}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="font-semibold text-[#0F172A]">
                        ${(item.quantity * item.unit_price).toFixed(2)}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </ScrollArea>

        {/* Cart Footer */}
        <div className="p-6 border-t border-[#E5E7EB] bg-white">
          <div className="flex items-center justify-between mb-4">
            <span className="text-lg font-medium text-[#475569]">Total</span>
            <span className="text-2xl font-bold text-[#0F172A] font-['Outfit']">
              ${calculateTotal().toFixed(2)}
            </span>
          </div>

          <div className="space-y-3">
            {isNewOrder ? (
              <Button
                onClick={handleCreateOrder}
                disabled={cart.length === 0}
                className="w-full h-12 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium"
                data-testid="create-order-btn"
              >
                Create Order
              </Button>
            ) : (
              <>
                {order?.status === 'created' && (
                  <Button
                    onClick={handleSendToKitchen}
                    className="w-full h-12 bg-[#F59E0B] hover:bg-[#D97706] text-white font-medium"
                    data-testid="send-to-kitchen-btn"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send to Kitchen
                  </Button>
                )}
                {['sent', 'preparing', 'completed'].includes(order?.status) && (
                  <Button
                    onClick={handleProceedToPayment}
                    className="w-full h-12 bg-[#16A34A] hover:bg-[#15803D] text-white font-medium"
                    data-testid="proceed-to-payment-btn"
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    Proceed to Payment
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderPage;
