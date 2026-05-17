import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Package, ArrowRight, Loader2, MessageCircle, Banknote, CreditCard } from 'lucide-react';
import { paymentAPI } from '../services/api';

const METHOD_INFO = {
  whatsapp: { icon: MessageCircle, color: 'green', title: 'Order Sent via WhatsApp!', desc: 'Your order details have been sent. Our team will confirm shortly.' },
  cod: { icon: Banknote, color: 'yellow', title: 'Order Placed Successfully!', desc: 'Pay when your order arrives. We\'ll notify you when it ships.' },
  stripe: { icon: CreditCard, color: 'blue', title: 'Payment Successful!', desc: 'Your payment has been processed and your order is confirmed.' },
  moyasar: { icon: CreditCard, color: 'blue', title: 'Payment Successful!', desc: 'Your payment has been processed via Moyasar.' },
  paystack: { icon: CreditCard, color: 'blue', title: 'Payment Successful!', desc: 'Your payment has been processed via Paystack.' },
  telr: { icon: CreditCard, color: 'blue', title: 'Payment Successful!', desc: 'Your payment has been processed via Telr.' },
  paymob: { icon: CreditCard, color: 'blue', title: 'Payment Successful!', desc: 'Your payment has been processed via Paymob.' },
  paypal: { icon: CreditCard, color: 'blue', title: 'PayPal Payment Successful!', desc: 'Your PayPal payment has been captured and your order is confirmed.' },
};

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const method = params.get('method') || params.get('gateway') || 'cod';
  const orderId = params.get('order_id');
  const sessionId = params.get('session_id');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(method === 'whatsapp' || method === 'cod');

  useEffect(() => {
    if (sessionId && method && !['whatsapp', 'cod'].includes(method)) {
      setVerifying(true);
      paymentAPI.verify(sessionId, method)
        .then(res => { setVerified(res.data?.paid); })
        .catch(() => { setVerified(false); })
        .finally(() => setVerifying(false));
    }
  }, [sessionId, method]);

  const info = METHOD_INFO[method] || METHOD_INFO.cod;
  const Icon = info.icon;

  return (
    <div className="min-h-screen pt-28 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 15 }}
        className="text-center max-w-md"
      >
        {verifying ? (
          <>
            <div className="w-24 h-24 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-12 h-12 text-blue-400 animate-spin" />
            </div>
            <h2 className="text-2xl font-bold mb-3">Verifying Payment...</h2>
            <p className="text-gray-400">Please wait while we confirm your payment.</p>
          </>
        ) : verified ? (
          <>
            <motion.div
              animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 0.6 }}
              className={`w-24 h-24 bg-${info.color}-500/20 rounded-full flex items-center justify-center mx-auto mb-6`}
            >
              <CheckCircle className={`w-12 h-12 text-${info.color}-400`} />
            </motion.div>
            <h2 className="text-3xl font-bold mb-3">{info.title}</h2>
            <p className="text-gray-400 mb-2">{info.desc}</p>
            {orderId && (
              <p className="text-xs text-gray-500 mb-6">
                Order ID: <span className="text-primary-yellow font-mono">{orderId.slice(0, 8)}...</span>
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              <Link to="/products"
                className="btn-primary inline-flex items-center justify-center gap-2">
                <Package className="w-4 h-4" /> Continue Shopping
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CreditCard className="w-12 h-12 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold mb-3">Payment Not Confirmed</h2>
            <p className="text-gray-400 mb-6">We couldn't verify your payment. If you were charged, please contact support.</p>
            <Link to="/cart" className="btn-primary inline-flex items-center gap-2">
              <ArrowRight className="w-4 h-4" /> Back to Cart
            </Link>
          </>
        )}
      </motion.div>
    </div>
  );
}
