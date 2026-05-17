import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, ShoppingCart, Eye, Check } from 'lucide-react';
import { useCountry } from '../../context/CountryContext';
import { useCart } from '../../context/CartContext';

function ProductCard({ product, index, viewMode = 'grid' }) {
  const { formatPrice } = useCountry();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!product.in_stock) return;
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const rating = product.rating || 0;
  const reviews = product.reviews || 0;

  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ delay: index * 0.05 }}
        className="card group flex gap-4 items-center"
      >
        <Link to={`/product/${product.id}`} className="flex-shrink-0">
          <img src={product.image} alt={product.name} loading="lazy"
            className="w-24 h-24 object-cover rounded-xl group-hover:scale-105 transition-transform duration-300" />
        </Link>
        <div className="flex-1 min-w-0">
          <span className="text-xs text-primary-yellow uppercase tracking-wider">{product.category}</span>
          <Link to={`/product/${product.id}`}>
            <h3 className="font-bold text-lg group-hover:text-primary-yellow transition-colors truncate">{product.name}</h3>
          </Link>
          <p className="text-gray-400 text-sm line-clamp-2 mt-0.5">{product.description}</p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-3.5 h-3.5 ${i < Math.floor(rating) ? 'text-primary-yellow fill-primary-yellow' : 'text-gray-600'}`} />
              ))}
            </div>
            <span className="text-xs text-gray-500">({reviews})</span>
          </div>
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-2">
          <div className="text-right">
            <span className="text-xl font-bold gradient-text">{formatPrice(product.price)}</span>
            {product.original_price > product.price && (
              <span className="ml-2 text-sm text-gray-500 line-through">{formatPrice(product.original_price)}</span>
            )}
          </div>
          <motion.button onClick={handleAdd} whileTap={{ scale: product.in_stock ? 0.93 : 1 }}
            disabled={!product.in_stock}
            className={`flex items-center gap-1.5 text-sm py-2 px-4 rounded-lg font-bold transition-all duration-300 ${
              !product.in_stock ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : added ? 'bg-green-500 text-white' : 'bg-primary-yellow text-secondary-dark hover:bg-primary-light'
            }`}>
            {!product.in_stock ? <><ShoppingCart className="w-4 h-4" />Out of Stock</> : added ? <><Check className="w-4 h-4" />Added!</> : <><ShoppingCart className="w-4 h-4" />Add to Cart</>}
          </motion.button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      className="card group overflow-hidden"
    >
      {/* Image */}
      <div className="relative overflow-hidden rounded-xl mb-4">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
        />
        {product.original_price > product.price && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            -{Math.round((1 - product.price / product.original_price) * 100)}%
          </span>
        )}
        {!product.in_stock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-xl">
            <span className="bg-red-500/90 text-white text-sm font-bold px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-secondary-dark/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
          <div className="flex gap-2">
            <motion.button
              onClick={handleAdd}
              whileTap={{ scale: 0.9 }}
              className={`p-2 rounded-lg transition-all duration-300 ${added ? 'bg-green-500' : 'bg-primary-yellow hover:bg-primary-light'}`}
            >
              <AnimatePresence mode="wait">
                {added
                  ? <motion.span key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check className="w-5 h-5 text-white" /></motion.span>
                  : <motion.span key="cart" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><ShoppingCart className="w-5 h-5 text-secondary-dark" /></motion.span>
                }
              </AnimatePresence>
            </motion.button>
            <Link to={`/product/${product.id}`} className="p-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition-colors">
              <Eye className="w-5 h-5 text-white" />
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-2">
        <span className="text-xs text-primary-yellow uppercase tracking-wider">
          {product.category}
        </span>
        <Link to={`/product/${product.id}`}>
          <h3 className="font-bold text-lg group-hover:text-primary-yellow transition-colors cursor-pointer">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${
                  i < Math.floor(rating)
                    ? 'text-primary-yellow fill-primary-yellow'
                    : 'text-gray-600'
                }`}
              />
            ))}
          </div>
          <span className="text-sm text-gray-400">({reviews})</span>
        </div>

        {/* Price + Add to Cart */}
        <div className="flex items-center justify-between pt-2 gap-2">
          <div className="flex flex-col">
            <span className="text-xl font-bold gradient-text">
              {formatPrice(product.price)}
            </span>
            {product.original_price > product.price && (
              <span className="text-xs text-gray-500 line-through">{formatPrice(product.original_price)}</span>
            )}
          </div>
          <motion.button
            onClick={handleAdd}
            disabled={!product.in_stock}
            whileTap={{ scale: product.in_stock ? 0.93 : 1 }}
            className={`flex items-center gap-1.5 text-sm py-2 px-3 rounded-lg font-bold transition-all duration-300 ${
              !product.in_stock ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : added ? 'bg-green-500 text-white'
              : 'bg-primary-yellow text-secondary-dark hover:bg-primary-light'
            }`}
          >
            {!product.in_stock ? <ShoppingCart className="w-4 h-4" /> : added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
            {!product.in_stock ? 'Out of Stock' : added ? 'Added!' : 'Add'}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

export default ProductCard;
