import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { 
  CreditCard, 
  Banknote, 
  QrCode, 
  CheckCircle2, 
  ArrowLeft,
  Loader2,
  XCircle
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { toast } from '../hooks/use-toast';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PaymentPage = () => {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);

  // Check if returning from Stripe
  const sessionId = searchParams.get('session_id');
  const canceledOrderId = searchParams.get('order_id');
  const effectiveOrderId = orderId || canceledOrderId;
  const isCancelReturn = location.pathname === '/payment/cancel';

  useEffect(() => {
    if (!effectiveOrderId) {
      setLoading(false);
      return;
    }

    fetchOrder();

    if (isCancelReturn) {
      setPaymentStatus('cancelled');
      toast({
        title: 'Payment cancelled',
        description: 'Card payment was cancelled. You can try again anytime.'
      });
      return;
    }

    if (sessionId) {
      checkStripeStatus();
    }
  }, [effectiveOrderId, sessionId, isCancelReturn]);

  const fetchOrder = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/orders/${effectiveOrderId}`, { withCredentials: true });
      setOrder(response.data);
      
      if (response.data.status === 'paid') {
        setPaymentStatus('success');
      }
    } catch (error) {
      console.error('Error fetching order:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkStripeStatus = async () => {
    setProcessing(true);
    setPaymentStatus('checking');
    
    const maxAttempts = 5;
    let attempts = 0;
    
    const pollStatus = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/payments/stripe/status/${sessionId}`,
          { withCredentials: true }
        );
        
        if (response.data.payment_status === 'paid') {
          setPaymentStatus('success');
          fetchOrder();
          return;
        }
        
        if (attempts < maxAttempts) {
          attempts++;
          setTimeout(pollStatus, 2000);
        } else {
          setPaymentStatus('pending');
          toast({
            title: 'Payment still pending',
            description: 'Could not confirm payment yet. Please check again in a moment.'
          });
        }
      } catch (error) {
        console.error('Error checking payment status:', error);
        setPaymentStatus('pending');
        toast({
          title: 'Unable to verify now',
          description: 'Please retry payment status shortly.',
          variant: 'destructive'
        });
      }
    };
    
    pollStatus();
  };

  const handleCashPayment = async () => {
    setProcessing(true);
    try {
      await axios.post(
        `${API_URL}/api/payments/process`,
        { order_id: effectiveOrderId, method: 'cash', amount: order.total },
        { withCredentials: true }
      );
      setPaymentStatus('success');
      fetchOrder();
    } catch (error) {
      console.error('Error processing cash payment:', error);
      alert('Error processing payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleCardPayment = async () => {
    setProcessing(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/payments/stripe/create-session`,
        { order_id: effectiveOrderId, origin_url: window.location.origin },
        { withCredentials: true }
      );
      
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error('Error creating Stripe session:', error);
      alert('Error initiating card payment');
      setProcessing(false);
    }
  };

  const handleUPIPayment = async () => {
    setProcessing(true);
    try {
      const response = await axios.get(
        `${API_URL}/api/payments/generate-qr/${effectiveOrderId}`,
        { withCredentials: true }
      );
      setQrCode(response.data);
      setSelectedMethod('upi');
    } catch (error) {
      console.error('Error generating QR:', error);
      alert('Error generating UPI QR');
    } finally {
      setProcessing(false);
    }
  };

  const confirmUPIPayment = async () => {
    setProcessing(true);
    try {
      await axios.post(
        `${API_URL}/api/payments/process`,
        { order_id: effectiveOrderId, method: 'upi', amount: order.total },
        { withCredentials: true }
      );
      setPaymentStatus('success');
      fetchOrder();
    } catch (error) {
      console.error('Error confirming UPI payment:', error);
      alert('Error confirming payment');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  // Success Screen
  if (paymentStatus === 'success') {
    return (
      <div className="flex items-center justify-center h-full p-6" data-testid="payment-success">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-24 h-24 rounded-full bg-[#16A34A]/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12 text-[#16A34A]" />
          </div>
          <h1 className="text-3xl font-bold text-[#0F172A] font-['Outfit'] mb-2">Payment Successful!</h1>
          <p className="text-[#475569] mb-6">
            Order #{effectiveOrderId?.slice(0, 8)} has been paid.
          </p>
          <p className="text-4xl font-bold text-[#16A34A] mb-8 font-['Outfit']">
            ${order?.total?.toFixed(2)}
          </p>
          <Button
            onClick={() => navigate('/tables')}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-8 py-6 text-lg"
            data-testid="back-to-tables-btn"
          >
            Back to Tables
          </Button>
        </motion.div>
      </div>
    );
  }

  // Cancelled Screen
  if (paymentStatus === 'cancelled') {
    return (
      <div className="flex items-center justify-center h-full p-6" data-testid="payment-cancelled">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-24 h-24 rounded-full bg-[#F59E0B]/10 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-12 h-12 text-[#F59E0B]" />
          </div>
          <h1 className="text-3xl font-bold text-[#0F172A] font-['Outfit'] mb-2">Payment Cancelled</h1>
          <p className="text-[#475569] mb-8">
            No transaction was completed. You can retry card payment safely.
          </p>
          <Button
            onClick={() => navigate(`/payment/${effectiveOrderId}`)}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-8 py-6 text-lg"
          >
            Try Payment Again
          </Button>
        </motion.div>
      </div>
    );
  }

  // UPI QR Screen
  if (selectedMethod === 'upi' && qrCode) {
    return (
      <div className="flex items-center justify-center h-full p-6" data-testid="upi-payment">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md"
        >
          <Card className="border border-[#E5E7EB]">
            <CardContent className="p-8">
              <div className="flex items-center gap-2 justify-center mb-6">
                <QrCode className="w-6 h-6 text-[#2563EB]" />
                <h2 className="text-xl font-semibold text-[#0F172A] font-['Outfit']">UPI Payment</h2>
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] mb-6">
                <img 
                  src={qrCode.qr_code} 
                  alt="UPI QR Code" 
                  className="w-48 h-48 mx-auto"
                />
              </div>
              
              <p className="text-3xl font-bold text-[#0F172A] mb-2 font-['Outfit']">
                ${qrCode.amount?.toFixed(2)}
              </p>
              <p className="text-[#475569] text-sm mb-6">
                Scan QR code to pay via UPI
              </p>
              
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedMethod(null);
                    setQrCode(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmUPIPayment}
                  disabled={processing}
                  className="flex-1 bg-[#16A34A] hover:bg-[#15803D] text-white"
                  data-testid="confirm-upi-btn"
                >
                  {processing ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Confirm Payment
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Checking payment status
  if (paymentStatus === 'checking') {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#2563EB] animate-spin mx-auto mb-4" />
          <p className="text-lg text-[#475569]">Verifying payment...</p>
        </div>
      </div>
    );
  }

  // Payment method selection
  return (
    <div className="p-6 lg:p-8 max-w-2xl mx-auto" data-testid="payment-page">
      {/* Header */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-[#475569] hover:text-[#0F172A] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Order
      </button>

      <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit'] mb-2">Payment</h1>
      <p className="text-[#475569] mb-8">Select a payment method to complete the order</p>

      {/* Order Summary */}
      <Card className="border border-[#E5E7EB] mb-8">
        <CardContent className="p-6">
          <h3 className="font-medium text-[#475569] mb-4">Order Summary</h3>
          <div className="space-y-3">
            {order?.items?.map((item, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-[#0F172A]">{item.quantity}x {item.product_name}</span>
                <span className="text-[#475569]">${(item.quantity * item.unit_price).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E5E7EB] mt-4 pt-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-medium text-[#0F172A]">Total</span>
              <span className="text-2xl font-bold text-[#0F172A] font-['Outfit']">
                ${order?.total?.toFixed(2)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <div className="space-y-4">
        <h3 className="font-medium text-[#0F172A] mb-4">Payment Methods</h3>
        
        {/* Cash */}
        <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
          <Card 
            className="border border-[#E5E7EB] cursor-pointer hover:border-[#2563EB]/50 transition-colors"
            onClick={handleCashPayment}
            data-testid="cash-payment-btn"
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#16A34A]/10 flex items-center justify-center">
                  <Banknote className="w-6 h-6 text-[#16A34A]" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#0F172A]">Cash Payment</p>
                  <p className="text-sm text-[#475569]">Pay with cash at counter</p>
                </div>
                {processing && selectedMethod === 'cash' && (
                  <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin" />
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Card */}
        <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
          <Card 
            className="border border-[#E5E7EB] cursor-pointer hover:border-[#2563EB]/50 transition-colors"
            onClick={handleCardPayment}
            data-testid="card-payment-btn"
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-[#2563EB]" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#0F172A]">Card Payment</p>
                  <p className="text-sm text-[#475569]">Pay securely with credit/debit card</p>
                </div>
                {processing && selectedMethod === 'card' && (
                  <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin" />
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* UPI */}
        <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
          <Card 
            className="border border-[#E5E7EB] cursor-pointer hover:border-[#2563EB]/50 transition-colors"
            onClick={handleUPIPayment}
            data-testid="upi-payment-btn"
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center">
                  <QrCode className="w-6 h-6 text-[#F59E0B]" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#0F172A]">UPI Payment</p>
                  <p className="text-sm text-[#475569]">Scan QR code to pay via UPI apps</p>
                </div>
                {processing && selectedMethod === 'upi' && (
                  <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin" />
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default PaymentPage;
