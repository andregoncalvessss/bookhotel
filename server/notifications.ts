// Twilio WhatsApp and SendGrid Email notification services
// Integration: Twilio (WhatsApp) and SendGrid (Email)

import twilio from 'twilio';
import sgMail from '@sendgrid/mail';

// Twilio credentials fetcher
async function getTwilioCredentials() {
  // Try local environment variables first (for VSCode/local development)
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    return {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      apiKey: process.env.TWILIO_ACCOUNT_SID,
      apiKeySecret: process.env.TWILIO_AUTH_TOKEN,
      phoneNumber: process.env.TWILIO_PHONE_NUMBER || ''
    };
  }

  // Fall back to Replit integration (for Replit deployment)
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('Twilio credentials not found. Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env file');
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
  // Try local environment variables first (for VSCode/local development)
  if (process.env.SENDGRID_API_KEY && process.env.SENDGRID_FROM_EMAIL) {
    return {
      apiKey: process.env.SENDGRID_API_KEY,
      fromEmail: process.env.SENDGRID_FROM_EMAIL
    };
  }

  // Fall back to Replit integration (for Replit deployment)
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('SendGrid credentials not found. Please set SENDGRID_API_KEY and SENDGRID_FROM_EMAIL in .env file');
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
  const { phoneNumber } = await getTwilioCredentials();
  
  // If phone number already has whatsapp: prefix, return as is
  if (phoneNumber && phoneNumber.startsWith('whatsapp:')) {
    return phoneNumber;
  }
  
  // Otherwise add whatsapp: prefix
  if (phoneNumber) {
    return `whatsapp:${phoneNumber}`;
  }
  
  // Fallback to Twilio WhatsApp Sandbox number for trial accounts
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

    // Calculate number of nights
    const checkInDate = new Date(data.checkIn);
    const checkOutDate = new Date(data.checkOut);
    const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@400;500;600;700&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background-color: #f3f4f6;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    
    .email-wrapper {
      width: 100%;
      background-color: #f3f4f6;
      padding: 40px 20px;
    }
    
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
    }
    
    .header {
      background: linear-gradient(135deg, #0f766e 0%, #0d9488 50%, #14b8a6 100%);
      color: white;
      padding: 50px 40px;
      text-align: center;
      position: relative;
    }
    
    .header::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: url('data:image/svg+xml,<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/></pattern></defs><rect width="100" height="100" fill="url(%23grid)"/></svg>');
      opacity: 0.3;
    }
    
    .header-content {
      position: relative;
      z-index: 1;
    }
    
    .logo {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 36px;
      font-weight: 700;
      margin: 0 0 10px 0;
      letter-spacing: -0.5px;
    }
    
    .header-subtitle {
      font-size: 16px;
      opacity: 0.95;
      font-weight: 400;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    
    .success-icon {
      width: 80px;
      height: 80px;
      margin: 20px auto 0;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
      padding-left: 3px;
    }
    
    .content {
      padding: 40px;
    }
    
    .greeting {
      font-size: 24px;
      font-weight: 600;
      color: #0f766e;
      margin-bottom: 16px;
    }
    
    .intro-text {
      font-size: 16px;
      color: #6b7280;
      margin-bottom: 30px;
      line-height: 1.6;
    }
    
    .reservation-id {
      display: inline-block;
      background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 30px;
      letter-spacing: 0.5px;
    }
    
    .booking-card {
      background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%);
      border: 2px solid #99f6e4;
      border-radius: 12px;
      padding: 30px;
      margin: 30px 0;
    }
    
    .room-name {
      font-size: 22px;
      font-weight: 700;
      color: #0f766e;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .room-icon {
      font-size: 28px;
    }
    
    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-top: 20px;
    }
    
    .detail-item {
      background: white;
      padding: 16px;
      border-radius: 8px;
      border-left: 4px solid #14b8a6;
    }
    
    .detail-label {
      font-size: 12px;
      text-transform: uppercase;
      color: #6b7280;
      font-weight: 600;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }
    
    .detail-value {
      font-size: 16px;
      font-weight: 600;
      color: #1f2937;
    }
    
    .detail-icon {
      margin-right: 8px;
      opacity: 0.7;
    }
    
    .status-badge {
      display: inline-block;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }
    
    .status-pending {
      background: #fef3c7;
      color: #92400e;
      border: 2px solid #fbbf24;
    }
    
    .status-confirmed {
      background: #d1fae5;
      color: #065f46;
      border: 2px solid #10b981;
    }
    
    .price-section {
      background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
      color: white;
      padding: 24px 30px;
      border-radius: 12px;
      margin: 30px 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: center;
      box-shadow: 0 4px 12px rgba(20, 184, 166, 0.3);
    }
    
    .price-label {
      font-size: 16px;
      font-weight: 500;
      opacity: 0.95;
      letter-spacing: 0.5px;
    }
    
    .price-value {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }
    
    .info-box {
      background: #f9fafb;
      border-left: 4px solid #14b8a6;
      padding: 20px;
      border-radius: 8px;
      margin: 30px 0;
    }
    
    .info-box p {
      margin: 8px 0;
      font-size: 14px;
      color: #4b5563;
    }
    
    .info-box strong {
      color: #0f766e;
    }
    
    .cta-section {
      text-align: center;
      margin: 40px 0;
      padding: 30px;
      background: linear-gradient(135deg, #f0fdfa 0%, #ffffff 100%);
      border-radius: 12px;
    }
    
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 16px;
      letter-spacing: 0.3px;
      transition: transform 0.2s;
      box-shadow: 0 4px 12px rgba(20, 184, 166, 0.3);
    }
    
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(20, 184, 166, 0.4);
    }
    
    .divider {
      height: 1px;
      background: linear-gradient(90deg, transparent 0%, #d1d5db 50%, transparent 100%);
      margin: 40px 0;
    }
    
    .footer {
      background: #f9fafb;
      padding: 30px 40px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
    }
    
    .footer-text {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 12px;
    }
    
    .footer-links {
      margin-top: 16px;
    }
    
    .footer-link {
      color: #0f766e;
      text-decoration: none;
      margin: 0 10px;
      font-size: 13px;
      font-weight: 500;
    }
    
    .social-icons {
      margin-top: 20px;
    }
    
    .social-icon {
      display: inline-block;
      width: 36px;
      height: 36px;
      margin: 0 6px;
      background: #e5e7eb;
      border-radius: 50%;
      line-height: 36px;
      text-align: center;
      text-decoration: none;
      color: #4b5563;
      transition: all 0.2s;
    }
    
    .social-icon:hover {
      background: #14b8a6;
      color: white;
    }
    
    @media only screen and (max-width: 600px) {
      .email-wrapper { padding: 20px 10px; }
      .content { padding: 30px 20px; }
      .header { padding: 40px 20px; }
      .details-grid { grid-template-columns: 1fr; }
      .price-value { font-size: 28px; }
      .logo { font-size: 28px; }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <div class="header">
        <div class="header-content">
          <h1 class="logo">BookHotel</h1>
          <p class="header-subtitle">Confirmação de Reserva</p>
          <div class="success-icon">✓</div>
        </div>
      </div>
      
      <div class="content">
        <h2 class="greeting">Olá, ${data.guestName}! 👋</h2>
        <p class="intro-text">
          Excelente notícia! A sua reserva foi recebida com sucesso e está a ser processada. 
          Abaixo pode encontrar todos os detalhes da sua estadia connosco.
        </p>
        
        <div style="text-align: center;">
          <div class="reservation-id">Reserva #${data.reservationId}</div>
          <div class="status-badge ${data.status === 'confirmed' ? 'status-confirmed' : 'status-pending'}">
            ${data.status === 'confirmed' ? '✓ Confirmada' : '⏳ Pendente'}
          </div>
        </div>
        
        <div class="booking-card">
          <div class="room-name">
            <span class="room-icon">🛏️</span>
            ${data.roomName}
          </div>
          
          <div class="details-grid">
            <div class="detail-item">
              <div class="detail-label">📅 Check-in</div>
              <div class="detail-value">${formatDate(data.checkIn)}</div>
            </div>
            
            <div class="detail-item">
              <div class="detail-label">📅 Check-out</div>
              <div class="detail-value">${formatDate(data.checkOut)}</div>
            </div>
            
            <div class="detail-item">
              <div class="detail-label">🌙 Noites</div>
              <div class="detail-value">${nights} noite${nights !== 1 ? 's' : ''}</div>
            </div>
            
            <div class="detail-item">
              <div class="detail-label">👥 Hóspedes</div>
              <div class="detail-value">${data.adults} adulto${data.adults > 1 ? 's' : ''}${data.children > 0 ? `, ${data.children} criança${data.children > 1 ? 's' : ''}` : ''}</div>
            </div>
          </div>
        </div>
        
        <div class="price-section">
          <div class="price-label">Valor Total</div>
          <div class="price-value">${formatCurrency(data.totalPrice)}</div>
        </div>
        
        <div class="info-box">
          <p><strong>📍 Informações importantes:</strong></p>
          <p>• <strong>Check-in:</strong> A partir das 15:00</p>
          <p>• <strong>Check-out:</strong> Até às 11:00</p>
          <p>• Por favor, traga um documento de identificação válido</p>
          <p>• Caso necessite de algum serviço adicional, não hesite em contactar-nos</p>
        </div>
        
        <div class="divider"></div>
        
        <div style="text-align: center; color: #6b7280; font-size: 15px; line-height: 1.8;">
          <p>Se tiver alguma questão ou necessitar de fazer alterações à sua reserva, 
          estamos aqui para ajudar!</p>
          <p style="margin-top: 20px;">
            <strong style="color: #0f766e;">📧 Email:</strong> reservas@bookhotel.com<br>
            <strong style="color: #0f766e;">📞 Telefone:</strong> +351 XXX XXX XXX
          </p>
        </div>
        
        <div style="text-align: center; margin-top: 40px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
          <p style="color: #0f766e; font-weight: 600; font-size: 18px; margin-bottom: 10px;">
            Obrigado por escolher o BookHotel! ⭐
          </p>
          <p style="color: #6b7280; font-size: 14px;">
            Aguardamos a sua visita com todo o prazer.
          </p>
        </div>
      </div>
      
      <div class="footer">
        <p class="footer-text">
          &copy; ${new Date().getFullYear()} BookHotel. Todos os direitos reservados.
        </p>
        <div class="footer-links">
          <a href="#" class="footer-link">Política de Privacidade</a>
          <a href="#" class="footer-link">Termos de Serviço</a>
          <a href="#" class="footer-link">Contactos</a>
        </div>
        <p style="font-size: 12px; color: #9ca3af; margin-top: 16px;">
          Este email foi enviado para ${data.guestEmail}
        </p>
      </div>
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
