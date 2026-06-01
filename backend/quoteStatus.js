// Statuts autorisés
const QUOTE_STATUS = [
  "new",
  "contacted",
  "qualified",
  "converted",
  "rejected",
  "closed",
];

// Libellés affichage
const QUOTE_STATUS_LABEL = {
  new: "Nouveau",
  contacted: "Contacté",
  qualified: "Qualifié",
  converted: "Converti en client",
  rejected: "Refusé",
  closed: "Clôturé",
};

// Qui peut faire quoi
const ROLE_ALLOWED_TARGETS = {
  admin: QUOTE_STATUS, // gérante/admin peut tout faire
  technician: ["contacted", "qualified"], // tech ne convertit pas
};

// Transitions autorisées
const ALLOWED_TRANSITIONS = {
  new: ["contacted", "rejected"],
  contacted: ["qualified", "rejected"],
  qualified: ["converted", "rejected"],
  converted: ["closed"],
  rejected: ["closed"],
  closed: [],
};

function canChangeQuoteStatus({ role, currentStatus, nextStatus }) {
  // Admin peut changer librement vers n'importe quel statut
  if (role === 'admin') return QUOTE_STATUS.includes(nextStatus);
  
  const roleTargets = ROLE_ALLOWED_TARGETS[role] || [];
  const nextAllowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  return roleTargets.includes(nextStatus) && nextAllowed.includes(nextStatus);
}

module.exports = {
  QUOTE_STATUS,
  QUOTE_STATUS_LABEL,
  ROLE_ALLOWED_TARGETS,
  ALLOWED_TRANSITIONS,
  canChangeQuoteStatus,
};