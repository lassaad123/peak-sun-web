const express = require('express');
const TABLES = require('../db/tables');
const supabase = require('../db/pool');
const { canChangeQuoteStatus } = require('../quoteStatus');
const { sendQuoteResponseEmail, sendQuoteConfirmationEmail } = require('../services/email');

const router = express.Router();

// GET /api/quotes
router.get('/', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLES.QUOTES)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json((data || []).map(formatQuote));
  } catch (err) {
    console.error('Get quotes error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/quotes
router.post('/', async (req, res) => {
  try {
    const fullName = (req.body.fullName || req.body.full_name || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const clientType = (req.body.clientType || req.body.client_type || '').trim();
    const message = (req.body.message || '').trim();
    const stegAttachmentName = (req.body.stegAttachmentName || req.body.steg_attachment_name || '').trim();
    const stegAttachmentBase64 = req.body.stegAttachmentBase64 || req.body.steg_attachment_base64 || '';
    const finalMessage = [
      message, 
      stegAttachmentName ? `piece_jointe_steg=${stegAttachmentName}` : '',
      stegAttachmentBase64 ? `steg_file_base64=${stegAttachmentBase64}` : ''
    ]
      .filter(Boolean)
      .join(' | ');

    if (!fullName || !phone || !clientType) {
      return res.status(400).json({ error: 'fullName, phone, clientType obligatoires' });
    }

    // Debug temporaire (tu peux supprimer après tests)
    // Log removed

    const { data, error } = await supabase
      .from(TABLES.QUOTES)
      .insert({
        full_name: fullName,
        email: email || null,
        phone,
        client_type: clientType,
        message: finalMessage || null,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;
    
    // Envoi de l'email de confirmation au visiteur
    if (email) {
      sendQuoteConfirmationEmail(email, fullName).catch(err => 
        console.error('Failed to send quote confirmation email:', err)
      );
    }

    res.status(201).json(formatQuote(data));
  } catch (err) {
   console.error('Submit quote error details:', err.message, err);
res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
});

// PATCH /api/quotes/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { nextStatus, note } = req.body || {};

    if (!nextStatus) {
      return res.status(400).json({ error: 'nextStatus est obligatoire.' });
    }

    const role = req.user?.role || 'admin';
    const changedBy = req.user?.id || null;

    const { data: currentRow, error: readError } = await supabase
      .from(TABLES.QUOTES)
      .select('id, status')
      .eq('id', id)
      .single();

    if (readError || !currentRow) {
      return res.status(404).json({ error: 'Demande introuvable' });
    }

    const currentStatus = currentRow.status === 'pending' ? 'new' : currentRow.status;

    const allowed = canChangeQuoteStatus({
      role,
      currentStatus,
      nextStatus,
    });

    if (!allowed) {
      return res.status(400).json({ error: 'Transition de statut non autorisée.' });
    }

    const { data: updated, error: updateError } = await supabase
      .from(TABLES.QUOTES)
      .update({ status: nextStatus })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    const { error: historyError } = await supabase
      .from(TABLES.QUOTE_HISTORY)
      .insert({
        quote_id: id,
        old_status: currentStatus,
        new_status: nextStatus,
        changed_by: changedBy,
        note: note || null,
      });

    if (historyError) {
      console.warn('quote_history insert skipped:', historyError.message);
    }

    return res.json(formatQuote(updated));
  } catch (err) {
    console.error('Update quote status error:', err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
});

// DELETE /api/quotes/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from(TABLES.QUOTES)
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    console.error('Delete quote error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/quotes/respond-email
router.post('/respond-email', async (req, res) => {
  try {
    const { email, fullName, pdfBase64 } = req.body;

    if (!email || !fullName || !pdfBase64) {
      return res.status(400).json({ error: 'Email, fullName and pdfBase64 are required' });
    }

    const { sendQuoteResponseEmail } = require('../services/email');
    await sendQuoteResponseEmail(email, fullName, pdfBase64);
    res.json({ success: true });
  } catch (err) {
    console.error('Send quote email error:', err);
    res.status(500).json({ error: 'Erreur lors de l\'envoi de l\'email' });
  }
});

// PATCH /api/quotes/:id/assign
router.patch('/:id/assign', async (req, res) => {
  try {
    const { id } = req.params;
    const { assignedTo, assignedName } = req.body;

    const { data: updated, error } = await supabase
      .from(TABLES.QUOTES)
      .update({
        assigned_to: assignedTo ? parseInt(assignedTo, 10) : null,
        assigned_name: assignedName || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json(formatQuote(updated));
  } catch (err) {
    console.error('Assign quote error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

function formatQuote(row) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    clientType: row.client_type,
    message: row.message,
    status: row.status || 'pending',
    assignedTo: row.assigned_to ? String(row.assigned_to) : null,
    assignedName: row.assigned_name || null,
    createdAt: row.created_at,
  };
}

module.exports = router;