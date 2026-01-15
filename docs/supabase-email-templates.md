# Templates de Email - Supabase BookHotel

Este documento contém os templates de email personalizados para a aplicação BookHotel e instruções para configuração na consola da Supabase.

## Configuração de URLs de Redirecionamento

### 1. Aceda à consola do Supabase
1. Vá a [https://supabase.com](https://supabase.com) e faça login
2. Selecione o projeto BookHotel
3. No menu lateral, vá a **Authentication** > **URL Configuration**

### 2. Configure os URLs
- **Site URL**: `https://SEU-DOMINIO.replit.app`
- **Redirect URLs** (adicione todos):
  - `https://SEU-DOMINIO.replit.app/auth/callback`
  - `https://SEU-DOMINIO.replit.app/redefinir-password`
  - `https://SEU-DOMINIO.replit.app/perfil`

> **Nota**: Substitua `SEU-DOMINIO` pelo domínio real da sua aplicação.

---

## Configuração dos Templates de Email

### 1. Aceda aos Email Templates
1. Na consola do Supabase, vá a **Authentication** > **Email Templates**
2. Para cada template abaixo, copie o conteúdo HTML e cole no editor

---

## Template 1: Confirmação de Email (Confirm signup)

**Subject**: Confirme o seu registo no BookHotel

```html
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirme o seu registo</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8f9fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; color: #ffffff; letter-spacing: 1px;">
                BookHotel
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 48px 40px;">
              <h2 style="margin: 0 0 24px; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 400; color: #1e3a5f;">
                Bem-vindo ao BookHotel
              </h2>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Obrigado por se registar no BookHotel. Para completar o seu registo e começar a explorar as nossas ofertas exclusivas, por favor confirme o seu endereço de email.
              </p>
              
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="border-radius: 6px; background-color: #1e3a5f;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none;">
                      Confirmar Email
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Se não criou uma conta no BookHotel, pode ignorar este email.
              </p>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Este link expira em 24 horas.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
                &copy; 2025 BookHotel. Todos os direitos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 2: Recuperação de Palavra-passe (Reset password)

**Subject**: Redefinir palavra-passe - BookHotel

```html
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redefinir palavra-passe</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8f9fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; color: #ffffff; letter-spacing: 1px;">
                BookHotel
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 48px 40px;">
              <h2 style="margin: 0 0 24px; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 400; color: #1e3a5f;">
                Redefinir Palavra-passe
              </h2>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Recebemos um pedido para redefinir a palavra-passe da sua conta BookHotel. Clique no botão abaixo para criar uma nova palavra-passe.
              </p>
              
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="border-radius: 6px; background-color: #1e3a5f;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none;">
                      Redefinir Palavra-passe
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Se não solicitou esta alteração, pode ignorar este email. A sua palavra-passe permanecerá inalterada.
              </p>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Este link expira em 1 hora por motivos de segurança.
              </p>
              
              <!-- Security Notice -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0 0; background-color: #fff5f5; border-radius: 6px; border-left: 4px solid #c53030;">
                <tr>
                  <td style="padding: 16px;">
                    <p style="margin: 0; font-size: 14px; color: #c53030;">
                      <strong>Nota de Segurança:</strong> O BookHotel nunca lhe pedirá a sua palavra-passe por email ou telefone.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
                &copy; 2025 BookHotel. Todos os direitos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 3: Alteração de Email (Change email address)

**Subject**: Confirmar alteração de email - BookHotel

```html
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmar alteração de email</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8f9fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; color: #ffffff; letter-spacing: 1px;">
                BookHotel
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 48px 40px;">
              <h2 style="margin: 0 0 24px; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 400; color: #1e3a5f;">
                Confirmar Novo Email
              </h2>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Recebemos um pedido para alterar o endereço de email associado à sua conta BookHotel para este endereço.
              </p>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Clique no botão abaixo para confirmar esta alteração:
              </p>
              
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="border-radius: 6px; background-color: #1e3a5f;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none;">
                      Confirmar Alteração de Email
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Se não solicitou esta alteração, por favor ignore este email ou contacte-nos imediatamente.
              </p>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Este link expira em 24 horas.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
                &copy; 2025 BookHotel. Todos os direitos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 4: Email Mágico / Login sem palavra-passe (Magic Link)

**Subject**: O seu link de acesso - BookHotel

```html
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link de acesso</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8f9fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; color: #ffffff; letter-spacing: 1px;">
                BookHotel
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 48px 40px;">
              <h2 style="margin: 0 0 24px; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 400; color: #1e3a5f;">
                O seu Link de Acesso
              </h2>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Clique no botão abaixo para aceder à sua conta BookHotel. Este link é pessoal e não deve ser partilhado.
              </p>
              
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="border-radius: 6px; background-color: #1e3a5f;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none;">
                      Entrar no BookHotel
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Se não solicitou este link de acesso, pode ignorar este email.
              </p>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Este link expira em 1 hora e só pode ser utilizado uma vez.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
                &copy; 2025 BookHotel. Todos os direitos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 5: Convite de Utilizador (Invite user)

**Subject**: Foi convidado para o BookHotel

```html
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Convite BookHotel</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8f9fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a5f; padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; color: #ffffff; letter-spacing: 1px;">
                BookHotel
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 48px 40px;">
              <h2 style="margin: 0 0 24px; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 400; color: #1e3a5f;">
                Está Convidado!
              </h2>
              
              <p style="margin: 0 0 24px; font-size: 16px; color: #4a5568;">
                Foi convidado para criar uma conta no BookHotel. Clique no botão abaixo para aceitar o convite e configurar a sua conta.
              </p>
              
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="border-radius: 6px; background-color: #1e3a5f;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none;">
                      Aceitar Convite
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 24px 0 0; font-size: 14px; color: #718096;">
                Este convite expira em 7 dias.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
                &copy; 2025 BookHotel. Todos os direitos reservados.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Cores da Marca

- **Azul Principal (Primary)**: `#1e3a5f` - Usado no header e botões
- **Texto Principal**: `#4a5568`
- **Texto Secundário**: `#718096`
- **Texto Terciário**: `#a0aec0`
- **Background**: `#f8f9fa`
- **Card Background**: `#ffffff`
- **Alerta/Aviso**: `#c53030`

## Fontes Utilizadas

Os templates utilizam web-safe fonts como fallback:
- **Títulos**: Playfair Display, Georgia, serif
- **Corpo**: Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif

---

## Verificação

Após configurar os templates:

1. Teste a funcionalidade de "Esqueci a palavra-passe" na aplicação
2. Verifique se o email é recebido com o design correto
3. Clique no link e confirme que redireciona para a página correta
4. Repita o teste para alteração de email
