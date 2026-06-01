const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');
const TABLES = require('../db/tables');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// ─── Helper: build smart filtered Supabase context string ────────────────────
async function buildDatabaseContext(message) {
  const todayStr = new Date().toISOString().split('T')[0];
  const todayStart = `${todayStr}T00:00:00.000Z`;
  
  const query = (message || '').toLowerCase();
  
  // Smart detection: only include details if query is relevant to save local CPU prefill time
  const wantsClients = query.includes('client') || query.includes('inscrit') || query.includes('ville') || query.includes('usage') || query.includes('puissance') || query.includes('tunis') || query.includes('installer');
  const wantsClaims = query.includes('réclamation') || query.includes('reclamation') || query.includes('ticket') || query.includes('panne') || query.includes('problème') || query.includes('technique') || query.includes('administratif') || query.includes('statut') || query.includes('cours') || query.includes('escalad');
  const wantsQuotes = query.includes('devis') || query.includes('demande') || query.includes('budget') || query.includes('steg');
  const wantsMessages = query.includes('message') || query.includes('contact') || query.includes('lu') || query.includes('non lu') || query.includes('boite') || query.includes('boîte') || query.includes('expéditeur');
  const wantsStaff = query.includes('équipe') || query.includes('equipe') || query.includes('technicien') || query.includes('admin') || query.includes('staff') || query.includes('personnel');

  const [
    { data: claims },
    { data: clients },
    { data: messages },
    { data: quotes },
    { data: staff }
  ] = await Promise.all([
    supabase.from(TABLES.CLAIMS).select('*').order('created_at', { ascending: false }),
    supabase.from(TABLES.CLIENTS).select(`
      id, phone, location, usage, power, state, remark, created_at,
      users ( login, first_name, last_name, email )
    `).order('created_at', { ascending: false }),
    supabase.from(TABLES.CONTACT).select('*').order('created_at', { ascending: false }),
    supabase.from(TABLES.QUOTES).select('*').order('created_at', { ascending: false }),
    supabase.from(TABLES.USERS).select('id, login, first_name, last_name, role').in('role', ['admin', 'technician'])
  ]);

  const todayClaims   = (claims   || []).filter(c => c.created_at >= todayStart);
  const todayClients  = (clients  || []).filter(c => c.created_at >= todayStart);
  const todayMessages = (messages || []).filter(m => m.created_at >= todayStart);
  const todayQuotes   = (quotes   || []).filter(q => q.created_at >= todayStart);

  // ── Résumé chiffres (Always included, extremely short and dense) ──
  let ctx = `=== RÉSUMÉ CHIFFRES DU JOUR (${todayStr}) ===\n`;
  ctx += `Devis reçus aujourd'hui : ${todayQuotes.length}\n`;
  ctx += `Messages reçus aujourd'hui : ${todayMessages.length}\n`;
  ctx += `Réclamations reçues aujourd'hui : ${todayClaims.length}\n`;
  ctx += `Nouveaux clients inscrits aujourd'hui : ${todayClients.length}\n\n`;

  ctx += `=== TOTAUX GLOBAUX ===\n`;
  ctx += `Total clients : ${(clients || []).length}\n`;
  ctx += `Total réclamations : ${(claims || []).length}\n`;
  ctx += `  dont résolues : ${(claims || []).filter(c => c.status === 'resolved').length}\n`;
  ctx += `  dont en cours : ${(claims || []).filter(c => c.status === 'in_progress').length}\n`;
  ctx += `  dont non vues : ${(claims || []).filter(c => c.status === 'not_viewed').length}\n`;
  ctx += `Total devis : ${(quotes || []).length}\n`;
  ctx += `Total messages de contact : ${(messages || []).length}\n`;
  ctx += `  dont non lus : ${(messages || []).filter(m => !m.is_read).length}\n\n`;

  // Helper to split query into words to detect specific name/ID filters
  const queryWords = query.split(/\s+/).filter(w => w.length >= 3);

  // ── Smart Filter: CLIENTS ──
  const matchesAnyClientWord = queryWords.some(word => (clients || []).some(c => (c.users?.first_name || '').toLowerCase().includes(word) || (c.users?.last_name || '').toLowerCase().includes(word) || (c.location || '').toLowerCase().includes(word)));
  if (wantsClients || matchesAnyClientWord) {
    ctx += `=== LISTE CLIENTS ===\n`;
    let filteredClients = clients || [];
    if (matchesAnyClientWord) {
      filteredClients = (clients || []).filter(c => {
        return queryWords.some(word => 
          (c.users?.first_name || '').toLowerCase().includes(word) || 
          (c.users?.last_name || '').toLowerCase().includes(word) || 
          (c.location || '').toLowerCase().includes(word)
        );
      });
    } else {
      if (!query.includes('tous') && !query.includes('liste') && !query.includes('chaque')) {
        filteredClients = (clients || []).slice(0, 5); // Default to top 5 recent to save local CPU time
      }
    }
    
    filteredClients.forEach(c => {
      const u = c.users || {};
      const nom = `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'Inconnu';
      ctx += `• [ID:${c.id}] ${nom} | login:${u.login || '—'} | email:${u.email || '—'} | tél:${c.phone || '—'} | ville:${c.location || '—'} | usage:${c.usage || '—'} | puissance:${c.power || 0}kWc | état:${c.state || '—'} | remarque:${c.remark || 'aucune'} | inscrit le:${(c.created_at || '').slice(0,10)}\n`;
    });
    ctx += `\n`;
  }

  // ── Smart Filter: CLAIMS ──
  const matchesAnyClaimWord = queryWords.some(word => (claims || []).some(c => (c.client_name || '').toLowerCase().includes(word) || (c.description || '').toLowerCase().includes(word) || c.id.toString().includes(word)));
  if (wantsClaims || matchesAnyClaimWord) {
    ctx += `=== LISTE RÉCLAMATIONS ===\n`;
    let filteredClaims = claims || [];
    if (matchesAnyClaimWord) {
      filteredClaims = (claims || []).filter(c => {
        return queryWords.some(word => 
          (c.client_name || '').toLowerCase().includes(word) || 
          (c.description || '').toLowerCase().includes(word) || 
          c.id.toString().includes(word)
        );
      });
    } else {
      if (!query.includes('tous') && !query.includes('liste') && !query.includes('chaque')) {
        filteredClaims = (claims || []).slice(0, 5); // Default to top 5 recent
      }
    }

    filteredClaims.forEach(c => {
      ctx += `• [ID:${c.id}] Client:${c.client_name || '—'} | type:${c.type === 'technical' ? 'Technique' : 'Administrative'} | statut:${c.status || '—'} | assigné:${c.assigned_name || 'non assigné'} | escaladé:${c.escalated ? 'oui' : 'non'} | desc:"${(c.description || '').slice(0, 120)}" | créé:${(c.created_at || '').slice(0,10)}\n`;
    });
    ctx += `\n`;
  }

  // ── Smart Filter: QUOTES ──
  const matchesAnyQuoteWord = queryWords.some(word => (quotes || []).some(q => (q.full_name || '').toLowerCase().includes(word) || (q.email || '').toLowerCase().includes(word)));
  if (wantsQuotes || matchesAnyQuoteWord) {
    ctx += `=== LISTE DEMANDES DE DEVIS ===\n`;
    let filteredQuotes = quotes || [];
    if (matchesAnyQuoteWord) {
      filteredQuotes = (quotes || []).filter(q => {
        return queryWords.some(word => 
          (q.full_name || '').toLowerCase().includes(word) || 
          (q.email || '').toLowerCase().includes(word)
        );
      });
    } else {
      if (!query.includes('tous') && !query.includes('liste') && !query.includes('chaque')) {
        filteredQuotes = (quotes || []).slice(0, 5); // Default to top 5 recent
      }
    }

    filteredQuotes.forEach(q => {
      ctx += `• [ID:${q.id}] ${q.full_name || '—'} | email:${q.email || '—'} | tél:${q.phone || '—'} | type:${q.client_type || '—'} | statut:${q.status || '—'} | assigné:${q.assigned_name || 'non assigné'} | reçu:${(q.created_at || '').slice(0,10)}\n`;
    });
    ctx += `\n`;
  }

  // ── Smart Filter: MESSAGES ──
  const matchesAnyMsgWord = queryWords.some(word => (messages || []).some(m => (m.full_name || '').toLowerCase().includes(word) || (m.message || '').toLowerCase().includes(word)));
  if (wantsMessages || matchesAnyMsgWord) {
    ctx += `=== LISTE MESSAGES DE CONTACT ===\n`;
    let filteredMessages = messages || [];
    if (matchesAnyMsgWord) {
      filteredMessages = (messages || []).filter(m => {
        return queryWords.some(word => 
          (m.full_name || '').toLowerCase().includes(word) || 
          (m.message || '').toLowerCase().includes(word)
        );
      });
    } else {
      filteredMessages = (messages || []).slice(0, 3); // Default to top 3 recent to be extremely lightweight
    }

    filteredMessages.forEach(m => {
      ctx += `• [ID:${m.id}] De:${m.full_name || '—'} | email:${m.email || '—'} | tél:${m.phone || '—'} | lu:${m.is_read ? 'oui' : 'non'} | msg:"${(m.message || '').slice(0, 120)}" | reçu:${(m.created_at || '').slice(0,10)}\n`;
    });
    ctx += `\n`;
  }

  // ── Smart Filter: STAFF ──
  const matchesAnyStaffWord = queryWords.some(word => (staff || []).some(s => (s.first_name || '').toLowerCase().includes(word) || (s.last_name || '').toLowerCase().includes(word)));
  if (wantsStaff || matchesAnyStaffWord) {
    ctx += `=== ÉQUIPE ===\n`;
    let filteredStaff = staff || [];
    if (matchesAnyStaffWord) {
      filteredStaff = (staff || []).filter(s => {
        return queryWords.some(word => 
          (s.first_name || '').toLowerCase().includes(word) || 
          (s.last_name || '').toLowerCase().includes(word)
        );
      });
    }
    
    filteredStaff.forEach(u => {
      ctx += `• ${u.first_name || ''} ${u.last_name || ''} | login:${u.login} | rôle:${u.role}\n`;
    });
  }

  return ctx;
}

// ─── POST /api/agent/chat ─────────────────────────────────────────────────────
router.post('/chat', async (req, res) => {
  const { message } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message vide.' });
  }

  try {
    // 1. Fetch filtered DB context dynamically matching user message
    const dbContext = await buildDatabaseContext(message);

    // 2. Build Ollama prompt
    const systemPrompt = `Tu es l'assistant intelligent de Peak Sun Energy, une entreprise spécialisée dans l'énergie solaire.
Tu réponds UNIQUEMENT en te basant sur les données réelles de la base de données Supabase ci-dessous.
RÈGLES STRICTES :
- Ne jamais inventer de données ou de statistiques.
- Réponds en français, de manière claire, précise et professionnelle.
- Si la réponse n'est pas dans les données, dis-le honnêtement.
- Pour des questions de comptage, donne le chiffre exact.
- Pour des listes, présente-les proprement avec des tirets ou numéros.

DONNÉES DE LA BASE DE DONNÉES (source : Supabase, ${new Date().toLocaleDateString('fr-FR')}) :
${dbContext}`;

    // 3. Call Ollama API (streaming)
    const ollamaResponse = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen2:1.5b',
        prompt: `${systemPrompt}\nQuestion: ${message}`,
        stream: true,
        options: { temperature: 0 }
      })
    });

    const reader = ollamaResponse.body.getReader();
    const decoder = new TextDecoder();

    // 4. Stream response to client
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      try {
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (!line.trim()) continue;
          const json = JSON.parse(line);
          if (json.response) res.write(json.response);
        }
      } catch (e) { }
    }
    res.end();

  } catch (error) {
    console.error('Agent error:', error);
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
    }
    res.write(`Désolé, une erreur s'est produite : ${error.message}`);
    res.end();
  }
});

module.exports = router;
