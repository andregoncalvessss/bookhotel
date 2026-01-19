// Twilio WhatsApp and SendGrid Email notification services
// Integration: Twilio (WhatsApp) and SendGrid (Email)

import twilio from 'twilio';
import sgMail from '@sendgrid/mail';

// Twilio credentials fetcher
async function getTwilioCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  const connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=twilio',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.account_sid || !connectionSettings.settings.api_key || !connectionSettings.settings.api_key_secret)) {
    throw new Error('Twilio not connected');
  }
  
  return {
    accountSid: connectionSettings.settings.account_sid,
    apiKey: connectionSettings.settings.api_key,
    apiKeySecret: connectionSettings.settings.api_key_secret,
    phoneNumber: connectionSettings.settings.phone_number
  };
}

// SendGrid credentials fetcher
async function getSendGridCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  const connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=sendgrid',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key || !connectionSettings.settings.from_email)) {
    throw new Error('SendGrid not connected');
  }
  
  return {
    apiKey: connectionSettings.settings.api_key,
    fromEmail: connectionSettings.settings.from_email
  };
}

// Get Twilio client
async function getTwilioClient() {
  const { accountSid, apiKey, apiKeySecret } = await getTwilioCredentials();
  return twilio(apiKey, apiKeySecret, { accountSid });
}

// Get Twilio WhatsApp number (uses Twilio Sandbox number for trial accounts)
async function getTwilioWhatsAppNumber() {
  // Twilio WhatsApp Sandbox number - this is the standard sandbox number
  // For production, you would use your own approved WhatsApp Business number
  return 'whatsapp:+14155238886';
}

// Get SendGrid client (never cache - tokens expire)
async function getSendGridClient() {
  const { apiKey, fromEmail } = await getSendGridCredentials();
  sgMail.setApiKey(apiKey);
  return { client: sgMail, fromEmail };
}

// Format date for display (PT format)
function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

// Format currency
function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR'
  }).format(num);
}

// Reservation data interface
interface ReservationNotificationData {
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  totalPrice: number | string;
  reservationId: number;
  status: string;
}

// Format phone number for WhatsApp (ensure proper format)
function formatWhatsAppNumber(phone: string): string {
  // Remove all non-digit characters except +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  // Ensure it starts with + for international format
  if (!cleaned.startsWith('+')) {
    // Assume Portuguese number if no country code
    if (cleaned.startsWith('351')) {
      cleaned = '+' + cleaned;
    } else if (cleaned.startsWith('9') || cleaned.startsWith('2')) {
      cleaned = '+351' + cleaned;
    } else {
      cleaned = '+' + cleaned;
    }
  }
  
  return `whatsapp:${cleaned}`;
}

// Send WhatsApp notification for new reservation
export async function sendReservationSMS(data: ReservationNotificationData): Promise<boolean> {
  if (!data.guestPhone) {
    console.log('No phone number provided, skipping WhatsApp');
    return false;
  }

  try {
    const client = await getTwilioClient();
    const fromNumber = await getTwilioWhatsAppNumber();
    const toNumber = formatWhatsAppNumber(data.guestPhone);

    const message = `*BookHotel* 🏨

Olá *${data.guestName}*!

A sua reserva *#${data.reservationId}* foi recebida com sucesso.

📋 *Detalhes da Reserva:*
🛏️ Quarto: ${data.roomName}
📅 Check-in: ${formatDate(data.checkIn)}
📅 Check-out: ${formatDate(data.checkOut)}
👥 Hóspedes: ${data.adults} adulto${data.adults > 1 ? 's' : ''}${data.children > 0 ? `, ${data.children} criança${data.children > 1 ? 's' : ''}` : ''}
💰 Total: ${formatCurrency(data.totalPrice)}

Obrigado por escolher o BookHotel! ⭐`;

    await client.messages.create({
      body: message,
      from: fromNumber,
      to: toNumber
    });

    console.log(`WhatsApp sent successfully to ${data.guestPhone}`);
    return true;
  } catch (error) {
    console.error('Failed to send WhatsApp:', error);
    return false;
  }
}

