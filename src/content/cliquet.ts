import { cliquetOf, type Product } from '../domain/note'

// A cliquet's return is a sum of capped periodic returns, not a move of the underlier: it can be negative after a rise. The payoff's
// rules read it as they read any return, so their texts are shared, and this puts them in terms of the return instead of a rise or a fall.
export const inReturnWords = (note: Pick<Product, 'underlier'>, text: string): string => cliquetOf(note) === undefined ? text : text
  .replace(/1% rise in the cliquet return/g, '1% of positive cliquet return')
  .replace(/1% fall in the cliquet return/g, '1% of negative cliquet return')
  .replace(/1% rise\b/g, '1% of positive return')
  .replace(/1% fall\b/g, '1% of negative return')
  .replace(/\b([Aa]) rise\b/g, '$1 positive return')
  .replace(/\b([Aa]) fall\b/g, '$1 negative return')
  .replace(/\b(whole|the|%) fall\b/g, '$1 negative return')
  .replace(/% fall\b/g, '% negative return')
