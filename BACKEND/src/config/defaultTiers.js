module.exports = [
  {
    key: 'free', name: 'Free', order: 1, monthlyPricePaise: 0, isDefault: true,
    features: { activeClients: 5, noteTemplates: false, analyticsMonths: 1, noShowAnalytics: false },
  },
  {
    key: 'pro', name: 'Pro', order: 2, monthlyPricePaise: 49900,
    features: { activeClients: 25, noteTemplates: true, analyticsMonths: 6, noShowAnalytics: false },
  },
  {
    key: 'premium', name: 'Premium', order: 3, monthlyPricePaise: 99900,
    features: { activeClients: null, noteTemplates: true, analyticsMonths: 12, noShowAnalytics: true },
  },
];