// Send email notification for new reservation
export async function sendReservationEmail(data: ReservationNotificationData): Promise<boolean> {
  try {
    const { client, fromEmail } = await getSendGridClient();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #136BC3 0%, #0d4a8a 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { margin: 0; font-size: 28px; font-family: 'Playfair Display', Georgia, serif; }
    .content { background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; }
    .booking-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e0e0e0; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { font-weight: 600; color: #555; }
    .detail-value { color: #333; }
    .total-row { background: #136BC3; color: white; padding: 15px 20px; border-radius: 8px; margin-top: 20px; }
    .total-row .detail-label, .total-row .detail-value { color: white; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px; background: #fafafa; }
    .status-badge { display: inline-block; padding: 5px 15px; border-radius: 20px; font-size: 14px; font-weight: 600; }
    .status-pending { background: #fff3cd; color: #856404; }
    .status-confirmed { background: #d4edda; color: #155724; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>BookHotel</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Confirmação de Reserva</p>
    </div>
    <div class="content">
      <p>Olá <strong>${data.guestName}</strong>,</p>
      <p>A sua reserva foi recebida com sucesso! Abaixo encontra os detalhes da sua estadia.</p>
      
      <div class="booking-details">
        <h3 style="margin-top: 0; color: #136BC3;">Detalhes da Reserva #${data.reservationId}</h3>
        
        <div class="detail-row">
          <span class="detail-label">Estado</span>
          <span class="detail-value">
            <span class="status-badge ${data.status === 'confirmed' ? 'status-confirmed' : 'status-pending'}">
              ${data.status === 'confirmed' ? 'Confirmada' : data.status === 'pending' ? 'Pendente' : data.status}
            </span>
          </span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Quarto</span>
          <span class="detail-value">${data.roomName}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Check-in</span>
          <span class="detail-value">${formatDate(data.checkIn)}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Check-out</span>
          <span class="detail-value">${formatDate(data.checkOut)}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Hóspedes</span>
          <span class="detail-value">${data.adults} adulto${data.adults > 1 ? 's' : ''}${data.children > 0 ? `, ${data.children} criança${data.children > 1 ? 's' : ''}` : ''}</span>
        </div>
      </div>
      
      <div class="total-row" style="display: flex; justify-content: space-between;">
        <span class="detail-label" style="font-size: 18px;">Total</span>
        <span class="detail-value" style="font-size: 18px; font-weight: bold;">${formatCurrency(data.totalPrice)}</span>
      </div>
      
      <p style="margin-top: 30px;">Se tiver alguma questão, não hesite em contactar-nos.</p>
      <p>Obrigado por escolher o <strong>BookHotel</strong>!</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} BookHotel. Todos os direitos reservados.</p>
    </div>
  </div>
</body>
</html>`;

    const textContent = `BookHotel - Confirmação de Reserva

Olá ${data.guestName},

A sua reserva #${data.reservationId} foi recebida com sucesso!

Detalhes da Reserva:
- Quarto: ${data.roomName}
- Check-in: ${formatDate(data.checkIn)}
- Check-out: ${formatDate(data.checkOut)}
- Hóspedes: ${data.adults} adulto${data.adults > 1 ? 's' : ''}${data.children > 0 ? `, ${data.children} criança${data.children > 1 ? 's' : ''}` : ''}
- Total: ${formatCurrency(data.totalPrice)}

Obrigado por escolher o BookHotel!`;

    await client.send({
      to: data.guestEmail,
      from: fromEmail,
      subject: `BookHotel - Confirmação da Reserva #${data.reservationId}`,
      text: textContent,
      html: htmlContent
    });

    console.log(`Email sent successfully to ${data.guestEmail}`);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
}

// Send status update notifications
export async function sendStatusUpdateNotifications(
  data: ReservationNotificationData,
  newStatus: string
): Promise<{ sms: boolean; email: boolean }> {
  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
    cancelled: 'Cancelada',
    completed: 'Concluída'
  };

  const statusEmoji: Record<string, string> = {
    pending: '⏳',
    confirmed: '✅',
    cancelled: '❌',
    completed: '🎉'
  };

  const statusLabel = statusLabels[newStatus] || newStatus;
  const emoji = statusEmoji[newStatus] || '📋';

  // Update data with new status
  const updatedData = { ...data, status: newStatus };

  let smsResult = false;
  let emailResult = false;

  // Send WhatsApp if phone available
  if (data.guestPhone) {
    try {
      const client = await getTwilioClient();
      const fromNumber = await getTwilioWhatsAppNumber();
      const toNumber = formatWhatsAppNumber(data.guestPhone);

      const message = `*BookHotel* 🏨

Olá *${data.guestName}*!

${emoji} O estado da sua reserva *#${data.reservationId}* foi atualizado para: *${statusLabel}*

${newStatus === 'confirmed' ? '✨ A sua reserva está confirmada. Aguardamos a sua visita!' : ''}${newStatus === 'cancelled' ? '📞 Se tiver questões, por favor contacte-nos.' : ''}${newStatus === 'completed' ? '🙏 Obrigado pela sua estadia! Esperamos vê-lo novamente.' : ''}

Obrigado por escolher o BookHotel! ⭐`;

      await client.messages.create({
        body: message,
        from: fromNumber,
        to: toNumber
      });

      smsResult = true;
      console.log(`Status update WhatsApp sent to ${data.guestPhone}`);
    } catch (error) {
      console.error('Failed to send status update WhatsApp:', error);
    }
  }

  // Send email
  try {
    const { client, fromEmail } = await getSendGridClient();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #136BC3 0%, #0d4a8a 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { margin: 0; font-size: 28px; font-family: 'Playfair Display', Georgia, serif; }
    .content { background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; }
    .status-box { text-align: center; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .status-confirmed { background: #d4edda; border: 2px solid #28a745; }
    .status-cancelled { background: #f8d7da; border: 2px solid #dc3545; }
    .status-pending { background: #fff3cd; border: 2px solid #ffc107; }
    .status-completed { background: #cce5ff; border: 2px solid #007bff; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px; background: #fafafa; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>BookHotel</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Atualização de Reserva</p>
    </div>
    <div class="content">
      <p>Olá <strong>${data.guestName}</strong>,</p>
      <p>O estado da sua reserva #${data.reservationId} foi atualizado.</p>
      
      <div class="status-box status-${newStatus}">
        <h2 style="margin: 0; font-size: 24px;">Estado: ${statusLabel}</h2>
      </div>
      
      <p><strong>Quarto:</strong> ${data.roomName}</p>
      <p><strong>Check-in:</strong> ${formatDate(data.checkIn)}</p>
      <p><strong>Check-out:</strong> ${formatDate(data.checkOut)}</p>
      
      ${newStatus === 'confirmed' ? '<p style="color: #28a745; font-weight: bold;">A sua reserva está confirmada. Aguardamos a sua visita!</p>' : ''}
      ${newStatus === 'cancelled' ? '<p>Se tiver questões sobre o cancelamento, por favor contacte-nos.</p>' : ''}
      
      <p>Obrigado por escolher o <strong>BookHotel</strong>!</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} BookHotel. Todos os direitos reservados.</p>
    </div>
  </div>
</body>
</html>`;

    await client.send({
      to: data.guestEmail,
      from: fromEmail,
      subject: `BookHotel - Reserva #${data.reservationId} ${statusLabel}`,
      html: htmlContent
    });

    emailResult = true;
    console.log(`Status update email sent to ${data.guestEmail}`);
  } catch (error) {
    console.error('Failed to send status update email:', error);
  }

  return { sms: smsResult, email: emailResult };
}
