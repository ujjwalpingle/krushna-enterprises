/** Rupee amount for display, Indian digit grouping: ₹ 1,20,000. */
export const money = (n: number): string => `₹ ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`
