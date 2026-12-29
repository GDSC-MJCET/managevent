export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatPrice(isPaid: boolean, price: number | null): string {
  return isPaid && price !== null ? `₹${price}` : 'Free'
}