import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { XCircle, ArrowLeft, ShoppingCart } from 'lucide-react';

export default function CheckoutCancel() {
  const [params] = useSearchParams();
  const orderId = params.get('order_id');

  return (
    <div className="min-h-screen pt-28 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 15 }}
        className="text-center max-w-md"
      >
        <motion.div
          animate={{ y: [-5, 5, -5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <XCircle className="w-12 h-12 text-red-400" />
        </motion.div>

        <h2 className="text-3xl font-bold mb-3">Payment Cancelled</h2>
        <p className="text-gray-400 mb-2">Your payment was cancelled. No charges were made.</p>
        {orderId && (
          <p className="text-xs text-gray-500 mb-6">
            Order <span className="text-primary-yellow font-mono">{orderId.slice(0, 8)}</span> is saved — you can try again.
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
          <Link to="/cart"
            className="inline-flex items-center justify-center gap-2 bg-secondary-light border border-gray-700 text-white px-6 py-3 rounded-xl hover:bg-gray-800 transition-colors">
            <ShoppingCart className="w-4 h-4" /> Back to Cart
          </Link>
          <Link to="/products"
            className="btn-primary inline-flex items-center justify-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Browse Products
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
