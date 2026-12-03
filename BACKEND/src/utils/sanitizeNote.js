const sanitizeHtml = require('sanitize-html');

// Only the formatting our editor produces; everything else (scripts, iframes, event handlers) is stripped
module.exports = (html) =>
  sanitizeHtml(String(html || ''), {
    allowedTags: ['p', 'br', 'h1', 'h2', 'h3', 'strong', 'em', 's', 'u', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'hr', 'a'],
    allowedAttributes: { a: ['href', 'rel', 'target'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }) },
  });