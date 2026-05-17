import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { 
  Zap, 
  Shield, 
  Truck, 
  Headphones, 
  Battery, 
  BatteryCharging,
  ChevronRight,
  Star
} from 'lucide-react';
import { useCountry } from '../context/CountryContext';
import ProductCard from '../components/product/ProductCard';

function Home() {
  const { t } = useTranslation();
  const { selectedCountry, formatPrice, countries } = useCountry();
  const heroRef = useRef(null);
  const [heroImage, setHeroImage] = useState('');
  const [featuredProducts, setFeaturedProducts] = useState([]);

  // Fetch site settings + featured products
  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => { if (d.success && d.data.hero_image) setHeroImage(d.data.hero_image); })
      .catch(() => {});

    fetch('/api/products?featured=true&limit=4')
      .then(r => r.json())
      .then(d => { if (d.success && d.data.length) setFeaturedProducts(d.data); })
      .catch(() => {});
  }, []);

  // GSAP Animation for hero
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-element', {
        y: 50,
        opacity: 0,
        duration: 1,
        stagger: 0.2,
        ease: 'power3.out'
      });
      
      gsap.from('.battery-float', {
        y: -20,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut'
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const features = [
    { icon: Shield, title: t('features.quality.title'), desc: t('features.quality.desc') },
    { icon: Battery, title: t('features.warranty.title'), desc: t('features.warranty.desc') },
    { icon: Truck, title: t('features.shipping.title'), desc: t('features.shipping.desc') },
    { icon: Headphones, title: t('features.support.title'), desc: t('features.support.desc') }
  ];


  const stats = [
    { value: '10K+', label: t('about.stats.customers') },
    { value: '50+', label: t('about.stats.products') },
    { value: `${countries.length}+`, label: t('about.stats.countries') },
    { value: '5+', label: t('about.stats.years') }
  ];

  return (
    <div ref={heroRef} className="pt-20">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center relative overflow-hidden bg-secondary-dark">

        {/* ── Animated Grid Background ── */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,215,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,215,0,0.04) 1px, transparent 1px)',
              backgroundSize: '60px 60px'
            }}
          />
          {/* Radial glow blobs */}
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,215,0,0.15) 0%, transparent 70%)', filter: 'blur(40px)' }}
          />
          <motion.div
            animate={{ scale: [1.2, 1, 1.2], opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,140,0,0.15) 0%, transparent 70%)', filter: 'blur(40px)' }}
          />
          {/* Floating particles */}
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-primary-yellow/40"
              style={{ left: `${8 + i * 8}%`, top: `${20 + (i % 5) * 15}%` }}
              animate={{ y: [0, -30, 0], opacity: [0.2, 0.8, 0.2] }}
              transition={{ duration: 3 + (i % 3), repeat: Infinity, delay: i * 0.4, ease: 'easeInOut' }}
            />
          ))}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">

            {/* ── Left: Text Content ── */}
            <div className="space-y-8">
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
              >
                <span className="inline-flex items-center gap-2 bg-primary-yellow/10 border border-primary-yellow/30 text-primary-yellow px-4 py-2 rounded-full text-sm font-medium">
                  <motion.span
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-2 h-2 rounded-full bg-primary-yellow inline-block"
                  />
                  {t('countries.title')}: {selectedCountry.name}
                </span>
              </motion.div>

              {/* Headline */}
              <motion.h1
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight"
              >
                {t('hero.title')}{' '}
                <span className="relative inline-block">
                  <span className="gradient-text">{t('hero.titleHighlight')}</span>
                  <motion.span
                    className="absolute -bottom-1 left-0 h-[3px] rounded-full bg-gradient-to-r from-primary-yellow to-accent-gold"
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.8, delay: 0.9 }}
                  />
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3 }}
                className="text-gray-400 text-lg md:text-xl leading-relaxed"
              >
                {t('hero.subtitle')}
              </motion.p>

              {/* Mini stats row */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.45 }}
                className="flex gap-6"
              >
                {[['10K+', 'Customers'], ['50+', 'Products'], [`${countries.length}`, 'Countries']].map(([val, label]) => (
                  <div key={label} className="text-center">
                    <div className="text-xl font-bold text-primary-yellow">{val}</div>
                    <div className="text-xs text-gray-500">{label}</div>
                  </div>
                ))}
              </motion.div>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.55 }}
                className="flex flex-wrap gap-4"
              >
                <Link to="/products">
                  <motion.span
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    className="btn-primary flex items-center gap-2 cursor-pointer"
                  >
                    {t('hero.cta')}
                    <motion.span animate={{ x: [0, 4, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>
                      <ChevronRight className="w-5 h-5" />
                    </motion.span>
                  </motion.span>
                </Link>
                <Link to="/about">
                  <motion.span
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    className="btn-secondary cursor-pointer"
                  >
                    {t('hero.learnMore')}
                  </motion.span>
                </Link>
              </motion.div>
            </div>

            {/* ── Right: Animated Visual ── */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.2, type: 'spring', stiffness: 80 }}
              className="relative flex items-center justify-center"
            >
              {/* Outer rotating ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute w-[360px] h-[360px] md:w-[440px] md:h-[440px] rounded-full"
                style={{ border: '1px dashed rgba(255,215,0,0.2)' }}
              />
              {/* Middle rotating ring (reverse) */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                className="absolute w-[280px] h-[280px] md:w-[340px] md:h-[340px] rounded-full"
                style={{ border: '1px solid rgba(255,215,0,0.1)' }}
              >
                {/* Orbiting dot 1 */}
                <motion.div
                  className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-primary-yellow shadow-lg"
                  style={{ boxShadow: '0 0 10px #FFD700, 0 0 20px #FFD700' }}
                />
              </motion.div>
              {/* Inner orbit */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
                className="absolute w-[200px] h-[200px] md:w-[240px] md:h-[240px] rounded-full"
                style={{ border: '1px solid rgba(255,140,0,0.15)' }}
              >
                <motion.div
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-accent-gold"
                  style={{ boxShadow: '0 0 8px #FF8F00' }}
                />
              </motion.div>

              {/* Main glowing center card */}
              <motion.div
                animate={{ y: [-8, 8, -8] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-10 rounded-3xl flex items-center justify-center overflow-hidden"
                style={{
                  width: heroImage ? 220 : 192,
                  height: heroImage ? 280 : 192,
                  background: heroImage ? 'transparent' : 'linear-gradient(135deg, #FFD700 0%, #FF8F00 100%)',
                  boxShadow: '0 0 40px rgba(255,215,0,0.5), 0 0 80px rgba(255,215,0,0.2), 0 0 120px rgba(255,215,0,0.1)'
                }}
              >
                {heroImage ? (
                  <>
                    <img
                      src={heroImage}
                      alt="Hero"
                      className="w-full h-full object-cover rounded-3xl"
                    />
                    {/* Shimmer over image */}
                    <motion.div
                      animate={{ opacity: [0, 0.3, 0], x: [-120, 120] }}
                      transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 2 }}
                      className="absolute inset-0 pointer-events-none"
                    >
                      <div className="w-12 h-full bg-white/20 blur-xl rotate-12" />
                    </motion.div>
                  </>
                ) : (
                  <>
                    {/* Shimmer overlay */}
                    <motion.div
                      animate={{ opacity: [0, 0.4, 0], x: [-80, 80] }}
                      transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }}
                      className="absolute inset-0 rounded-3xl overflow-hidden"
                    >
                      <div className="w-16 h-full bg-white/30 blur-xl rotate-12 translate-x-[-100%]" />
                    </motion.div>
                    <BatteryCharging className="w-24 h-24 md:w-28 md:h-28 text-secondary-dark drop-shadow-lg" />
                  </>
                )}
              </motion.div>

              {/* Floating badge cards */}
              <motion.div
                animate={{ y: [-6, 6, -6], rotate: [-2, 2, -2] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-4 -right-4 md:right-2 bg-secondary-light border border-gray-700 px-3 py-2 rounded-xl shadow-xl flex items-center gap-2 z-20"
              >
                <div className="w-8 h-8 rounded-lg bg-primary-yellow/20 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-primary-yellow" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Fast Charge</p>
                  <p className="text-xs text-gray-400">99% Efficiency</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [6, -6, 6], rotate: [2, -2, 2] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute bottom-4 -left-4 md:left-2 bg-secondary-light border border-gray-700 px-3 py-2 rounded-xl shadow-xl flex items-center gap-2 z-20"
              >
                <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-green-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">2 Yr Warranty</p>
                  <p className="text-xs text-gray-400">Guaranteed</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [-4, 8, -4] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                className="absolute -bottom-2 right-8 md:right-12 bg-secondary-light border border-gray-700 px-3 py-2 rounded-xl shadow-xl flex items-center gap-2 z-20"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Truck className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Free Shipping</p>
                  <p className="text-xs text-gray-400">3 Countries</p>
                </div>
              </motion.div>

              {/* Energy pulse rings */}
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="absolute rounded-full border border-primary-yellow/20"
                  animate={{ scale: [1, 2.5], opacity: [0.4, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
                  style={{ width: 80, height: 80 }}
                />
              ))}
            </motion.div>
          </div>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
          style={{ background: 'linear-gradient(to top, #0D0D0D, transparent)' }}
        />
      </section>

      {/* Features Section */}
      <section className="py-20 bg-secondary-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">{t('features.title')}</h2>
            <div className="w-20 h-1 bg-primary-yellow mx-auto" />
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="card text-center group hover:glow-hover"
              >
                <div className="w-16 h-16 bg-primary-yellow/10 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-yellow transition-colors">
                  <feature.icon className="w-8 h-8 text-primary-yellow group-hover:text-secondary-dark transition-colors" />
                </div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-gray-400">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row justify-between items-center mb-12"
          >
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-2">{t('products.title')}</h2>
              <p className="text-gray-400">{t('products.subtitle')}</p>
            </div>
            <Link to="/products" className="btn-secondary mt-4 md:mt-0">
              View All Products
            </Link>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.length === 0 ? (
              <div className="col-span-4 text-center py-12 text-gray-500">No featured products yet.</div>
            ) : (
              featuredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gradient-to-r from-primary-yellow/10 to-accent-gold/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl md:text-5xl font-bold gradient-text mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="card p-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Power Your Devices?
            </h2>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
              Join thousands of satisfied customers across {countries.length} countries worldwide.
              Experience the SmartQ difference today.
            </p>
            <Link to="/products" className="btn-primary inline-flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Start Shopping
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

export default Home;
