/** Minimize sensitive text before any request to a model, embedding or moderation provider. */
export function providerText(text: string) {
  return text
    .replace(
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
      '[private key]',
    )
    .replace(/\b(?:mongodb(?:\+srv)?|rediss?):\/\/\S+/gi, '[connection string]')
    .replace(
      /\b(?:sk-[\w-]{12,}|rzp_(?:live|test)_\w+|Bearer\s+[\w.-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+)\b/gi,
      '[credential]',
    )
    .replace(
      /\b(password|api[_-]?key|client[_-]?secret|webhook[_-]?secret)\s*[:=]\s*["']?[^\s"',;]+/gi,
      '$1=[redacted]',
    )
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[email]');
}
