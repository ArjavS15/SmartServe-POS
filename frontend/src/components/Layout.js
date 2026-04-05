import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Grid3X3, 
  ShoppingCart, 
  ChefHat, 
  BarChart3,
  ClipboardList,
  LogOut,
  Menu,
  X,
  Utensils,
  Monitor,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { canAccessRole, ROLES } from '../lib/rbac';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: [ROLES.ADMIN] },
    { path: '/tables', icon: Grid3X3, label: 'Tables', roles: [ROLES.ADMIN, ROLES.WAITER] },
    { path: '/orders', icon: ShoppingCart, label: 'Orders', roles: [ROLES.ADMIN, ROLES.WAITER] },
    { path: '/online-orders', icon: ClipboardList, label: 'Online Orders', roles: [ROLES.ADMIN] },
    { path: '/kitchen', icon: ChefHat, label: 'Kitchen', roles: [ROLES.ADMIN, ROLES.CHEF] },
    { path: '/reports', icon: BarChart3, label: 'Reports', roles: [ROLES.ADMIN] },
    { path: '/customer-display', icon: Monitor, label: 'Display', roles: [ROLES.ADMIN, ROLES.CUSTOMER] },
  ];

  const visibleNavItems = navItems.filter((item) => canAccessRole(user?.role, item.roles));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/orders') {
      return location.pathname.startsWith('/orders') || location.pathname.startsWith('/payment');
    }
    if (path === '/online-orders') {
      return location.pathname.startsWith('/online-orders');
    }
    return location.pathname === path;
  };

  const sidebarVariants = {
    open: { width: 280 },
    closed: { width: 80 }
  };

  const linkVariants = {
    open: { opacity: 1, x: 0 },
    closed: { opacity: 0, x: -10 }
  };

  return (
    <div className="h-screen bg-[#F8FAFC] flex overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={sidebarOpen ? 'open' : 'closed'}
        variants={sidebarVariants}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex h-screen shrink-0 flex-col bg-white border-r border-[#E5E7EB] relative z-20"
      >
        {/* Logo */}
        <div className="h-20 flex items-center justify-between px-4 border-b border-[#E5E7EB]">
          <Link to="/dashboard" className="flex items-center gap-3">
            <motion.div 
              whileHover={{ rotate: 10, scale: 1.1 }}
              transition={{ type: 'spring', stiffness: 400 }}
              className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center shrink-0 shadow-lg shadow-[#2563EB]/30"
            >
              <Utensils className="w-6 h-6 text-white" />
            </motion.div>
            <AnimatePresence>
              {sidebarOpen && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="text-xl font-bold text-[#0F172A] font-['Outfit']"
                >
                  SmartServe
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {visibleNavItems.map((item, index) => (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${
                  isActive(item.path)
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-lg shadow-[#2563EB]/30'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#2563EB]'
                }`}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                {/* Hover highlight effect */}
                {!isActive(item.path) && (
                  <motion.div
                    className="absolute inset-0 bg-[#2563EB]/5 opacity-0 group-hover:opacity-100 transition-opacity"
                    layoutId="navHover"
                  />
                )}
                
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                </motion.div>
                
                <AnimatePresence>
                  {sidebarOpen && (
                    <motion.span
                      variants={linkVariants}
                      initial="closed"
                      animate="open"
                      exit="closed"
                      className="font-medium"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Active indicator */}
                {isActive(item.path) && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute right-2 w-2 h-2 bg-white rounded-full"
                  />
                )}
              </Link>
            </motion.div>
          ))}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-[#E5E7EB]">
          <motion.div 
            className={`flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] ${sidebarOpen ? '' : 'justify-center'}`}
            whileHover={{ scale: 1.02 }}
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] flex items-center justify-center text-white font-bold shadow-md shrink-0">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <AnimatePresence>
              {sidebarOpen && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="flex-1 min-w-0"
                >
                  <p className="font-semibold text-[#0F172A] truncate">{user?.name}</p>
                  <p className="text-xs text-[#475569] truncate">{user?.email}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          
          <motion.button
            whileHover={{ scale: 1.02, x: 5 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleLogout}
            className={`mt-3 flex items-center gap-3 w-full px-4 py-3 rounded-xl text-[#DC2626] hover:bg-[#DC2626]/10 transition-all ${
              sidebarOpen ? '' : 'justify-center'
            }`}
            data-testid="logout-btn"
          >
            <LogOut className="w-5 h-5" />
            <AnimatePresence>
              {sidebarOpen && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="font-medium"
                >
                  Logout
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Toggle Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-4 top-24 w-8 h-8 bg-white border border-[#E5E7EB] rounded-full shadow-md flex items-center justify-center text-[#475569] hover:text-[#2563EB] hover:border-[#2563EB] transition-colors z-30"
          data-testid="sidebar-toggle"
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </motion.button>
      </motion.aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/90 backdrop-blur-md border-b border-[#E5E7EB] z-50">
        <div className="flex items-center justify-between h-full px-4">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center">
              <Utensils className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-[#0F172A] font-['Outfit']">SmartServe</span>
          </Link>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
          >
            <AnimatePresence mode="wait">
              {mobileMenuOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                >
                  <X className="w-6 h-6" />
                </motion.div>
              ) : (
                <motion.div
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                >
                  <Menu className="w-6 h-6" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-0 top-16 bg-black/20 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed top-16 left-0 bottom-0 w-72 bg-white z-50 shadow-2xl"
            >
              <nav className="p-4 space-y-2">
                {visibleNavItems.map((item, index) => (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                        isActive(item.path)
                          ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white'
                          : 'text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <div className="p-4 border-t border-[#E5E7EB]">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-[#DC2626] hover:bg-[#DC2626]/10"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto overflow-x-hidden pt-16 lg:pt-0">
        <div className="h-full">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
