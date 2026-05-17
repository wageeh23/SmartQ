import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Globe, ChevronDown, ShoppingCart } from 'lucide-react';
import { useCountry } from '../../context/CountryContext';
import { useCart } from '../../context/CartContext';

function Header() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { countries, selectedCountry, setSelectedCountry } = useCountry();
  const { totalItems } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);

  const navLinks = [
    { path: '/', label: t('nav.home') },
    { path: '/products', label: t('nav.products') },
    { path: '/about', label: t('nav.about') },
    { path: '/contact', label: t('nav.contact') }
  ];

  const toggleLanguage = (lang) => {
    i18n.changeLanguage(lang);
    setIsLangOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-secondary-dark/95 backdrop-blur-md border-b border-secondary-light/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center group">
            <img
              src="/logo.svg"
              alt="smrtQ Solutions"
              className="h-10 w-auto object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`relative font-medium transition-colors duration-300 ${
                  location.pathname === link.path
                    ? 'text-primary-yellow'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {link.label}
                {location.pathname === link.path && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute -bottom-2 left-0 right-0 h-0.5 bg-primary-yellow"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4">
            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary-light transition-colors"
              >
                <Globe className="w-4 h-4 text-primary-yellow" />
                <span className="text-sm font-medium">
                  {i18n.language === 'ar' ? 'AR' : 'EN'}
                </span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <AnimatePresence>
                {isLangOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 mt-2 bg-secondary-light rounded-lg shadow-xl border border-secondary-light/50 overflow-hidden"
                  >
                    <button
                      onClick={() => toggleLanguage('ar')}
                      className={`w-full px-4 py-2 text-right hover:bg-secondary-dark transition-colors ${
                        i18n.language === 'ar' ? 'text-primary-yellow' : 'text-white'
                      }`}
                    >
                      Arabic
                    </button>
                    <button
                      onClick={() => toggleLanguage('en')}
                      className={`w-full px-4 py-2 text-right hover:bg-secondary-dark transition-colors ${
                        i18n.language === 'en' ? 'text-primary-yellow' : 'text-white'
                      }`}
                    >
                      English
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Country Selector */}
            <div className="relative">
              <button
                onClick={() => setIsCountryOpen(!isCountryOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary-light transition-colors"
              >
                <img
                  src={selectedCountry.flag}
                  alt={selectedCountry.name}
                  className="w-5 h-4 object-cover rounded"
                />
                <span className="text-sm font-medium">{selectedCountry.code}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <AnimatePresence>
                {isCountryOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 mt-2 bg-secondary-light rounded-lg shadow-xl border border-secondary-light/50 overflow-hidden min-w-[160px]"
                  >
                    {countries.map((country) => (
                      <button
                        key={country.code}
                        onClick={() => {
                          setSelectedCountry(country);
                          setIsCountryOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-secondary-dark transition-colors ${
                          selectedCountry.code === country.code
                            ? 'text-primary-yellow'
                            : 'text-white'
                        }`}
                      >
                        <img
                          src={country.flag}
                          alt={country.name}
                          className="w-5 h-4 object-cover rounded"
                        />
                        <span className="text-sm">{country.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cart Icon */}
            <Link to="/cart" className="relative p-2 rounded-lg hover:bg-secondary-light transition-colors">
              <ShoppingCart className="w-5 h-5 text-white" />
              <AnimatePresence>
                {totalItems > 0 && (
                  <motion.span
                    key={totalItems}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-primary-yellow text-secondary-dark text-xs font-bold rounded-full flex items-center justify-center"
                  >
                    {totalItems > 9 ? '9+' : totalItems}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {/* CTA Button */}
            <Link to="/products" className="btn-primary text-sm">
              {t('hero.cta')}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-secondary-light transition-colors"
          >
            {isMenuOpen ? (
              <X className="w-6 h-6 text-white" />
            ) : (
              <Menu className="w-6 h-6 text-white" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-secondary-dark border-t border-secondary-light/20"
          >
            <div className="px-4 py-6 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block py-2 font-medium ${
                    location.pathname === link.path
                      ? 'text-primary-yellow'
                      : 'text-gray-300'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              
              {/* Mobile Language & Country */}
              <div className="flex gap-4 pt-4 border-t border-secondary-light/20">
                <button
                  onClick={() => toggleLanguage(i18n.language === 'ar' ? 'en' : 'ar')}
                  className="flex items-center gap-2 text-gray-300"
                >
                  <Globe className="w-4 h-4" />
                  {i18n.language === 'ar' ? 'English' : 'Arabic'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Header;
