/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Currency } from '../types';

/**
 * Clearly labeled demonstration exchange rates table.
 * Base reporting currency: AZN (₼).
 * Note: Demonstration rates for the prototype; not live banking rates.
 */
export const DEMO_EXCHANGE_RATES: Record<Currency, number> = {
  AZN: 1.0,
  EUR: 1.85,  // 1 EUR = 1.85 AZN
  USD: 1.70,  // 1 USD = 1.70 AZN
  RUB: 0.018, // 1 RUB = 0.018 AZN
  TRY: 0.048, // 1 TRY = 0.048 AZN
};

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  AZN: '₼',
  EUR: '€',
  USD: '$',
  RUB: '₽',
  TRY: '₺',
};

/**
 * Converts any currency amount to reporting currency (AZN).
 */
export function convertToAZN(amount: number, currency: Currency): number {
  const rate = DEMO_EXCHANGE_RATES[currency] ?? 1.0;
  return Number((amount * rate).toFixed(2));
}

/**
 * Formats a currency amount with tabular figures and appropriate symbol.
 */
export function formatCurrency(
  amount: number,
  currency: Currency = 'AZN',
  locale: string = 'az-AZ'
): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${formattedNumber} ${symbol}`;
}
