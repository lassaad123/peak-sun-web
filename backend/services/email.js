const nodemailer = require('nodemailer');

// Configure transporter — uses SMTP settings from .env
// For Gmail: enable "App Passwords" in Google Account settings
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendEscalationEmail(claim) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping escalation email for claim', claim.id);
    return;
  }

  const typeLabel = claim.type === 'technical' ? 'Technique' : 'Administrative';

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: adminEmail,
    subject: `⚠️ Escalade — Réclamation #${claim.id} non traitée (+48h)`,
    html: `
      <h2>⚠️ Réclamation non traitée depuis plus de 48 heures</h2>
      <table style="border-collapse:collapse; margin:16px 0;">
        <tr><td style="padding:8px; font-weight:bold;">Réclamation #</td><td style="padding:8px;">${claim.id}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Client</td><td style="padding:8px;">${claim.client_name}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Type</td><td style="padding:8px;">${typeLabel}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Description</td><td style="padding:8px;">${claim.description || 'N/A'}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Assigné à</td><td style="padding:8px;">${claim.assigned_name || 'Non assigné'}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Créée le</td><td style="padding:8px;">${new Date(claim.created_at).toLocaleString('fr-FR')}</td></tr>
      </table>
      <p>Veuillez prendre les mesures nécessaires.</p>
      <p style="color:#888; font-size:12px;">— Peak Sun Energy System</p>
    `,
  });

  console.log(`Escalation email sent for claim #${claim.id}`);
}

/**
 * Send approval request email to admin when a new user registers.
 */
async function sendApprovalRequestEmail(user, approvalToken) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

  if (!adminEmail || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping approval request for user', user.login);
    return;
  }

  const roleLabels = { client: 'Client', technician: 'Technicien', admin: 'Administrateur' };
  const roleLabel = roleLabels[user.role] || user.role;

  const approveUrl = `${backendUrl}/api/auth/approve/${approvalToken}`;
  const rejectUrl = `${backendUrl}/api/auth/reject/${approvalToken}`;

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: adminEmail,
    subject: `Demande d'activation de compte — ${user.first_name} ${user.last_name} (${roleLabel})`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#1e293b; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Demande d'activation de compte</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:32px; border-radius:0 0 12px 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <p style="margin-top: 0; font-size: 15px;">Une nouvelle demande d'inscription a été enregistrée sur la plateforme Peak Sun Energy.</p>
          <table style="border-collapse:collapse; width:100%; margin:12px 0;">
            <tr><td style="padding:8px 8px 8px 0; font-weight:bold; color:#374151;">Nom</td><td style="padding:8px;">${user.first_name} ${user.last_name}</td></tr>
            <tr><td style="padding:8px 8px 8px 0; font-weight:bold; color:#374151;">Email</td><td style="padding:8px;">${user.email}</td></tr>
            <tr><td style="padding:8px 8px 8px 0; font-weight:bold; color:#374151;">Téléphone</td><td style="padding:8px;">${user.phone || '—'}</td></tr>
            <tr><td style="padding:8px 8px 8px 0; font-weight:bold; color:#374151;">Rôle demandé</td><td style="padding:8px;"><strong style="color:#f97316;">${roleLabel}</strong></td></tr>
            <tr><td style="padding:8px 8px 8px 0; font-weight:bold; color:#374151;">Login</td><td style="padding:8px;">${user.login}</td></tr>
          </table>
          <div style="margin-top:32px; text-align:center;">
            <a href="${approveUrl}" style="display:inline-block; background:#10b981; color:#fff; padding:12px 32px; border-radius:8px; text-decoration:none; font-weight:700; margin-right:12px; font-size: 14px;">Approuver l'accès</a>
            <a href="${rejectUrl}" style="display:inline-block; background:#ef4444; color:#fff; padding:12px 32px; border-radius:8px; text-decoration:none; font-weight:700; font-size: 14px;">Rejeter la demande</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; text-align:center; margin-bottom: 0;">Ceci est un message automatique généré par le système Peak Sun Energy.</p>
        </div>
      </div>
    `,
  });

  console.log(`Approval request email sent for user ${user.login}`);
}

/**
 * Send confirmation email to user when their account is approved by admin.
 */
async function sendAccountApprovedEmail(user) {
  if (!user.email || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping approval confirmation for user', user.login);
    return;
  }

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: `Activation de votre compte Peak Sun Energy`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#1e293b; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Peak Sun Energy</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:40px; border-radius:0 0 12px 12px; text-align:center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color:#059669; margin:0 0 16px; font-size: 24px;">Compte activé avec succès</h2>
          <p style="color:#374151; font-size: 16px;">Bonjour <strong>${user.first_name}</strong>,</p>
          <p style="color:#4b5563; line-height: 1.6;">Votre demande d'inscription a été approuvée par l'administration. Vous pouvez dès à présent accéder à votre espace personnel en utilisant votre identifiant : <strong>${user.login}</strong>.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; margin-top:0;">— L'équipe Peak Sun Energy</p>
        </div>
      </div>
    `,
  });

  console.log(`Account approved email sent to ${user.email}`);
}

/**
 * Send password reset email with a link to reset the password.
 */
