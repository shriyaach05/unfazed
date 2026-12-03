// Usage: node scripts/leakCheck.js http://localhost:5000/api <portalToken> <textFromAPrivateNote>
const [base, token, marker] = process.argv.slice(2);

(async () => {
  const res = await fetch(`${base}/portal/${token}`);
  const body = await res.text();
  const leaked = body.includes(marker) || body.includes('"type":"private"');
  console.log(res.status, leaked ? '❌ LEAK: private data found in the response' : '✅ no private data in the response');
  process.exit(leaked ? 1 : 0);
})();