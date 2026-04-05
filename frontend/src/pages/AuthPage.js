import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { getDefaultRouteForRole, ROLES } from '../lib/rbac';
import { Utensils, Mail, Lock, User, ArrowRight, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';

const formatApiError = (detail) => {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  }
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
};

const AuthLeftPanel = React.memo(function AuthLeftPanel() {
  return (
    <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#233A56]">
      <video
        className="absolute inset-0 w-full h-full object-contain object-center"
        src="/assets/login-animation.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      />
      {/* Strong mask for bottom watermark area */}
      <div className="absolute bottom-0 left-0 right-0 h-8 bg-[#233A56]" />
      <div className="absolute bottom-0 right-0 w-36 h-14 bg-[#233A56]" />
    </div>
  );
});

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.WAITER);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const user = await login(email, password, role);
        navigate(getDefaultRouteForRole(user?.role));
      } else {
        const user = await register(name, email, password, role);
        navigate(getDefaultRouteForRole(user?.role));
      }
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden" data-testid="auth-page">
      <AuthLeftPanel />
      {/* Right side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#2563EB]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#8B5CF6]/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md relative z-10"
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-[#475569] hover:text-[#0F172A] mb-6 transition-colors"
            data-testid="auth-back-home-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>

          {/* Mobile Logo */}
          <Link to="/" className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] rounded-2xl flex items-center justify-center">
              <Utensils className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-[#0F172A] font-['Outfit']">SmartServe</span>
          </Link>

          <div>
            <h2 className="text-4xl font-bold text-[#0F172A] font-['Outfit'] mb-2">
              {isLogin ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="text-[#475569] mb-8 text-lg">
              {isLogin ? 'Sign in to access your POS dashboard' : 'Get started with SmartServe POS'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              <span className="text-sm text-[#DC2626]">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-[#0F172A] font-medium">Name</Label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] group-focus-within:text-[#2563EB] transition-colors" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-12 h-14 border-2 border-[#E5E7EB] focus:border-[#2563EB] focus:ring-0 rounded-xl text-lg transition-all"
                    required={!isLogin}
                    data-testid="register-name-input"
                  />
                </div>
              </div>
            )}

            <motion.div 
              className="space-y-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Label htmlFor="email" className="text-[#0F172A] font-medium">Email</Label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] group-focus-within:text-[#2563EB] transition-colors" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-12 h-14 border-2 border-[#E5E7EB] focus:border-[#2563EB] focus:ring-0 rounded-xl text-lg transition-all"
                  required
                  data-testid="auth-email-input"
                />
              </div>
            </motion.div>

            <motion.div 
              className="space-y-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Label htmlFor="role" className="text-[#0F172A] font-medium">Role</Label>
              <div className="relative group">
                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] group-focus-within:text-[#2563EB] transition-colors z-10 pointer-events-none" />
                <Select value={role} onValueChange={(value) => setRole(value)}>
                  <SelectTrigger
                    id="role"
                    className="pl-12 h-14 border-2 border-[#E5E7EB] focus:border-[#2563EB] focus:ring-0 rounded-xl text-lg bg-white text-[#0F172A]"
                    data-testid="auth-role-select"
                  >
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ROLES.ADMIN}>Admin</SelectItem>
                    <SelectItem value={ROLES.WAITER}>Waiter</SelectItem>
                    <SelectItem value={ROLES.CHEF}>Kitchen Staff (Chef)</SelectItem>
                    <SelectItem value={ROLES.CUSTOMER}>Customer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </motion.div>

            <motion.div 
              className="space-y-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Label htmlFor="password" className="text-[#0F172A] font-medium">Password</Label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] group-focus-within:text-[#2563EB] transition-colors" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 h-14 border-2 border-[#E5E7EB] focus:border-[#2563EB] focus:ring-0 rounded-xl text-lg transition-all"
                  required
                  data-testid="auth-password-input"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white font-semibold rounded-xl text-lg transition-all shadow-lg shadow-[#2563EB]/30 hover:shadow-xl hover:shadow-[#2563EB]/40 btn-shine"
                  data-testid="auth-submit-btn"
                >
                  {loading ? (
                    <span className="flex items-center gap-3">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
                      />
                      {isLogin ? 'Signing in...' : 'Creating account...'}
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      {isLogin ? 'Sign in' : 'Create account'}
                      <ArrowRight className="w-5 h-5" />
                    </span>
                  )}
                </Button>
              </motion.div>
            </motion.div>
          </form>

          <motion.div 
            className="mt-8 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-[#475569] hover:text-[#2563EB] transition-colors"
              data-testid="auth-toggle-btn"
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span className="font-semibold text-[#2563EB] hover:underline">
                {isLogin ? 'Sign up' : 'Sign in'}
              </span>
            </button>
          </motion.div>

          {/* Demo credentials hint */}
          {isLogin && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-6 p-4 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]"
            >
              <p className="text-sm text-[#475569] text-center">
                <span className="font-medium text-[#0F172A]">Demo:</span> admin@smartserve.com / admin123
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;