async function sendPasswordResetEmail(user, resetToken) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  if (!user.email || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping password reset for user', user.login);
    return;
  }

  const resetUrl = `${frontendUrl}?action=reset-password&token=${resetToken}`;

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: `Réinitialisation de votre mot de passe — Peak Sun Energy`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#1e293b; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Peak Sun Energy</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:40px; border-radius:0 0 12px 12px; text-align:center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color:#1f2937; margin:0 0 16px; font-size: 24px;">Sécurité du compte</h2>
          <p style="color:#374151; font-size: 16px;">Bonjour <strong>${user.first_name}</strong>,</p>
          <p style="color:#4b5563; line-height: 1.6;">Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte. Si vous êtes à l'origine de cette demande, veuillez cliquer sur le lien ci-dessous :</p>
          <div style="margin:24px 0;">
            <a href="${resetUrl}" style="display:inline-block; background:#f97316; color:#fff; padding:14px 36px; border-radius:8px; text-decoration:none; font-weight:700;">Changer mon mot de passe</a>
          </div>
          <p style="color:#6b7280; font-size:13px; line-height: 1.5;">Ce lien est valide pendant <strong>1 heure</strong>. Si vous n'avez pas fait cette demande, vous pouvez ignorer cet email en toute sécurité.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; margin-top:0;">— L'équipe Peak Sun Energy</p>
        </div>
      </div>
    `,
  });

  console.log(`Password reset email sent to ${user.email}`);
}

async function sendQuoteResponseEmail(email, fullName, pdfBase64) {
  if (!email || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping quote response for', email);
    return;
  }

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Votre étude personnalisée — Peak Sun Energy`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#1e293b; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Votre Offre Solaire</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:40px; border-radius:0 0 12px 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <p style="color:#374151; font-size: 16px;">Bonjour <strong>${fullName}</strong>,</p>
          <p style="color:#4b5563; line-height: 1.6;">Nous avons le plaisir de vous transmettre votre étude personnalisée Peak Sun Energy pour votre projet photovoltaïque.</p>
          <p style="color:#4b5563; line-height: 1.6;">Vous trouverez ci-joint notre proposition commerciale détaillée incluant la configuration technique et l'estimation budgétaire.</p>
          <p style="color:#4b5563; line-height: 1.6;">Notre équipe reste à votre entière disposition pour répondre à vos questions ou pour planifier une visite technique sur site.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; margin-top:0;">— L'équipe Peak Sun Energy <br/> +216 58 281 071</p>
        </div>
      </div>
    `,
    attachments: [
      {
        filename: `Devis_PeakSun_${fullName.replace(/\s+/g, '_')}.pdf`,
        content: pdfBase64,
        encoding: 'base64',
      },
    ],
  });

  console.log(`Quote response email sent to ${email}`);
}

async function sendContactConfirmationEmail(email, fullName) {
  if (!email || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping contact confirmation for', email);
    return;
  }

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Nous avons bien reçu votre message — Peak Sun Energy`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#1e293b; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Message Reçu</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:40px; border-radius:0 0 12px 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <p style="color:#374151; font-size: 16px;">Bonjour <strong>${fullName}</strong>,</p>
          <p style="color:#4b5563; line-height: 1.6;">Nous vous confirmons que votre message a bien été transmis à notre équipe.</p>
          <p style="color:#4b5563; line-height: 1.6;">Nous mettons tout en œuvre pour vous répondre dans les plus brefs délais (généralement sous 24 à 48 heures ouvrées).</p>
          <p style="color:#4b5563; line-height: 1.6;">Merci de votre intérêt pour Peak Sun Energy.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; margin-top:0;">— L'équipe Peak Sun Energy <br/> <a href="https://peaksun.tn" style="color:#f97316; text-decoration:none;">www.peaksun.tn</a></p>
        </div>
      </div>
    `,
  });

  console.log(`Contact confirmation email sent to ${email}`);
}

async function sendQuoteConfirmationEmail(email, fullName) {
  if (!email || !process.env.SMTP_USER) {
    console.log('Email not configured — skipping quote confirmation for', email);
    return;
  }

  await transporter.sendMail({
    from: `"Peak Sun Energy" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Demande de devis reçue — Peak Sun Energy`,
    html: `
      <div style="font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width:550px; margin:0 auto; color: #1f2937;">
        <div style="background-color:#f97316; color:#ffffff; padding:24px; border-radius:12px 12px 0 0; text-align: center;">
          <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">Demande de Devis Reçue</h2>
        </div>
        <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:none; padding:40px; border-radius:0 0 12px 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <p style="color:#374151; font-size: 16px;">Bonjour <strong>${fullName}</strong>,</p>
          <p style="color:#4b5563; line-height: 1.6;">Nous avons bien reçu votre demande d'étude personnalisée pour votre projet solaire.</p>
          <p style="color:#4b5563; line-height: 1.6;">Notre équipe technique va l'analyser avec attention et reviendra vers vous avec une proposition détaillée dans les plus brefs délais.</p>
          <p style="color:#4b5563; line-height: 1.6;">Merci de faire confiance à Peak Sun Energy pour votre transition énergétique.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 32px 0 20px;" />
          <p style="color:#6b7280; font-size:12px; margin-top:0;">— L'équipe Peak Sun Energy <br/> <a href="https://peaksun.tn" style="color:#f97316; text-decoration:none;">www.peaksun.tn</a></p>
        </div>
      </div>
    `,
  });

  console.log(`Quote confirmation email sent to ${email}`);
}

module.exports = { 
  sendEscalationEmail, 
  sendApprovalRequestEmail, 
  sendAccountApprovedEmail, 
  sendPasswordResetEmail, 
  sendQuoteResponseEmail, 
  sendContactConfirmationEmail,
  sendQuoteConfirmationEmail
};
