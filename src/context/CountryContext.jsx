import { createContext, useContext, useState, useEffect, useMemo } from 'react';

const CountryContext = createContext();

const countries = [
  { code: 'SA', name: 'Saudi Arabia',  currency: 'SAR', currencySymbol: 'SAR', flag: 'https://flagcdn.com/w40/sa.png', phoneCode: '+966' },
  { code: 'AE', name: 'UAE',           currency: 'AED', currencySymbol: 'AED', flag: 'https://flagcdn.com/w40/ae.png', phoneCode: '+971' },
  { code: 'EG', name: 'Egypt',         currency: 'EGP', currencySymbol: 'EGP', flag: 'https://flagcdn.com/w40/eg.png', phoneCode: '+20'  },
  { code: 'KW', name: 'Kuwait',        currency: 'KWD', currencySymbol: 'KWD', flag: 'https://flagcdn.com/w40/kw.png', phoneCode: '+965' },
  { code: 'QA', name: 'Qatar',         currency: 'QAR', currencySymbol: 'QAR', flag: 'https://flagcdn.com/w40/qa.png', phoneCode: '+974' },
  { code: 'BH', name: 'Bahrain',       currency: 'BHD', currencySymbol: 'BHD', flag: 'https://flagcdn.com/w40/bh.png', phoneCode: '+973' },
  { code: 'OM', name: 'Oman',          currency: 'OMR', currencySymbol: 'OMR', flag: 'https://flagcdn.com/w40/om.png', phoneCode: '+968' },
  { code: 'JO', name: 'Jordan',        currency: 'JOD', currencySymbol: 'JOD', flag: 'https://flagcdn.com/w40/jo.png', phoneCode: '+962' },
  { code: 'MA', name: 'Morocco',       currency: 'MAD', currencySymbol: 'MAD', flag: 'https://flagcdn.com/w40/ma.png', phoneCode: '+212' },
  { code: 'NG', name: 'Nigeria',       currency: 'NGN', currencySymbol: 'NGN', flag: 'https://flagcdn.com/w40/ng.png', phoneCode: '+234' },
  { code: 'GH', name: 'Ghana',         currency: 'GHS', currencySymbol: 'GHS', flag: 'https://flagcdn.com/w40/gh.png', phoneCode: '+233' },
  { code: 'KE', name: 'Kenya',         currency: 'KES', currencySymbol: 'KES', flag: 'https://flagcdn.com/w40/ke.png', phoneCode: '+254' },
  { code: 'US', name: 'USA',           currency: 'USD', currencySymbol: 'USD', flag: 'https://flagcdn.com/w40/us.png', phoneCode: '+1'   },
  { code: 'GB', name: 'United Kingdom',currency: 'GBP', currencySymbol: 'GBP', flag: 'https://flagcdn.com/w40/gb.png', phoneCode: '+44'  },
  { code: 'CA', name: 'Canada',        currency: 'CAD', currencySymbol: 'CAD', flag: 'https://flagcdn.com/w40/ca.png', phoneCode: '+1'   },
  { code: 'DE', name: 'Germany',       currency: 'EUR', currencySymbol: 'EUR', flag: 'https://flagcdn.com/w40/de.png', phoneCode: '+49'  },
];

export function CountryProvider({ children }) {
  const [selectedCountry, setSelectedCountry] = useState(() => {
    const saved = localStorage.getItem('selectedCountry');
    return saved ? JSON.parse(saved) : countries[0];
  });
  const [enabledCodes, setEnabledCodes] = useState(null);

  useEffect(() => {
    localStorage.setItem('selectedCountry', JSON.stringify(selectedCountry));
  }, [selectedCountry]);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.data.enabled_countries) {
          try { setEnabledCodes(JSON.parse(d.data.enabled_countries)); } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const activeCountries = useMemo(() => {
    if (!enabledCodes) return countries;
    return countries.filter(c => enabledCodes.includes(c.code));
  }, [enabledCodes]);

  const rates = {
    SAR: 1,    AED: 0.98, EGP: 8.6,  KWD: 0.11,
    QAR: 1.0,  BHD: 0.125, OMR: 0.13, JOD: 0.236,
    MAD: 2.67, NGN: 410,  GHS: 4.2,  KES: 43,
    USD: 0.267, GBP: 0.21, CAD: 0.36, EUR: 0.245,
  };

  const value = {
    countries: activeCountries,
    selectedCountry,
    setSelectedCountry,
    formatPrice: (price) => {
      const convertedPrice = price * (rates[selectedCountry.currency] || 1);
      return `${convertedPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${selectedCountry.currencySymbol}`;
    }
  };

  return (
    <CountryContext.Provider value={value}>
      {children}
    </CountryContext.Provider>
  );
}

export function useCountry() {
  const context = useContext(CountryContext);
  if (!context) {
    throw new Error('useCountry must be used within a CountryProvider');
  }
  return context;
}

export default CountryContext;
