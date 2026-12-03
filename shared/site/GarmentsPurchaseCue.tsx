'use client';

import { useId } from 'react';

const currencies = [
  ['THB', 'Thai baht (THB)'],
  ['USD', 'US dollars (USD)'],
  ['GBP', 'British pounds (GBP)'],
] as const;
export type GarmentsCheckoutCurrency = (typeof currencies)[number][0];

interface Props {
  currency: GarmentsCheckoutCurrency;
  onCurrencyChange: (currency: GarmentsCheckoutCurrency) => void;
  addToCart: () => void;
  state: 'ready' | 'adding' | 'added' | 'unavailable';
  error?: string;
}

export function GarmentsPurchaseCue({ currency, onCurrencyChange, addToCart, state, error }: Props) {
  const fitId = useId(), currencyId = useId(), statusId = useId();
  return <section className="garments-purchase-cue" aria-labelledby={fitId}>
    <p id={fitId}><strong>Happy with the fit?</strong></p>
    <p>Use how it fits on Joy as your guide. If you’re happy to take this one-of-a-kind piece as it is, add it to your cart and check out with your Grandma Jazz merchandise.</p>
    <label htmlFor={currencyId}>Pay in</label>{' '}
    <select id={currencyId} value={currency} disabled={state === 'adding'}
      onChange={event => {
        const choice = currencies.find(([code]) => code === event.currentTarget.value);
        if (choice) onCurrencyChange(choice[0]);
      }}>
      {currencies.map(([code, title]) => <option key={code} value={code}>{title}</option>)}
    </select>
    <p>We’ll show your total in this currency before you pay.</p>
    <button type="button" className="gj-cta gj-cta--compact" onClick={addToCart} disabled={state !== 'ready'} aria-describedby={statusId}>
      {state === 'adding' ? 'Adding…' : state === 'added' ? 'In your cart' : state === 'unavailable' ? 'Not available to add' : 'Add to cart'}
    </button>
    <p id={statusId} role="status">{error || (state === 'added' ? 'Added to your Grandma Jazz cart.' : '')}</p>
    <a className="garments-pickup-profile" href="https://ig.me/m/garments_grandmajazz" target="_blank" rel="noopener noreferrer">Not sure? Ask Joy for a measurement.</a>
  </section>;
}
