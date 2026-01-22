# 📧 Configuração do Twilio e SendGrid

Este guia irá ajudá-lo a configurar as notificações por WhatsApp (Twilio) e Email (SendGrid) no seu projeto BookHotel.

## 📱 Configuração do Twilio (WhatsApp)

### 1. Criar conta no Twilio
1. Aceda a [https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Registe-se gratuitamente (receberá créditos de teste)

### 2. Obter credenciais
1. Vá para o [Twilio Console](https://console.twilio.com/)
2. Na página principal, encontrará:
   - **Account SID**: Copie este valor
   - **Auth Token**: Clique em "Show" e copie o valor

### 3. Configurar WhatsApp Sandbox (para testes)
1. No menu lateral, vá para **Messaging** → **Try it out** → **Send a WhatsApp message**
2. Siga as instruções para conectar o seu número de WhatsApp ao sandbox
3. O número do sandbox é geralmente: `whatsapp:+14155238886`

### 4. Para Produção (opcional)
- Para usar em produção, precisará de [registar um número WhatsApp Business](https://www.twilio.com/docs/whatsapp/tutorial/connect-number-business-profile)
- Este processo pode levar alguns dias para aprovação

### 5. Adicionar ao .env
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=whatsapp:+14155238886
```

---

## 📧 Configuração do SendGrid (Email)

### 1. Criar conta no SendGrid
1. Aceda a [https://signup.sendgrid.com/](https://signup.sendgrid.com/)
2. Registe-se gratuitamente (permite enviar até 100 emails/dia)

### 2. Criar API Key
1. Vá para [Settings → API Keys](https://app.sendgrid.com/settings/api_keys)
2. Clique em **Create API Key**
3. Dê um nome (ex: "BookHotel API")
4. Selecione **Full Access** ou **Restricted Access** com permissão "Mail Send"
5. Clique em **Create & View**
6. **IMPORTANTE**: Copie a API key agora! Não poderá vê-la novamente

### 3. Verificar Sender Identity
Para enviar emails, precisa verificar o seu email ou domínio:

#### Opção A: Single Sender Verification (mais rápido)
1. Vá para [Settings → Sender Authentication](https://app.sendgrid.com/settings/sender_auth)
2. Clique em **Verify a Single Sender**
3. Preencha o formulário com o seu email (ex: `noreply@seudominio.com`)
4. Verifique o email que receberá e clique no link de confirmação

#### Opção B: Domain Authentication (recomendado para produção)
1. Vá para [Settings → Sender Authentication](https://app.sendgrid.com/settings/sender_auth)
2. Clique em **Authenticate Your Domain**
3. Siga as instruções para adicionar registos DNS ao seu domínio

### 4. Adicionar ao .env
```env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@seudominio.com
```

---

## 🚀 Testar as Configurações

### Testar Twilio (WhatsApp)
1. Certifique-se que o seu número está conectado ao sandbox
2. Faça uma reserva no site
3. Deverá receber uma mensagem WhatsApp

### Testar SendGrid (Email)
1. Certifique-se que verificou o sender email
2. Faça uma reserva no site
3. Deverá receber um email de confirmação

---

## 🔍 Troubleshooting

### Twilio não envia mensagens
- ✅ Verificar se o número está conectado ao sandbox (envie "join [código]")
- ✅ Verificar se as credenciais estão corretas no .env
- ✅ Verificar logs do servidor para erros

### SendGrid não envia emails
- ✅ Verificar se o sender email foi verificado
- ✅ Verificar se a API key tem permissões corretas
- ✅ Verificar pasta de spam
- ✅ Verificar [Activity Feed](https://app.sendgrid.com/email_activity) no SendGrid

### Números de telefone
- O formato deve ser internacional: `+351912345678`
- Para WhatsApp: `whatsapp:+351912345678`
- Para Portugal: `+351` seguido do número

---

## 💡 Notas Importantes

1. **Sandbox do Twilio**: Em modo sandbox, só pode enviar mensagens para números que se juntaram ao sandbox
2. **Limites gratuitos**:
   - Twilio: Créditos limitados (aprox. $15)
   - SendGrid: 100 emails/dia gratuitamente
3. **Produção**: Para uso em produção, considere upgrade das contas
4. **Segurança**: Nunca partilhe as suas API keys ou commit o ficheiro `.env` para Git

---

## 📝 Ficheiros Relevantes

- [`server/notifications.ts`](server/notifications.ts) - Lógica de envio de notificações
- [`.env`](.env) - Configurações (não fazer commit!)
- [`.env.example`](.env.example) - Template de configuração

---

## 🆘 Suporte

Se tiver problemas:
- Twilio: [https://www.twilio.com/docs](https://www.twilio.com/docs)
- SendGrid: [https://docs.sendgrid.com/](https://docs.sendgrid.com/)
