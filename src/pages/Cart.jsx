import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart, Trash2, Plus, Minus, ArrowLeft,
  Package, Tag, ChevronRight, ChevronDown, MapPin
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCountry } from '../context/CountryContext';
import { useToast } from '../components/ui/Toast';

export default function Cart() {
  const { items, removeItem, updateQty, clearCart, totalItems, totalPrice } = useCart();
  const { formatPrice, selectedCountry, setSelectedCountry, countries } = useCountry();
  const toast = useToast();
  const [removingId, setRemovingId] = useState(null);
  const [countryOpen, setCountryOpen] = useState(false);
  const [shippingCost, setShippingCost] = useState(15);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(200);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => {
        if (!d.success) return;
        if (d.data.shipping_cost !== undefined) setShippingCost(Number(d.data.shipping_cost));
        if (d.data.free_shipping_threshold !== undefined) setFreeShippingThreshold(Number(d.data.free_shipping_threshold));
      })
      .catch(() => {});
  }, []);

  const shipping = totalPrice >= freeShippingThreshold ? 0 : shippingCost;
  const finalTotal = totalPrice + shipping;

  const handleRemove = (id) => {
    setRemovingId(id);
    setTimeout(() => { removeItem(id); setRemovingId(null); toast.info('Item removed from cart'); }, 300);
  };


  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-yellow/10 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-primary-yellow" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Shopping Cart</h1>
              <p className="text-sm text-gray-400">{totalItems} {totalItems === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
          <Link to="/products" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
        </motion.div>

        {/* Empty State */}
        {items.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            className="text-center py-24">
            <motion.div
              animate={{ y: [-8, 8, -8] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="w-28 h-28 bg-secondary-light rounded-3xl flex items-center justify-center mx-auto mb-6"
            >
              <ShoppingCart className="w-14 h-14 text-gray-600" />
            </motion.div>
            <h2 className="text-2xl font-bold mb-3">Your cart is empty</h2>
            <p className="text-gray-400 mb-8">Browse our products and add items to your cart.</p>
            <Link to="/products" className="btn-primary inline-flex items-center gap-2">
              <Package className="w-4 h-4" /> Browse Products
            </Link>
          </motion.div>
        )}

        {/* Cart Content */}
        {items.length > 0 && (
          <div className="grid lg:grid-cols-3 gap-8">

            {/* Items List */}
            <div className="lg:col-span-2 space-y-4">
              <AnimatePresence>
                {items.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: removingId === item.id ? 0 : 1, x: removingId === item.id ? 30 : 0 }}
                    exit={{ opacity: 0, x: 30, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-secondary-light border border-gray-800 rounded-2xl p-4 flex gap-4 items-center"
                  >
                    {/* Image */}
                    <div className="relative flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 rounded-xl object-cover border border-gray-700"
                      />
                      <span className="absolute -top-2 -right-2 w-5 h-5 bg-primary-yellow text-secondary-dark text-xs font-bold rounded-full flex items-center justify-center">
                        {item.qty}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <span className="text-xs text-primary-yellow uppercase tracking-wider">{item.category}</span>
                      <h3 className="font-bold text-white truncate">{item.name}</h3>
                      <p className="text-lg font-bold gradient-text mt-1">{formatPrice(item.price)}</p>
                    </div>

                    {/* Qty Controls */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <motion.button whileTap={{ scale: 0.85 }}
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition-colors">
                        <Minus className="w-3 h-3" />
                      </motion.button>
                      <span className="w-8 text-center font-bold text-white">{item.qty}</span>
                      <motion.button whileTap={{ scale: 0.85 }}
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        className="w-8 h-8 rounded-lg bg-primary-yellow/20 hover:bg-primary-yellow/30 text-primary-yellow flex items-center justify-center transition-colors">
                        <Plus className="w-3 h-3" />
                      </motion.button>
                    </div>

                    {/* Item Total */}
                    <div className="text-right flex-shrink-0 hidden sm:block">
                      <p className="text-xs text-gray-500 mb-1">Total</p>
                      <p className="font-bold text-white">{formatPrice(item.price * item.qty)}</p>
                    </div>

                    {/* Remove */}
                    <motion.button whileTap={{ scale: 0.85 }}
                      onClick={() => handleRemove(item.id)}
                      className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center transition-colors flex-shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Clear Cart */}
              <button onClick={() => { clearCart(); toast.warning('Cart cleared'); }}
                className="text-sm text-gray-500 hover:text-red-400 transition-colors flex items-center gap-1 pt-2">
                <Trash2 className="w-3 h-3" /> Clear all items
              </button>
            </div>

            {/* Order Summary */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-1">
              <div className="bg-secondary-light border border-gray-800 rounded-2xl p-6 sticky top-28">
                <h2 className="text-lg font-bold mb-5 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-primary-yellow" /> Order Summary
                </h2>

                <div className="space-y-3 text-sm mb-5">
                  <div className="flex justify-between text-gray-400">
                    <span>Subtotal ({totalItems} items)</span>
                    <span className="text-white font-medium">{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span>Shipping</span>
                    {shippingCost === 0 || shipping === 0
                      ? <span className="text-green-400 font-medium">FREE</span>
                      : <span className="text-white font-medium">{formatPrice(shipping)}</span>
                    }
                  </div>
                  {shippingCost > 0 && shipping > 0 && (
                    <p className="text-xs text-gray-600">Free shipping on orders over {formatPrice(freeShippingThreshold)}</p>
                  )}
                  <div className="border-t border-gray-700 pt-3 flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="gradient-text text-lg">{formatPrice(finalTotal)}</span>
                  </div>
                </div>

                {/* Country Selector */}
                <div className="relative mb-5">
                  <p className="text-xs text-gray-400 mb-1.5 flex items-center gap-1"><MapPin className="w-3 h-3" /> Delivering to</p>
                  <button
                    onClick={() => setCountryOpen(o => !o)}
                    className="w-full flex items-center justify-between gap-2 bg-gray-800/60 hover:bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <img src={selectedCountry.flag} alt={selectedCountry.name} className="w-6 h-4 rounded object-cover flex-shrink-0" />
                      <span className="text-sm font-medium">{selectedCountry.name}</span>
                      <span className="text-xs text-gray-500">{selectedCountry.currencySymbol}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${countryOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {countryOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="absolute z-20 top-full mt-1 left-0 right-0 bg-gray-900 border border-gray-700 rounded-xl overflow-hidden shadow-xl max-h-52 overflow-y-auto"
                      >
                        {countries.map(c => (
                          <button
                            key={c.code}
                            onClick={() => { setSelectedCountry(c); setCountryOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-gray-800 transition-colors ${selectedCountry.code === c.code ? 'bg-primary-yellow/10 text-primary-yellow' : 'text-gray-300'}`}
                          >
                            <img src={c.flag} alt={c.name} className="w-6 h-4 rounded object-cover flex-shrink-0" />
                            <span className="flex-1 text-left">{c.name}</span>
                            <span className="text-xs text-gray-500">{c.currencySymbol}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Proceed to Checkout */}
                <Link to="/checkout">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full flex items-center justify-center gap-3 bg-primary-yellow hover:bg-primary-light text-secondary-dark font-bold py-4 px-6 rounded-xl transition-colors mb-3"
                  >
                    <ChevronRight className="w-5 h-5" />
                    Proceed to Checkout
                  </motion.button>
                </Link>

                <p className="text-xs text-center text-gray-500">
                  Choose your payment method on the next page
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
