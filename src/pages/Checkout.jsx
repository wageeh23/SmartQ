import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard, MessageCircle, Banknote, MapPin, ShoppingCart,
  ArrowLeft, Shield, Lock, Truck, ChevronDown, Check, Loader2
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCountry } from '../context/CountryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { orderAPI, paymentAPI } from '../services/api';

const GATEWAY_ICONS = {
  stripe: CreditCard,
  moyasar: CreditCard,
  paystack: CreditCard,
  telr: CreditCard,
  paymob: CreditCard,
  paypal: CreditCard,
  whatsapp: MessageCircle,
  cod: Banknote,
};

const GATEWAY_COLORS = {
  stripe: 'blue',
  moyasar: 'blue',
  paystack: 'blue',
  telr: 'blue',
  paymob: 'blue',
  paypal: 'blue',
  whatsapp: 'green',
  cod: 'yellow',
};

export default function Checkout() {
  const { items, totalItems, totalPrice, clearCart } = useCart();
  const { formatPrice, selectedCountry } = useCountry();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [gateways, setGateways] = useState([]);
  const [selectedGateway, setSelectedGateway] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingGateways, setLoadingGateways] = useState(true);
  const [countryOpen, setCountryOpen] = useState(false);
  const [shippingCost, setShippingCost] = useState(15);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(200);
  const [whatsappNumber, setWhatsappNumber] = useState('+966500000000');

  const [address, setAddress] = useState({
    street: '', city: '', state: '', zipCode: '', country: selectedCountry?.code || 'SA',
  });

  const shipping = totalPrice >= freeShippingThreshold ? 0 : shippingCost;
  const finalTotal = totalPrice + shipping;

  useEffect(() => {
    if (items.length === 0) {
      navigate('/cart');
      return;
    }
    // Fetch gateways
    paymentAPI.getGateways()
      .then(res => {
        setGateways(res.data || []);
        if (res.data?.length) setSelectedGateway(res.data[0].id);
      })
      .catch(() => {
        setGateways([
          { id: 'whatsapp', name: 'WhatsApp', icon: 'message-circle', color: 'green' },
          { id: 'cod', name: 'Cash on Delivery', icon: 'banknote', color: 'yellow' },
        ]);
        setSelectedGateway('whatsapp');
      })
      .finally(() => setLoadingGateways(false));

    // Fetch settings
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => {
        if (!d.success) return;
        if (d.data.whatsapp_number) setWhatsappNumber(d.data.whatsapp_number);
        if (d.data.shipping_cost !== undefined) setShippingCost(Number(d.data.shipping_cost));
        if (d.data.free_shipping_threshold !== undefined) setFreeShippingThreshold(Number(d.data.free_shipping_threshold));
      })
      .catch(() => {});
  }, []);

  const buildWhatsAppMessage = () => {
    const flag = selectedCountry.code.toUpperCase().split('')
      .map(c => String.fromCodePoint(127397 + c.charCodeAt(0))).join('');
    const lines = items.map(i =>
      `  • ${i.name}\n    ${i.qty} × ${formatPrice(i.price)} = *${formatPrice(i.price * i.qty)}*`
    );
    const shippingLine = shipping === 0
      ? '🚚 Shipping: *FREE* ✅'
      : `🚚 Shipping: *${formatPrice(shipping)}*`;
    const addr = address.street ? `\n📍 ${address.street}, ${address.city}, ${address.state} ${address.zipCode}` : '';
    const msg = [
      `🛒 *New Order — SmartQ* ${flag}`,
      `📍 *${selectedCountry.name}* | 💱 ${selectedCountry.currency}`,
      '━━━━━━━━━━━━━━━━━━━━',
      ...lines,
      '━━━━━━━━━━━━━━━━━━━━',
      `📦 Subtotal: *${formatPrice(totalPrice)}*`,
      shippingLine,
      `💰 *TOTAL: ${formatPrice(finalTotal)}*`,
      addr,
      '',
      '📋 Please confirm my order. Thank you!',
    ].join('\n');
    return encodeURIComponent(msg);
  };

  const handleCheckout = async () => {
    if (!selectedGateway) {
      toast.warning('Please select a payment method');
      return;
    }

    // WhatsApp — redirect directly
    if (selectedGateway === 'whatsapp') {
      const waUrl = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${buildWhatsAppMessage()}`;
      window.open(waUrl, '_blank');
      toast.success('Order sent via WhatsApp!');
      setTimeout(() => { clearCart(); navigate('/checkout/success?method=whatsapp'); }, 1000);
      return;
    }

    // COD or Card — create order first, then payment session
    if (!isAuthenticated) {
      toast.error('Please log in to place an order');
      return;
    }

    setLoading(true);
    try {
      // 1. Create the order
      const orderPayload = {
        items: items.map(i => ({ productId: i.id, quantity: i.qty })),
        shippingAddress: {
          street: address.street || 'N/A',
          city: address.city || 'N/A',
          state: address.state || 'N/A',
          zipCode: address.zipCode || '00000',
          country: address.country || selectedCountry.code,
        },
        paymentMethod: selectedGateway,
        notes: '',
      };
      const orderRes = await orderAPI.create(orderPayload);
      const orderId = orderRes.data.id;

      // 2. COD — done immediately
      if (selectedGateway === 'cod') {
        clearCart();
        toast.success('Order placed! Pay on delivery.');
        navigate(`/checkout/success?method=cod&order_id=${orderId}`);
        return;
      }

      // 3. Card payment — create session and redirect
      const paymentRes = await paymentAPI.createSession(orderId, selectedGateway);
      if (paymentRes.data.url) {
        clearCart();
        window.location.href = paymentRes.data.url;
      } else {
        toast.info('Order created! Payment will be confirmed.');
        clearCart();
        navigate(`/checkout/success?method=${selectedGateway}&order_id=${orderId}`);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) return null;

  const GatewayIcon = GATEWAY_ICONS[selectedGateway] || CreditCard;

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-yellow/10 rounded-xl flex items-center justify-center">
              <Lock className="w-5 h-5 text-primary-yellow" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Secure Checkout</h1>
              <p className="text-sm text-gray-400">{totalItems} {totalItems === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
          <Link to="/cart" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to Cart
          </Link>
        </motion.div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left — Shipping + Payment Method */}
          <div className="lg:col-span-3 space-y-6">

            {/* Shipping Address */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className="bg-secondary-light border border-gray-800 rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary-yellow" /> Shipping Address
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs text-gray-400 mb-1 block">Street Address</label>
                  <input className="admin-input w-full" placeholder="123 Main St" value={address.street}
                    onChange={e => setAddress(a => ({ ...a, street: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">City</label>
                  <input className="admin-input w-full" placeholder="Riyadh" value={address.city}
                    onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">State / Province</label>
                  <input className="admin-input w-full" placeholder="Riyadh Region" value={address.state}
                    onChange={e => setAddress(a => ({ ...a, state: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">ZIP / Postal Code</label>
                  <input className="admin-input w-full" placeholder="12345" value={address.zipCode}
                    onChange={e => setAddress(a => ({ ...a, zipCode: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Country</label>
                  <div className="admin-input w-full flex items-center gap-2">
                    <img src={selectedCountry.flag} alt="" className="w-6 h-4 rounded" />
                    <span className="text-sm">{selectedCountry.name}</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Payment Method */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-secondary-light border border-gray-800 rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-yellow" /> Payment Method
              </h2>

              {loadingGateways ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-primary-yellow animate-spin" />
                </div>
              ) : (
                <div className="space-y-3">
                  {gateways.map(gw => {
                    const Icon = GATEWAY_ICONS[gw.id] || CreditCard;
                    const color = GATEWAY_COLORS[gw.id] || 'blue';
                    const isSelected = selectedGateway === gw.id;
                    return (
                      <motion.button
                        key={gw.id}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedGateway(gw.id)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                          isSelected
                            ? `border-${color}-500/50 bg-${color}-500/5 ring-1 ring-${color}-500/30`
                            : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isSelected ? `bg-${color}-500/20` : 'bg-gray-700'
                        }`}>
                          <Icon className={`w-5 h-5 ${isSelected ? `text-${color}-400` : 'text-gray-400'}`} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className={`font-semibold text-sm ${isSelected ? 'text-white' : 'text-gray-300'}`}>{gw.name}</p>
                          {gw.id === 'cod' && <p className="text-xs text-gray-500">Pay when you receive your order</p>}
                          {gw.id === 'whatsapp' && <p className="text-xs text-gray-500">Send order details via WhatsApp</p>}
                          {['stripe', 'moyasar', 'paystack', 'telr', 'paymob'].includes(gw.id) && (
                            <p className="text-xs text-gray-500">Visa, Mastercard, Mada & more</p>
                          )}
                          {gw.id === 'paypal' && <p className="text-xs text-gray-500">Pay with your PayPal account or card</p>}
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected ? `border-${color}-400 bg-${color}-400` : 'border-gray-600'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* Card logos */}
              {['stripe', 'moyasar', 'paystack', 'telr', 'paymob', 'paypal'].includes(selectedGateway) && (
                <div className="mt-4 flex gap-2">
                  {['Visa', 'Mastercard', 'Mada', 'Amex'].map(card => (
                    <span key={card} className="px-3 py-1.5 bg-gray-800 rounded-lg text-xs text-gray-300 border border-gray-700">{card}</span>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* Right — Order Summary */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="lg:col-span-2">
            <div className="bg-secondary-light border border-gray-800 rounded-2xl p-6 sticky top-28">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary-yellow" /> Order Summary
              </h2>

              {/* Items */}
              <div className="space-y-3 mb-5 max-h-60 overflow-y-auto scrollbar-thin">
                {items.map(item => (
                  <div key={item.id} className="flex gap-3 items-center">
                    <img src={item.image} alt={item.name} loading="lazy"
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.qty} × {formatPrice(item.price)}</p>
                    </div>
                    <span className="text-sm font-semibold text-primary-yellow">{formatPrice(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-2 text-sm border-t border-gray-700 pt-4 mb-5">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span className="text-white">{formatPrice(totalPrice)}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> Shipping</span>
                  {shipping === 0
                    ? <span className="text-green-400 font-medium">FREE</span>
                    : <span className="text-white">{formatPrice(shipping)}</span>
                  }
                </div>
                <div className="border-t border-gray-700 pt-3 flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="gradient-text text-lg">{formatPrice(finalTotal)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <motion.button
                onClick={handleCheckout}
                disabled={loading || !selectedGateway}
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.97 }}
                className={`w-full flex items-center justify-center gap-3 font-bold py-4 px-6 rounded-xl transition-colors mb-3 ${
                  selectedGateway === 'whatsapp'
                    ? 'bg-green-500 hover:bg-green-400 text-white'
                    : selectedGateway === 'cod'
                    ? 'bg-primary-yellow hover:bg-primary-light text-secondary-dark'
                    : 'bg-blue-500 hover:bg-blue-400 text-white'
                } disabled:opacity-50`}
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                ) : (
                  <>
                    <GatewayIcon className="w-5 h-5" />
                    {selectedGateway === 'whatsapp' ? 'Order via WhatsApp' :
                     selectedGateway === 'cod' ? 'Place Order (COD)' :
                     'Pay Now'}
                  </>
                )}
              </motion.button>

              {/* Security badge */}
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mt-2">
                <Shield className="w-3.5 h-3.5" />
                <span>Secured with SSL encryption</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
