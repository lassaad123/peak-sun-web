const express = require('express');
const TABLES = require('../db/tables');
const supabase = require('../db/pool');

const router = express.Router();

// GET /api/users/technicians — list all technicians
router.get('/technicians', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLES.USERS)
      .select('id, login, first_name, last_name, role')
      .eq('role', 'technician')
      .order('first_name');

    if (error) throw error;

    res.json(data.map(u => ({
      id: String(u.id),
      login: u.login,
      firstName: u.first_name,
      lastName: u.last_name,
      role: u.role,
    })));
  } catch (err) {
    console.error('Get technicians error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/users/technicians/stats — tech stats with resolved tickets
router.get('/technicians/stats', async (_req, res) => {
  try {
    // Get all technicians
    const { data: techs, error: techError } = await supabase
      .from(TABLES.USERS)
      .select('id, first_name, last_name')
      .eq('role', 'technician');

    if (techError) throw techError;

    // Get all claims with assignment
    const { data: claims, error: claimError } = await supabase
      .from(TABLES.CLAIMS)
      .select('id, status, assigned_to');

    if (claimError) throw claimError;

    const stats = techs.map(tech => {
      // Currently assigned to this tech
      const assigned = claims.filter(c => c.assigned_to === tech.id);
      const currentInProgress = assigned.filter(c => c.status === 'in_progress' || c.status === 'created');

      // Currently resolved (based on current claim status, not history)
      const currentlyResolved = assigned.filter(c => c.status === 'resolved');

      return {
        id: String(tech.id),
        firstName: tech.first_name,
        lastName: tech.last_name,
        totalAssigned: assigned.length,
        resolved: currentlyResolved.length,
        inProgress: currentInProgress.length,
        totalInterventions: currentlyResolved.length,
      };
    });

    res.json(stats);
  } catch (err) {
    console.error('Get tech stats error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/users/staff — list all technicians and admins
router.get('/staff', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLES.USERS)
      .select('id, login, first_name, last_name, role')
      .in('role', ['admin', 'technician'])
      .order('role');

    if (error) throw error;
    res.json(data.map(u => ({
      id: String(u.id),
      login: u.login,
      firstName: u.first_name,
      lastName: u.last_name,
      role: u.role,
    })));
  } catch (err) {
    console.error('Get staff error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// PUT /api/users/:id — Update a staff member
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, role, login, password } = req.body;

    const updateFields = {
      first_name: firstName,
      last_name: lastName,
      role,
      login,
    };

    // If a new password was provided, hash it before saving
    if (password && password.trim().length > 0) {
      const bcrypt = require('bcrypt');
      updateFields.password_hash = await bcrypt.hash(password.trim(), 10);
    }

    const { data, error } = await supabase
      .from(TABLES.USERS)
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({
      id: String(data.id),
      firstName: data.first_name,
      lastName: data.last_name,
      role: data.role,
      login: data.login
    });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// DELETE /api/users/:id — Delete a staff member
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user has active assignments (for technicians)
    const { count } = await supabase
      .from(TABLES.CLAIMS)
      .select('*', { count: 'exact', head: true })
      .eq('assigned_to', id);
      
    if (count > 0) {
      return res.status(400).json({ error: 'Impossible de supprimer un technicien avec des missions en cours.' });
    }

    const { error } = await supabase
      .from(TABLES.USERS)
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
