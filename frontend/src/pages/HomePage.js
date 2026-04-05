import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { 
  Utensils, 
  LayoutDashboard, 
  ChefHat, 
  CreditCard, 
  BarChart3, 
  Sparkles,
  Clock,
  Users,
  Zap,
  Shield,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Check,
  Menu,
  X,
  Star,
  Play,
  MousePointer
} from 'lucide-react';
import { Button } from '../components/ui/button';

const HomePage = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [activeFeature, setActiveFeature] = useState(0);
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  // Auto-rotate features
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % 6);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: LayoutDashboard,
      title: 'Smart Dashboard',
      description: 'Real-time analytics with AI-powered insights to help you make data-driven decisions.',
      color: '#2563EB'
    },
    {
      icon: ChefHat,
      title: 'Kitchen Display',
      description: 'Kanban-style kitchen management with real-time order tracking and status updates.',
      color: '#F59E0B'
    },
    {
      icon: CreditCard,
      title: 'Multi-Payment',
      description: 'Accept Cash, Card, and UPI payments seamlessly with Stripe integration.',
      color: '#16A34A'
    },
    {
      icon: BarChart3,
      title: 'Advanced Reports',
      description: 'Comprehensive sales reports, peak hour analysis, and trend visualization.',
      color: '#8B5CF6'
    },
    {
      icon: Sparkles,
      title: 'AI Recommendations',
      description: 'GPT-powered product suggestions and sales predictions to boost revenue.',
      color: '#EC4899'
    },
    {
      icon: Zap,
      title: 'Real-time Sync',
      description: 'WebSocket-powered updates ensure your team stays in perfect sync.',
      color: '#06B6D4'
    }
  ];

  const faqs = [
    {
      question: 'What is SmartServe POS?',
      answer: 'SmartServe is a modern, AI-powered Point of Sale system designed specifically for restaurants. It streamlines table management, order processing, kitchen coordination, and payment handling all in one intuitive platform.'
    },
    {
      question: 'How does the AI feature work?',
      answer: 'SmartServe uses OpenAI GPT-5.2 to provide intelligent product recommendations based on order patterns, predict daily sales, detect anomalies in your business metrics, and generate actionable business insights.'
    },
    {
      question: 'What payment methods are supported?',
      answer: 'SmartServe supports Cash payments, Card payments via Stripe (credit/debit), and UPI QR code payments. All transactions are secure and tracked in the system.'
    },
    {
      question: 'Can multiple staff members use the system?',
      answer: 'Yes! SmartServe supports multiple users with role-based access. You can have managers, cashiers, and kitchen staff all working simultaneously with their appropriate permissions.'
    },
    {
      question: 'Is there a free trial available?',
      answer: 'Yes, you can sign up and explore all features with our demo account. Contact us for enterprise pricing and custom solutions tailored to your restaurant needs.'
    },
    {
      question: 'Does it work on mobile devices?',
      answer: 'Absolutely! SmartServe is fully responsive and works seamlessly on tablets, phones, and desktops. Perfect for tableside ordering or kitchen display screens.'
    }
  ];

  const stats = [
    { value: '50%', label: 'Faster Orders', icon: Zap },
    { value: '30%', label: 'More Revenue', icon: BarChart3 },
    { value: '99.9%', label: 'Uptime', icon: Shield },
    { value: '24/7', label: 'Support', icon: Users }
  ];

  const testimonials = [
    { name: 'Sarah Chen', role: 'Restaurant Owner', text: 'SmartServe transformed our operations. Orders are faster and customers are happier!', rating: 5 },
    { name: 'Mike Rodriguez', role: 'Head Chef', text: 'The kitchen display is a game-changer. No more lost orders or confusion.', rating: 5 },
    { name: 'Emma Wilson', role: 'Manager', text: 'The AI insights helped us identify our best-selling items and peak hours.', rating: 5 }
  ];

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
    }
  };

  const floatVariants = {
    animate: {
      y: [0, -15, 0],
      transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <div className="min-h-screen bg-white overflow-hidden" data-testid="home-page">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-[#2563EB]/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#8B5CF6]/5 rounded-full blur-3xl animate-float delay-200" />
        <div className="absolute top-1/2 left-0 w-[400px] h-[400px] bg-[#F59E0B]/5 rounded-full blur-3xl animate-float delay-400" />
      </div>

      {/* Navigation */}
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 right-0 z-50 bg-[#0F172A] border-b border-[#1E293B]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <motion.div 
                whileHover={{ rotate: 10, scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 400 }}
                className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shadow-lg shadow-[#2563EB]/30"
              >
                <Utensils className="w-6 h-6 text-white" />
              </motion.div>
              <span className="text-2xl font-bold text-white font-['Outfit']">SmartServe</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {['Features', 'About', 'Testimonials', 'FAQ'].map((item) => (
                <motion.a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  whileHover={{ y: -2 }}
                  className="text-[#94A3B8] hover:text-white transition-colors font-medium relative group"
                >
                  {item}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#2563EB] group-hover:w-full transition-all duration-300" />
                </motion.a>
              ))}
            </div>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-4">
              <Button 
                variant="ghost" 
                onClick={() => navigate('/login')}
                className="text-[#94A3B8] hover:text-white hover:bg-white/10 font-medium"
                data-testid="nav-signin-btn"
              >
                Sign In
              </Button>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  onClick={() => navigate('/login')}
                  className="gradient-primary text-white shadow-lg shadow-[#2563EB]/30 hover:shadow-xl hover:shadow-[#2563EB]/40 transition-all btn-shine"
                  data-testid="nav-signup-btn"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </motion.div>
            </div>

            {/* Mobile Menu Button */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </motion.button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-[#0F172A] border-t border-[#1E293B] overflow-hidden"
            >
              <div className="px-4 py-6 space-y-4">
                {['Features', 'About', 'Testimonials', 'FAQ'].map((item, i) => (
                  <motion.a
                    key={item}
                    href={`#${item.toLowerCase()}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="block text-[#94A3B8] hover:text-white py-2 font-medium"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item}
                  </motion.a>
                ))}
                <div className="pt-4 space-y-3">
                  <Button variant="outline" onClick={() => navigate('/login')} className="w-full border-[#1E293B] text-white hover:bg-white/10">Sign In</Button>
                  <Button onClick={() => navigate('/login')} className="w-full gradient-primary text-white">Get Started</Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-screen flex items-center">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div 
                variants={itemVariants}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#2563EB]/10 to-[#8B5CF6]/10 rounded-full text-[#2563EB] text-sm font-medium mb-6 border border-[#2563EB]/20"
              >
                <Sparkles className="w-4 h-4 animate-pulse" />
                AI-Powered Restaurant Management
                <span className="px-2 py-0.5 bg-[#2563EB] text-white text-xs rounded-full ml-2">New</span>
              </motion.div>
              
              <motion.h1 
                variants={itemVariants}
                className="text-5xl sm:text-6xl lg:text-7xl font-bold text-[#0F172A] font-['Outfit'] leading-[1.1] mb-6"
              >
                Smart Serving,
                <br />
                <span className="gradient-text">Seamless Dining</span>
              </motion.h1>
              
              <motion.p 
                variants={itemVariants}
                className="text-xl text-[#475569] mb-8 max-w-lg leading-relaxed"
              >
                Transform your restaurant with AI-powered insights, real-time kitchen coordination, and seamless multi-payment processing.
              </motion.p>
              
              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button 
                    size="lg"
                    onClick={() => navigate('/login')}
                    className="gradient-primary text-white px-8 py-7 text-lg shadow-xl shadow-[#2563EB]/30 hover:shadow-2xl hover:shadow-[#2563EB]/40 transition-all btn-shine group"
                    data-testid="hero-get-started-btn"
                  >
                    Start Free Trial
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button 
                    size="lg"
                    variant="outline"
                    onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
                    className="border-2 border-[#E5E7EB] text-[#475569] px-8 py-7 text-lg hover:border-[#2563EB] hover:text-[#2563EB] group"
                  >
                    <Play className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                    Watch Demo
                  </Button>
                </motion.div>
              </motion.div>

              {/* Trust badges */}
              <motion.div 
                variants={itemVariants}
                className="mt-12 flex items-center gap-8"
              >
                <div className="flex -space-x-3">
                  {[1,2,3,4,5].map((i) => (
                    <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] border-2 border-white flex items-center justify-center text-white text-xs font-bold">
                      {String.fromCharCode(64 + i)}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-1">
                    {[1,2,3,4,5].map((i) => (
                      <Star key={i} className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#475569]">Trusted by <span className="font-semibold text-[#0F172A]">500+</span> restaurants</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Hero Visual */}
            <motion.div
              initial={{ opacity: 0, x: 50, rotateY: -10 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <motion.div 
                variants={floatVariants}
                animate="animate"
                className="relative"
              >
                {/* Main Dashboard Preview */}
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#E5E7EB] bg-white">
                  <img 
                    src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?crop=entropy&cs=srgb&fm=jpg&q=85&w=800"
                    alt="Restaurant"
                    className="w-full h-[400px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/80 via-transparent to-transparent" />
                  
                  {/* Floating Cards */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                    className="absolute bottom-6 left-6 right-6"
                  >
                    <div className="glass rounded-2xl p-4 shadow-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-[#16A34A] flex items-center justify-center">
                          <Check className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-[#0F172A]">Order #2847 Completed</p>
                          <p className="text-sm text-[#475569]">Table 5 • $68.50 • Paid via Card</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-[#16A34A]">+$68.50</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Floating Stats Card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1 }}
                  className="absolute -top-6 -right-6 glass rounded-2xl p-4 shadow-xl border border-white/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-[#2563EB]" />
                    </div>
                    <div>
                      <p className="text-sm text-[#475569]">Today's Sales</p>
                      <p className="text-2xl font-bold text-[#0F172A]">$4,280</p>
                    </div>
                  </div>
                </motion.div>

                {/* AI Insight Card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.2 }}
                  className="absolute -bottom-4 -left-6 glass rounded-2xl p-4 shadow-xl border border-white/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center animate-pulse">
                      <Sparkles className="w-6 h-6 text-[#F59E0B]" />
                    </div>
                    <div>
                      <p className="text-sm text-[#475569]">AI Prediction</p>
                      <p className="text-lg font-semibold text-[#0F172A]">Rush hour in 30min</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div 
          style={{ opacity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="flex flex-col items-center gap-2 text-[#94A3B8]"
          >
            <MousePointer className="w-5 h-5" />
            <span className="text-sm">Scroll to explore</span>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 gradient-mesh" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <motion.div 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -5 }}
                className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur border border-[#E5E7EB] hover:border-[#2563EB]/30 hover:shadow-xl transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-[#2563EB]/10 flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-7 h-7 text-[#2563EB]" />
                </div>
                <p className="text-4xl font-bold gradient-text font-['Outfit']">{stat.value}</p>
                <p className="text-[#475569] mt-2 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[#2563EB] font-semibold text-sm tracking-wider uppercase">Features</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-[#0F172A] font-['Outfit'] mt-4 mb-6">
              Everything You Need to
              <br />
              <span className="gradient-text">Run Your Restaurant</span>
            </h2>
            <p className="text-xl text-[#475569] max-w-2xl mx-auto">
              Powerful features designed to streamline operations and delight customers
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Feature Cards */}
            <div className="grid sm:grid-cols-2 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  onHoverStart={() => setActiveFeature(index)}
                  className={`p-6 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${
                    activeFeature === index 
                      ? 'border-[#2563EB] bg-[#2563EB]/5 shadow-xl shadow-[#2563EB]/10' 
                      : 'border-[#E5E7EB] bg-white hover:border-[#2563EB]/30'
                  }`}
                >
                  <motion.div 
                    className="w-14 h-14 rounded-xl flex items-center justify-center mb-4"
                    style={{ backgroundColor: `${feature.color}15` }}
                    animate={activeFeature === index ? { scale: [1, 1.1, 1] } : {}}
                    transition={{ duration: 0.5 }}
                  >
                    <feature.icon className="w-7 h-7" style={{ color: feature.color }} />
                  </motion.div>
                  <h3 className="text-xl font-semibold text-[#0F172A] font-['Outfit'] mb-2">{feature.title}</h3>
                  <p className="text-[#475569] text-sm leading-relaxed">{feature.description}</p>
                </motion.div>
              ))}
            </div>

            {/* Feature Preview */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#E5E7EB]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.5 }}
                    className="aspect-[4/3] flex items-center justify-center p-12"
                    style={{ backgroundColor: `${features[activeFeature].color}10` }}
                  >
                    <div className="text-center">
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-24 h-24 rounded-2xl mx-auto mb-6 flex items-center justify-center"
                        style={{ backgroundColor: features[activeFeature].color }}
                      >
                        {React.createElement(features[activeFeature].icon, { 
                          className: 'w-12 h-12 text-white' 
                        })}
                      </motion.div>
                      <h3 className="text-2xl font-bold text-[#0F172A] font-['Outfit'] mb-2">
                        {features[activeFeature].title}
                      </h3>
                      <p className="text-[#475569] max-w-sm mx-auto">
                        {features[activeFeature].description}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Progress indicators */}
              <div className="flex justify-center gap-2 mt-6">
                {features.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveFeature(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeFeature === index ? 'w-8 bg-[#2563EB]' : 'w-2 bg-[#E5E7EB]'
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-[#F8FAFC] px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full dot-pattern opacity-50" />
        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="relative">
                <motion.img 
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.3 }}
                  src="https://images.pexels.com/photos/3814446/pexels-photo-3814446.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                  alt="Restaurant Manager"
                  className="rounded-3xl shadow-2xl"
                />
                <div className="absolute -bottom-6 -right-6 w-48 h-48 rounded-2xl overflow-hidden shadow-xl border-4 border-white">
                  <img 
                    src="https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=200&w=200"
                    alt="Team"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="text-[#2563EB] font-semibold text-sm tracking-wider uppercase">About Us</span>
              <h2 className="text-4xl sm:text-5xl font-bold text-[#0F172A] font-['Outfit'] mt-4 mb-6">
                Built by Restaurant
                <br />
                <span className="gradient-text">Owners, for Owners</span>
              </h2>
              <p className="text-lg text-[#475569] mb-8 leading-relaxed">
                SmartServe was born from a simple idea: restaurant management should be smart, not hard. We've combined cutting-edge AI technology with intuitive design to create a POS system that actually helps you grow.
              </p>
              
              <div className="space-y-4">
                {[
                  { icon: Users, text: 'Trusted by 500+ restaurants worldwide' },
                  { icon: Shield, text: 'Enterprise-grade security and reliability' },
                  { icon: Clock, text: 'Setup in under 10 minutes' },
                  { icon: Sparkles, text: 'AI that learns and improves with your business' }
                ].map((item, index) => (
                  <motion.div 
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="flex items-center gap-4 group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center group-hover:bg-[#2563EB] group-hover:scale-110 transition-all">
                      <item.icon className="w-6 h-6 text-[#2563EB] group-hover:text-white transition-colors" />
                    </div>
                    <span className="text-[#0F172A] font-medium">{item.text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[#2563EB] font-semibold text-sm tracking-wider uppercase">Testimonials</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-[#0F172A] font-['Outfit'] mt-4 mb-6">
              Loved by Restaurant
              <br />
              <span className="gradient-text">Owners Everywhere</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -10 }}
                className="p-8 rounded-3xl bg-white border border-[#E5E7EB] hover:border-[#2563EB]/30 hover:shadow-xl transition-all"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-[#F59E0B] text-[#F59E0B]" />
                  ))}
                </div>
                <p className="text-[#475569] mb-6 leading-relaxed">"{testimonial.text}"</p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] flex items-center justify-center text-white font-bold">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-[#0F172A]">{testimonial.name}</p>
                    <p className="text-sm text-[#475569]">{testimonial.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 bg-[#F8FAFC] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[#2563EB] font-semibold text-sm tracking-wider uppercase">FAQ</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-[#0F172A] font-['Outfit'] mt-4 mb-6">
              Frequently Asked
              <br />
              <span className="gradient-text">Questions</span>
            </h2>
          </motion.div>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                viewport={{ once: true }}
                className="border border-[#E5E7EB] rounded-2xl overflow-hidden bg-white hover:shadow-lg transition-shadow"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full flex items-center justify-between p-6 text-left"
                  data-testid={`faq-${index}`}
                >
                  <span className="font-semibold text-[#0F172A] pr-4">{faq.question}</span>
                  <motion.div
                    animate={{ rotate: openFaq === index ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    className="w-8 h-8 rounded-full bg-[#F8FAFC] flex items-center justify-center shrink-0"
                  >
                    <ChevronDown className="w-5 h-5 text-[#475569]" />
                  </motion.div>
                </button>
                <AnimatePresence>
                  {openFaq === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-6 text-[#475569] leading-relaxed">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero opacity-95" />
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-8"
            >
              <Utensils className="w-10 h-10 text-white" />
            </motion.div>
            <h2 className="text-4xl sm:text-5xl font-bold text-white font-['Outfit'] mb-6">
              Ready to Transform
              <br />
              Your Restaurant?
            </h2>
            <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
              Join thousands of restaurants already using SmartServe to streamline operations and boost revenue.
            </p>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button 
                size="lg"
                onClick={() => navigate('/login')}
                className="bg-white text-[#2563EB] hover:bg-[#F8FAFC] px-10 py-7 text-lg font-semibold shadow-xl btn-shine"
                data-testid="cta-get-started-btn"
              >
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </motion.div>
            <p className="text-white/60 mt-6 text-sm">No credit card required • 14-day free trial</p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-[#0F172A] px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center">
                <Utensils className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-white font-['Outfit']">SmartServe</span>
            </div>
            <div className="flex items-center gap-8">
              {['Features', 'About', 'FAQ', 'Sign In'].map((item) => (
                <motion.a
                  key={item}
                  href={item === 'Sign In' ? '/login' : `#${item.toLowerCase()}`}
                  whileHover={{ y: -2 }}
                  className="text-[#94A3B8] hover:text-white transition-colors"
                >
                  {item}
                </motion.a>
              ))}
            </div>
          </div>
          <div className="border-t border-[#1E293B] mt-12 pt-8 text-center">
            <p className="text-[#64748B]">© 2026 SmartServe. All rights reserved. Built with AI-powered excellence.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
