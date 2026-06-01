const express = require('express');
const TABLES = require('../db/tables');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const supabase = require('../db/pool');
const { generateToken } = require('../middleware/auth');
const { sendApprovalRequestEmail, sendAccountApprovedEmail, sendPasswordResetEmail } = require('../services/email');
const { OAuth2Client } = require('google-auth-library');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body;
    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('login', login)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    // Check if account is approved
    if (user.is_approved === false) {
      return res.status(403).json({ error: 'Votre compte est en attente d\'approbation par l\'administrateur.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const userData = {
      id: String(user.id),
      login: user.login,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
    };

    const token = generateToken(userData);

    res.json({ ...userData, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { login, password, email, firstName, lastName, role, phone } = req.body;

    if (!login || !password || !email || !firstName || !lastName) {
      return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }

    const validRoles = ['client', 'technician', 'admin'];
    const userRole = validRoles.includes(role) ? role : 'client';

    // Check if login already exists
    const { data: existingLogin } = await supabase
      .from(TABLES.USERS)
      .select('id')
      .eq('login', login)
      .single();

    if (existingLogin) {
      return res.status(409).json({ error: 'Ce login existe déjà.' });
    }

    // Check if email already exists
    const { data: existingEmail } = await supabase
      .from(TABLES.USERS)
      .select('id')
      .eq('email', email)
      .single();

    if (existingEmail) {
      return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const approvalToken = crypto.randomBytes(32).toString('hex');

    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .insert({
        login,
        password_hash: passwordHash,
        email,
        role: userRole,
        first_name: firstName,
        last_name: lastName,
        is_approved: false,
        approval_token: approvalToken,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Ce login ou email existe déjà.' });
      }
      throw error;
    }

    // If role is client, also create client record
    if (userRole === 'client') {
      await supabase
        .from(TABLES.CLIENTS)
        .insert({
          user_id: user.id,
          phone: phone || '',
          location: '',
          usage: 'residentiel',
          state: 'pending',
        });
    }

    // Send approval email to admin
    try {
      await sendApprovalRequestEmail(
        { ...user, first_name: firstName, last_name: lastName, email, role: userRole, phone, login },
        approvalToken
      );
    } catch (emailErr) {
      console.error('Failed to send approval email:', emailErr);
    }

    res.status(201).json({
      message: 'Compte créé avec succès. Un administrateur va examiner votre inscription.',
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/auth/approve/:token
router.get('/approve/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('approval_token', token)
      .single();

    if (error || !user) {
      return res.send('<html><body style="font-family:sans-serif;text-align:center;padding:80px;color:#4b5563;"><h2 style="color:#ef4444;font-size:24px;">Lien invalide ou expiré</h2><p>Ce lien d\'activation n\'est plus valide ou a déjà été utilisé.</p></body></html>');
    }

    if (user.is_approved) {
      return res.send(`<html><body style="font-family:sans-serif;text-align:center;padding:80px;color:#4b5563;"><h2 style="color:#f97316;font-size:24px;">Compte déjà actif</h2><p>${user.first_name} ${user.last_name} dispose déjà d'un compte validé sur la plateforme.</p></body></html>`);
    }

    await supabase
      .from(TABLES.USERS)
      .update({ is_approved: true, approval_token: null })
      .eq('id', user.id);

    // Send confirmation email to user
    try {
      await sendAccountApprovedEmail(user);
    } catch (emailErr) {
      console.error('Failed to send approval confirmation email:', emailErr);
    }

    res.send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:80px;background-color:#f8fafc;color:#1f2937;">
        <div style="display:inline-block;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:48px 64px;box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);">
          <h2 style="color:#059669;margin:0 0 12px;font-size:24px;">Activation réussie</h2>
          <p style="margin:0;font-size:16px;">Le compte de <strong>${user.first_name} ${user.last_name}</strong> a été activé avec succès.</p>
          <p style="color:#6b7280;font-size:14px;margin-top:20px;">L'utilisateur peut maintenant accéder à la plateforme.</p>
        </div>
      </body></html>
    `);
  } catch (err) {
    console.error('Approve error:', err);
    res.status(500).send('Erreur serveur');
  }
});

// GET /api/auth/reject/:token
router.get('/reject/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('approval_token', token)
      .single();

    if (error || !user) {
      return res.send('<html><body style="font-family:sans-serif;text-align:center;padding:80px;color:#4b5563;"><h2 style="color:#ef4444;font-size:24px;">Lien invalide ou expiré</h2></body></html>');
    }

    // Delete client record if exists
    await supabase.from(TABLES.CLIENTS).delete().eq('user_id', user.id);
    // Delete user
    await supabase.from(TABLES.USERS).delete().eq('id', user.id);

    res.send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:80px;background-color:#f8fafc;color:#1f2937;">
        <div style="display:inline-block;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:48px 64px;box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);">
          <h2 style="color:#991b1b;margin:0 0 12px;font-size:24px;">Demande rejetée</h2>
          <p style="margin:0;font-size:16px;">L'inscription de <strong>${user.first_name} ${user.last_name}</strong> a été refusée et le compte supprimé.</p>
        </div>
      </body></html>
    `);
  } catch (err) {
    console.error('Reject error:', err);
    res.status(500).send('Erreur serveur');
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email requis.' });
    }

    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'Aucun compte trouvé avec cette adresse email. Vérifiez votre base de données Supabase.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await supabase
      .from(TABLES.USERS)
      .update({
        reset_token: resetToken,
        reset_token_expires: resetExpires.toISOString(),
      })
      .eq('id', user.id);

    try {
      await sendPasswordResetEmail(user, resetToken);
      res.json({ message: 'Lien de réinitialisation envoyé !' });
    } catch (emailErr) {
      console.error('Failed to send reset email:', emailErr);
      res.status(500).json({ error: `Erreur Gmail : ${emailErr.message}. Vérifiez votre SMTP_PASS dans le .env` });
    }
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token et nouveau mot de passe requis.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }

    const { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('reset_token', token)
      .single();

    if (error || !user) {
      return res.status(400).json({ error: 'Lien de réinitialisation invalide ou expiré.' });
    }

    if (new Date(user.reset_token_expires) < new Date()) {
      return res.status(400).json({ error: 'Le lien de réinitialisation a expiré. Veuillez en demander un nouveau.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await supabase
      .from(TABLES.USERS)
      .update({
        password_hash: passwordHash,
        reset_token: null,
        reset_token_expires: null,
      })
      .eq('id', user.id);

    res.json({ message: 'Mot de passe modifié avec succès. Vous pouvez maintenant vous connecter.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Token Google requis' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, given_name, family_name } = payload;

    // Check if user exists by email
    let { data: user, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;

    if (!user) {
      // Create a user and a client record
      // Random login based on email
      const randomLogin = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const approvalToken = crypto.randomBytes(32).toString('hex');
      
      const { data: newUser, error: insertError } = await supabase
        .from(TABLES.USERS)
        .insert({
          login: randomLogin,
          password_hash: '', // Google users don't have local password_hash initially
          email,
          role: 'client',
          first_name: given_name || 'Client',
          last_name: family_name || 'Google',
          is_approved: false, // Accounts must be approved by the admin
          approval_token: approvalToken,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      user = newUser;

      // Create client record
      await supabase
        .from(TABLES.CLIENTS)
        .insert({
          user_id: user.id,
          phone: '',
          location: '',
          usage: 'residentiel',
          state: 'pending',
        });

      // Send approval email to admin
      try {
        await sendApprovalRequestEmail(
          { ...user, first_name: given_name || 'Client', last_name: family_name || 'Google', email, role: 'client', phone: '', login: randomLogin },
          approvalToken
        );
      } catch (emailErr) {
        console.error('Failed to send approval email:', emailErr);
      }
    }

    // Check if account is approved
    if (user.is_approved === false) {
      return res.status(403).json({ error: 'Votre compte est en attente d\'approbation par l\'administrateur.' });
    }

    const userData = {
      id: String(user.id),
      login: user.login,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
    };

    const peakToken = generateToken(userData);

    res.json({ ...userData, token: peakToken });
  } catch (err) {
    console.error('Google login error:', err);
    res.status(500).json({ error: 'Erreur d\'authentification avec Google' });
  }
});

module.exports = router;
