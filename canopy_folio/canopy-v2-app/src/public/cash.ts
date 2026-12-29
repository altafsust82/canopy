/** An amount in a kind of money, without cents when there are none. */
export const cash = (n: number, money: string): string => {
  try {
    return n.toLocaleString('en', {
      style: 'currency',
      currency: money,
      minimumFractionDigits: n % 1 ? 2 : 0,
    });
  } catch {
    return String(n);
  }
};
