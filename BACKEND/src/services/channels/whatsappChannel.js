// STUB: the real WhatsApp Business API needs business approval from Meta.
// Same interface as the email channel, so a real adapter can replace this file later.
exports.send = async ({ to, body }) => {
  console.log(`[WhatsApp stub] to=${to}\n${body}\n`);
  return { status: 'logged' };
};