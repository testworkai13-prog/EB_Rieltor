export default async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const { name, phone, message = '', consent } = await request.json();

    if (!name || !phone || !consent) {
      return new Response('Заполните обязательные поля', { status: 400 });
    }

    const safe = value => String(value).replace(/[<>]/g, '');

    const telegramText = [
      'Новая заявка с сайта',
      '',
      `Имя: ${safe(name)}`,
      `Телефон: ${safe(phone)}`,
      `Сообщение: ${safe(message) || '—'}`
    ].join('\n');

    const telegram = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: telegramText
        })
      }
    );

    if (!telegram.ok) {
      console.error('Telegram API error:', telegram.status, await telegram.text());
      throw new Error('Telegram error');
    }

    const email = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [process.env.EMAIL_TO],
        subject: 'Новая заявка с сайта',
        text: telegramText
      })
    });

    if (!email.ok) {
      console.error('Resend API error:', email.status, await email.text());
      throw new Error('Email error');
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return new Response('Ошибка отправки', { status: 500 });
  }
};
