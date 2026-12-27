const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { name, email, plainfield, sketch } = req.body || {};
  if (!name || !email || name.length > 80 || email.length > 120)
    return res.status(400).end();

  const db = await fetch(`${process.env.SUPABASE_URL}/rest/v1/waitlist`, {
    method: 'POST',
    headers: {
      apikey: process.env.SUPABASE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({
      name,
      email: email.trim().toLowerCase(),
      plainfield: !!plainfield,
      sketch_to_site: !!sketch
    })
  });

  if (db.status === 409) return res.status(200).end(); // already joined
  if (!db.ok) return res.status(500).end();

  try {
    const mail = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
    });
    await mail.sendMail({
      from: process.env.GMAIL_USER,
      to: process.env.GMAIL_USER,
      subject: 'New waitlist signup',
      text: `${name} (${email}) just joined.`
    });
  } catch (e) {
    console.error(e); // signup is saved even if the alert fails
  }
  res.status(200).end();
};
