/** crypto.randomUUID는 https에서만 되므로, 같은 Wi-Fi(http) 확인용으로도 되는 방식을 쓴다. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
