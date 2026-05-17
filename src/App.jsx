import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect, Component, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'framer-motion';
import LoadingSpinner from './components/ui/LoadingSpinner';
import { ToastProvider } from './components/ui/Toast';

class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, background: '#0d0d0d', color: '#fff', minHeight: '100vh', fontFamily: 'monospace' }}>
          <h2 style={{ color: '#FFD700', marginBottom: 16 }}>⚠️ Runtime Error</h2>
          <pre style={{ color: '#ff6b6b', whiteSpace: 'pre-wrap', fontSize: 13 }}>{this.state.error.toString()}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Components (always loaded)
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';

// Lazy-loaded pages (code splitting)
const Home = lazy(() => import('./pages/Home'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const CheckoutSuccess = lazy(() => import('./pages/CheckoutSuccess'));
const CheckoutCancel = lazy(() => import('./pages/CheckoutCancel'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));

// Context
import { CountryProvider } from './context/CountryContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

function AdminGuard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner text="Loading..." />;
  if (!user || user.role !== 'admin') return <AdminLogin />;
  return children;
}

function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    // Update document direction based on language
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  return (
    <ErrorBoundary>
    <ToastProvider>
    <AuthProvider>
    <CartProvider>
    <CountryProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-secondary-dark">
          <Header />
          <main className="flex-grow">
            <Suspense fallback={<LoadingSpinner text="Loading..." />}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Products />} />
                <Route path="/product/:id" element={<ProductDetails />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/checkout/success" element={<CheckoutSuccess />} />
                <Route path="/checkout/cancel" element={<CheckoutCancel />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminGuard><AdminDashboard /></AdminGuard>} />
                <Route path="/admin/products" element={<AdminGuard><AdminProducts /></AdminGuard>} />
                <Route path="/admin/orders" element={<AdminGuard><AdminOrders /></AdminGuard>} />
                <Route path="/admin/settings" element={<AdminGuard><AdminSettings /></AdminGuard>} />
                <Route path="/admin/payments" element={<AdminGuard><AdminPayments /></AdminGuard>} />
                <Route path="/admin/users" element={<AdminGuard><AdminUsers /></AdminGuard>} />
                <Route path="/admin/categories" element={<AdminGuard><AdminCategories /></AdminGuard>} />
              </Routes>
            </AnimatePresence>
            </Suspense>
          </main>
          <Footer />
        </div>
      </Router>
    </CountryProvider>
    </CartProvider>
    </AuthProvider>
    </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
