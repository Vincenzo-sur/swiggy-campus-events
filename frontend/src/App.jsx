import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CartSwitchModal } from './components/CartSwitchModal';
import { Navbar } from './components/Navbar';
import { CartProvider } from './context/CartContext';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrderHistoryPage } from './pages/OrderHistoryPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { OrganiserPage } from './pages/OrganiserPage';
import { StallMenuPage } from './pages/StallMenuPage';
import { VendorDashboardPage } from './pages/VendorDashboardPage';
import { EASE_OUT_EXPO } from './utils/motion';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/stalls/:stallId" element={<StallMenuPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route path="/orders/:orderId" element={<OrderTrackingPage />} />
          <Route path="/vendor" element={<VendorDashboardPage />} />
          <Route path="/organiser" element={<OrganiserPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-[#FAF8F5] text-zinc-900">
            <Navbar />
            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
              <AnimatedRoutes />
            </main>
            <CartSwitchModal />
          </div>
        </BrowserRouter>
      </CartProvider>
    </MotionConfig>
  );
}
