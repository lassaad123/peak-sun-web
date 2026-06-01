const express = require('express');
const TABLES = require('../db/tables');
const supabase = require('../db/pool');
const { sendContactConfirmationEmail } = require('../services/email');

const router = express.Router();

// GET /api/contact
router.get('/', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLES.CONTACT)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(formatMessage));
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/contact
router.post('/', async (req, res) => {
  try {
    console.log('Incoming contact message:', req.body);
    const { fullName, email, phone, message } = req.body;
    const { data, error } = await supabase
      .from(TABLES.CONTACT)
      .insert({ 
        full_name: fullName, 
        email, 
        phone, 
        message
      })
      .select()
      .single();

    if (error) throw error;

    // Envoi de l'email de confirmation au visiteur
    if (email) {
      sendContactConfirmationEmail(email, fullName).catch(err => 
        console.error('Failed to send contact confirmation email:', err)
      );
    }

    res.status(201).json(formatMessage(data));
  } catch (err) {
    console.error('Submit message error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// PATCH /api/contact/:id
/*
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { isRead } = req.body;
    
    const { data, error } = await supabase
      .from(TABLES.CONTACT)
      .update({ is_read: isRead })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json(formatMessage(data));
  } catch (err) {
    console.error('Update message error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
*/

// DELETE /api/contact/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from(TABLES.CONTACT)
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    console.error('Delete message error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

function formatMessage(row) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    createdAt: row.created_at,
    isRead: row.is_read || false,
  };
}

module.exports = router;

