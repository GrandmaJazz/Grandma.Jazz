export const garmentPilot = 'edition-141715bd';
export const pilotCurrencies = ['THB', 'USD', 'GBP'] as const;
export type CartCurrency = (typeof pilotCurrencies)[number];
export const checkoutMoney = (amount: number, currency: CartCurrency = 'USD') =>
  new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: currency === 'USD' ? 'symbol' : 'code' }).format(amount);
