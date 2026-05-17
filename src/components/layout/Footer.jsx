import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock, Facebook, Twitter, Instagram, Linkedin } from 'lucide-react';
import { useCountry } from '../../context/CountryContext';

function Footer() {
  const { t } = useTranslation();
  const { selectedCountry, countries } = useCountry();

  const ADDRESS_MAP = {
    SA: 'Riyadh, Saudi Arabia', AE: 'Dubai, UAE', EG: 'Cairo, Egypt',
    KW: 'Kuwait City, Kuwait', QA: 'Doha, Qatar', BH: 'Manama, Bahrain',
    OM: 'Muscat, Oman', JO: 'Amman, Jordan', MA: 'Casablanca, Morocco',
    NG: 'Lagos, Nigeria', GH: 'Accra, Ghana', KE: 'Nairobi, Kenya',
    US: 'New York, USA', GB: 'London, United Kingdom',
    CA: 'Toronto, Canada', DE: 'Berlin, Germany',
  };

  const quickLinks = [
    { path: '/', label: t('nav.home') },
    { path: '/products', label: t('nav.products') },
    { path: '/about', label: t('nav.about') },
    { path: '/contact', label: t('nav.contact') }
  ];

  const socialLinks = [
    { icon: Facebook, href: '#', label: 'Facebook' },
    { icon: Twitter, href: '#', label: 'Twitter' },
    { icon: Instagram, href: '#', label: 'Instagram' },
    { icon: Linkedin, href: '#', label: 'LinkedIn' }
  ];

  return (
    <footer className="bg-secondary-dark border-t border-secondary-light/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center">
              <img
                src="/logo.svg"
                alt="smrtQ Solutions"
                className="h-12 w-auto object-contain"
              />
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <motion.a
                  key={social.label}
                  href={social.href}
                  whileHover={{ scale: 1.1, y: -2 }}
                  className="w-10 h-10 bg-secondary-light rounded-lg flex items-center justify-center hover:bg-primary-yellow group transition-colors"
                >
                  <social.icon className="w-5 h-5 text-gray-400 group-hover:text-secondary-dark" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-bold text-lg mb-4">{t('footer.quickLinks')}</h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-gray-400 hover:text-primary-yellow transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-white font-bold text-lg mb-4">{t('footer.contactInfo')}</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary-yellow flex-shrink-0 mt-0.5" />
                <span className="text-gray-400 text-sm">
                  {ADDRESS_MAP[selectedCountry.code] || selectedCountry.name}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-primary-yellow flex-shrink-0" />
                <span className="text-gray-400 text-sm"> 01559011715</span>
                {/* <span className="text-gray-400 text-sm">{selectedCountry.phoneCode} XX-XXX-XXXX</span> */}
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-primary-yellow flex-shrink-0" />
                <span className="text-gray-400 text-sm">info@smartq.com</span>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-primary-yellow flex-shrink-0" />
                <span className="text-gray-400 text-sm">{t('contact.info.hours')}: 9AM - 9PM</span>
              </li>
            </ul>
          </div>

          {/* Countries */}
          <div>
            <h3 className="text-white font-bold text-lg mb-4">{t('countries.title')}</h3>
            <div className="flex flex-wrap gap-2">
              {countries.map((country) => (
                <div
                  key={country.code}
                  className="flex items-center gap-2 bg-secondary-light px-3 py-2 rounded-lg"
                >
                  <img
                    src={country.flag}
                    alt={country.name}
                    className="w-5 h-4 object-cover rounded"
                  />
                  <span className="text-gray-400 text-sm">{country.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-secondary-light/20">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-500 text-sm">{t('footer.copyright')}</p>
            <div className="flex gap-6">
              <a href="#" className="text-gray-500 hover:text-primary-yellow text-sm transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="text-gray-500 hover:text-primary-yellow text-sm transition-colors">
                Terms of Service
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
