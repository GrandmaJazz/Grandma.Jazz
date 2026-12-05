export const garmentPilot = 'edition-141715bd';
import { checkoutCurrencies } from '../../shared/site/checkoutCurrencies';
export type CartCurrency = typeof checkoutCurrencies[number][0];
export const pilotCurrencies: readonly CartCurrency[] = checkoutCurrencies.map(([code]) => code);
export const checkoutMoney = (amount: number, currency: CartCurrency = 'USD', locale = 'en') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: currency === 'USD' ? 'symbol' : 'code' }).format(amount);
