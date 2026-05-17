import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingCart, Star, Minus, Plus, Heart, Loader } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useCountry } from '../context/CountryContext';
import { useCart } from '../context/CartContext';

const API = '/api';

function parseField(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
}

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { formatPrice } = useCountry();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/products/${id}`)
      .then(r => r.json())
      .then(d => { setProduct(d.success ? d.data : null); setLoading(false); })
      .catch(() => { setProduct(null); setLoading(false); });
  }, [id]);

  const handleAddToCart = () => {
    addItem(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 text-primary-yellow animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Product Not Found</h1>
          <button onClick={() => navigate('/products')} className="btn-primary">
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  const specs = parseField(product.specs);
  const features = parseField(product.features);
  const allImages = [product.image, ...(product.extra_images || [])].filter(Boolean);

  return (
    <div className="pt-20 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Back Button */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/products')}
          className="flex items-center gap-2 text-gray-400 hover:text-primary-yellow transition-colors mb-8"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Products
        </motion.button>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Image Section */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="aspect-square bg-secondary-light rounded-2xl overflow-hidden mb-4">
              <img
                src={allImages[activeImage] || allImages[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {allImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-colors ${
                      activeImage === i ? 'border-primary-yellow' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`View ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Info Section */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <div>
              <span className="text-primary-yellow text-sm font-medium uppercase tracking-wider">
                {product.category}
              </span>
              <h1 className="text-3xl md:text-4xl font-bold mt-2">{product.name}</h1>
              <div className="flex items-center gap-4 mt-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < Math.floor(product.rating || 0)
                          ? 'text-primary-yellow fill-primary-yellow'
                          : 'text-gray-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-gray-400">({product.reviews || 0} reviews)</span>
                {product.in_stock ? (
                  <span className="text-green-400 text-sm font-medium">In Stock</span>
                ) : (
                  <span className="text-red-400 text-sm font-medium">Out of Stock</span>
                )}
              </div>
            </div>

            <p className="text-gray-400 text-lg leading-relaxed">
              {product.description}
            </p>

            {/* Price */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-3xl font-bold gradient-text">
                {formatPrice(product.price)}
              </span>
              {product.original_price > product.price && (
                <>
                  <span className="text-xl text-gray-500 line-through">
                    {formatPrice(product.original_price)}
                  </span>
                  <span className="bg-red-500 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                    -{Math.round((1 - product.price / product.original_price) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Quantity — hidden when out of stock */}
            {product.in_stock ? (
              <div className="flex items-center gap-4">
                <span className="text-gray-400">Quantity:</span>
                <div className="flex items-center gap-3 bg-secondary-light rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 hover:text-primary-yellow transition-colors"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="w-8 text-center font-bold">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2 hover:text-primary-yellow transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                <span className="text-red-400 font-medium text-sm">This product is currently out of stock</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={handleAddToCart}
                disabled={!product.in_stock}
                className={`flex-grow flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold text-base transition-all ${
                  !product.in_stock
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : added
                    ? 'bg-green-500 text-white'
                    : 'btn-primary'
                }`}
              >
                <ShoppingCart className="w-5 h-5" />
                {!product.in_stock ? 'Out of Stock' : added ? 'Added to Cart!' : 'Add to Cart'}
              </button>
              <button className="p-4 rounded-lg border border-secondary-light hover:border-primary-yellow hover:text-primary-yellow transition-colors">
                <Heart className="w-5 h-5" />
              </button>
            </div>

            {/* SKU */}
            <div className="text-sm text-gray-500">
              SKU: {product.sku}
            </div>

            {/* Features */}
            <div className="card">
              <h3 className="font-bold text-lg mb-4">Key Features</h3>
              <ul className="space-y-2">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-gray-400">
                    <Star className="w-4 h-4 text-primary-yellow" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            {/* Specs */}
            <div className="card">
              <h3 className="font-bold text-lg mb-4">Specifications</h3>
              <div className="grid grid-cols-2 gap-4">
                {specs.map((spec, index) => (
                  <div key={index} className="bg-secondary-dark p-3 rounded-lg">
                    <div className="text-sm text-gray-400">{spec.label}</div>
                    <div className="font-bold text-white">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
