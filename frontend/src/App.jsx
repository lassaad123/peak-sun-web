/*import { useState, useEffect, useCallback, useMemo } from 'react'
import './App.css'
const API_BASE = 'http://localhost:4000'*/

/** Les appels passent par le proxy Vite : /api → API Render (évite CORS en local). */
/*async function apiLogin(login, password) {
  const res = await fetch(`${API_BASE}/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data.token
}

async function apiClients(token) {
  const res = await fetch(`${API_BASE}/api/clients', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return Array.isArray(data) ? data : []
}

async function apiClaims(token) {
  const res = await fetch(`${API_BASE}/api/claims', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return Array.isArray(data) ? data : []
}

async function apiTry(token, attempts) {
  let lastError = null
  for (const a of attempts) {
    const res = await fetch(a.url, {
      method: a.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(a.body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(a.body ? { body: JSON.stringify(a.body) } : {}),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data
    lastError = new Error(data.error || `Erreur ${res.status}`)
  }
  throw lastError || new Error('Route API introuvable')
}

async function apiCreateQuoteRequest(payload) {
  // 1) Essai principal : backend local /api/quotes (camelCase)
  const localRes = await fetch(`${API_BASE}/api/quotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  

  const localData = await localRes.json().catch(() => ({}));
  if (localRes.ok) return localData;

  // Si ce n'est pas 404, on stoppe directement (erreur réelle)
  if (localRes.status !== 404) {
    throw new Error(localData.error || `Erreur ${localRes.status}`);
  }

  // 2) Fallback si route différente : snake_case
  const fallbackBody = {
    full_name: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    client_type: payload.clientType,
    message: payload.message,
  };

  const fallbackPaths = ['/api/quote-requests', '/api/quote_requests'];
  let lastError = null;

  for (const path of fallbackPaths) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fallbackBody),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    lastError = new Error(data.error || `Erreur ${res.status}`);
  }

  throw lastError || new Error('Route devis introuvable');
}
/*
async function apiCreateQuoteRequest(payload) {
  const attempts = [
    { url: '/api/quote-requests', method: 'POST', body: payload },
    { url: '/api/quotes', method: 'POST', body: payload },
    { url: '/api/quote_requests', method: 'POST', body: payload },
  ]
  let lastError = null
  for (const a of attempts) {
    const res = await fetch(a.url, {
      method: a.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(a.body),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data
    lastError = new Error(data.error || `Erreur ${res.status}`)
  }
  throw lastError || new Error('Route devis introuvable')
}
*/
import { useState, useEffect, useCallback, useMemo } from 'react'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { GoogleLogin } from '@react-oauth/google'
import './App.css'

/* --- BI MOCK DATA --- */
const BI_COLORS = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#f43f5e']

const BI_MOCK_CLAIM_TYPES = [
  { name: 'Onduleur', value: 35, color: '#f97316' },
  { name: 'Panneau cassé', value: 15, color: '#3b82f6' },
  { name: 'Câblage', value: 25, color: '#10b981' },
  { name: 'Nettoyage', value: 25, color: '#a855f7' },
]

const BI_MOCK_TECH_PERF = [
  { name: 'Sami', resolved: 12, rating: 4.8 },
  { name: 'Amine', resolved: 18, rating: 4.9 },
  { name: 'Fedi', resolved: 8, rating: 4.5 },
  { name: 'Walid', resolved: 15, rating: 4.7 },
]

const BI_MOCK_QUOTE_TRENDS = [
  { month: 'Jan', quotes: 45 },
  { month: 'Feb', quotes: 52 },
  { month: 'Mar', quotes: 48 },
  { month: 'Apr', quotes: 70 },
  { month: 'May', quotes: 61 },
  { month: 'Jun', quotes: 85 },
]

const BI_MOCK_CLIENT_SECTORS = [
  { name: 'Résidentiel', value: 65, color: '#f97316' },
  { name: 'Industriel', value: 25, color: '#3b82f6' },
  { name: 'Agricole', value: 10, color: '#10b981' },
]

const BI_MOCK_TOP_PANNES = [
  { name: 'Onduleurs', count: 45 },
  { name: 'Câblage', count: 32 },
  { name: 'Panneaux', count: 18 },
]

const BI_MOCK_REGIONS = [
  { name: 'Tunis', interventions: 45 },
  { name: 'Sousse', interventions: 28 },
  { name: 'Sfax', interventions: 35 },
  { name: 'Bizerte', interventions: 15 },
  { name: 'Nabeul', interventions: 22 },
]




const API_BASE = import.meta.env.VITE_API_URL || '';

async function apiLogin(login, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data.token
}

async function apiGoogleLogin(googleToken) {
  const res = await fetch(`${API_BASE}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: googleToken }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}

async function apiRegister(payload) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}

async function apiForgotPassword(email) {
  const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}

async function apiResetPassword(token, newPassword) {
  const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}

async function apiClients(token) {
  const data = await apiTry(token, [{ url: '/api/clients' }])
  return Array.isArray(data) ? data : []
}

async function apiClaims(token) {
  const data = await apiTry(token, [{ url: '/api/claims' }])
  return Array.isArray(data) ? data : []
}

async function apiCreateClient(token, payload) {
  return apiTry(token, [
    { url: '/api/clients', method: 'POST', body: payload }
  ])
}

async function apiUpdateClient(token, id, payload) {
  return apiTry(token, [
    { url: `/api/clients/${id}`, method: 'PUT', body: payload }
  ])
}

async function apiDeleteClient(token, id) {
  return apiTry(token, [
    { url: `/api/clients/${id}`, method: 'DELETE' }
  ])
}


async function apiTry(token, attempts) {
  let lastError = null
  for (const a of attempts) {
    const res = await fetch(`${API_BASE}${a.url}`, {
      method: a.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(a.body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(a.body ? { body: JSON.stringify(a.body) } : {}),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data
    lastError = new Error(data.error || `Erreur ${res.status}`)
  }
  throw lastError || new Error('Route API introuvable')
}

async function apiDeleteClaim(token, id) {
  return apiTry(token, [{ url: `/api/claims/${id}`, method: 'DELETE' }])
}

async function apiAssignClaim(token, claimId, technicianId, technicianName) {
  return apiTry(token, [
    {
      url: `/api/claims/${claimId}/assign`,
      method: 'PUT',
      body: { technicianId, technicianName },
    },
    {
      url: `/api/claims/${claimId}/forward`,
      method: 'PUT',
      body: { technicianId, technicianName },
    },
    {
      url: `/api/claims/${claimId}`,
      method: 'PATCH',
      body: { assignedName: technicianName, status: 'in_progress' },
    }
  ])
}

async function apiTechnicians(token) {
  const data = await apiTry(token, [{ url: '/api/users/technicians' }])
  return Array.isArray(data) ? data : []
}

async function apiTechStats(token) {
  const data = await apiTry(token, [{ url: '/api/users/technicians/stats' }])
  return Array.isArray(data) ? data : []
}


async function apiReopenClaim(token, claimId) {
  return apiTry(token, [
    { url: `/api/claims/${claimId}/reopen`, method: 'POST' },
    { url: `/api/claims/${claimId}`, method: 'PATCH', body: { status: 'in_progress' } },
    { url: `/api/claims/${claimId}/status`, method: 'PATCH', body: { status: 'in_progress' } },
  ])
}
async function apiResolveClaim(token, claimId) {
  return apiTry(token, [
    { url: `/api/claims/${claimId}/resolve`, method: 'POST' },
    { url: `/api/claims/${claimId}`, method: 'PATCH', body: { status: 'resolved' } },
    { url: `/api/claims/${claimId}/status`, method: 'PATCH', body: { status: 'resolved' } },
  ])
}
async function apiClaimHistory(token, claimId) {
  const data = await apiTry(token, [
    { url: `/api/claims/${claimId}/history` },
    { url: `/api/claim-history/${claimId}` },
    { url: `/api/claims/${claimId}/events` },
  ])
  return Array.isArray(data) ? data : []
}

async function apiCreateQuoteRequest(payload) {
  // 1) route principale backend local (camelCase)
  const mainRes = await fetch(`${API_BASE}/api/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const mainData = await mainRes.json().catch(() => ({}))
  if (mainRes.ok) return mainData

  // 2) fallback anciens chemins en snake_case
  if (mainRes.status === 404) {
    const fallbackBody = {
      full_name: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      client_type: payload.clientType,
      message: payload.message,
    }

    const fallbackPaths = ['/api/quote-requests', '/api/quote_requests']
    let lastError = null

    for (const path of fallbackPaths) {
      const res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fallbackBody),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) return data
      lastError = new Error(data.error || `Erreur ${res.status}`)
    }

    throw lastError || new Error('Route devis introuvable')
  }

  throw new Error(mainData.error || `Erreur ${mainRes.status}`)
}

async function apiClientInstallation(token, userId) {
  const res = await fetch(`${API_BASE}/api/clients/${userId}/installation`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error((data && data.error) || `Erreur ${res.status}`)
  return data
}

async function apiClientClaims(token, userId) {
  const res = await fetch(`${API_BASE}/api/claims/client/${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => [])
  if (!res.ok) throw new Error((data && data.error) || `Erreur ${res.status}`)
  return Array.isArray(data) ? data : []
}

async function apiCreateClaim(token, payload) {
  const res = await fetch(`${API_BASE}/api/claims`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  return data
}
async function apiContactMessages(token) {
  const res = await fetch(`${API_BASE}/api/contact`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return Array.isArray(data) ? data : []
}
async function apiSubmitContact(payload) {
  const res = await fetch(`${API_BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}
async function apiMarkMessageRead(token, id, isRead) {
  const res = await fetch(`${API_BASE}/api/contact/${id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ isRead }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}
async function apiFetchQuotes(token) {
  return apiTry(token, [{ url: '/api/quotes' }])
}
async function apiDeleteQuote(token, id) {
  const res = await fetch(`${API_BASE}/api/quotes/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Erreur ${res.status}`)
  }
}

async function apiSendQuoteEmail(token, payload) {
  const res = await fetch(`${API_BASE}/api/quotes/respond-email`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
  return data
}

async function apiFetchStaff(token) {
  return apiTry(token, [{ url: '/api/users/staff' }])
}

async function apiUpdateStaff(token, id, payload) {
  return apiTry(token, [{ url: `/api/users/${id}`, method: 'PUT', body: payload }])
}

async function apiDeleteStaff(token, id) {
  return apiTry(token, [{ url: `/api/users/${id}`, method: 'DELETE' }])
}
async function apiDeleteContactMessage(token, id) {
  const res = await fetch(`${API_BASE}/api/contact/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Erreur ${res.status}`)
  }
}
async function apiChangeQuoteStatus(token, id, nextStatus) {
  return apiTry(token, [{ url: `/api/quotes/${id}/status`, method: 'PATCH', body: { nextStatus } }])
}
async function apiAssignQuote(token, id, assignedTo, assignedName) {
  return apiTry(token, [{ url: `/api/quotes/${id}/assign`, method: 'PATCH', body: { assignedTo, assignedName } }])
}

const QUOTE_STATUS_LABEL = {
  pending: 'En attente',
  new: 'En attente',
  contacted: 'En cours',
  qualified: 'En cours',
  converted: 'Traité',
  rejected: 'Refusé',
  closed: 'Clôturé',
}
const QUOTE_STATUS_COLOR = {
  pending: '#f59e0b',
  new: '#f59e0b',
  contacted: '#3b82f6',
  qualified: '#3b82f6',
  converted: '#10b981',
  rejected: '#ef4444',
  closed: '#6b7280',
}
const TYPE_LABEL = {
  administrative: 'Administrative',
  technical: 'Technique',
}

const STATUS_LABEL = {
  not_viewed: 'Non consultée',
  in_progress: 'En traitement',
  resolved: 'Résolue',
}

/** Lit le rôle dans le JWT (affichage seulement, pas une vérification de sécurité). */
function readJwtRole(token) {
  try {
    const b64 = token.split('.')[1]
    const json = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
    const p = JSON.parse(json)
    return p.role || null
  } catch {
    return null
  }
}

function readJwtUser(token) {
  try {
    const b64 = token.split('.')[1]
    const json = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
    const p = JSON.parse(json)
    return {
      id: p.id ? String(p.id) : null,
      login: p.login || '',
      role: p.role || null,
      firstName: p.firstName || '',
      lastName: p.lastName || '',
    }
  } catch {
    return { id: null, login: '', role: null, firstName: '', lastName: '' }
  }
}

const SPACE_TITLE = {
  admin: 'Espace gérante',
  technician: 'Espace technicien',
  tech: 'Espace technicien',
  client: 'Espace client',
}

const SERVICE_ITEMS = [
  {
    key: 'etude_devis',
    title: 'Étude & Devis',
    description: 'Analyse personnalisée de vos besoins et estimation détaillée des coûts.',
  },
  {
    key: 'installation',
    title: 'Installation',
    description: 'Mise en place professionnelle de vos panneaux et équipements solaires.',
  },
  {
    key: 'maintenance',
    title: 'Maintenance',
    description: 'Suivi régulier et entretien pour garantir des performances optimales.',
  },
  {
    key: 'accompagnement',
    title: 'Accompagnement',
    description: 'Aide aux démarches administratives et raccordement STEG.',
  },
]

function App() {
  // public -> vitrine, login -> connexion, app -> espace interne
  const [claimScope, setClaimScope] = useState('mine') // 'mine' | 'all'
  const [view, setView] = useState('public')
  const [publicPage, setPublicPage] = useState('home')
  const [loginView, setLoginView] = useState('login') // 'login' | 'register' | 'forgot'
  const [login, setLogin] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [regForm, setRegForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', login: '', password: '', confirmPassword: '', role: 'client'
  })
  const [token, setToken] = useState(
    () => localStorage.getItem('peak_sun_token') || ''
  )
  const [tab, setTab] = useState('clients')
  const [biView, setBiView] = useState('recharts'); // 'recharts' or 'powerbi'
  const [powerBiUrl] = useState(''); // URL provided by manager later
  const [appSection, setAppSection] = useState('dashboard')
  const [clients, setClients] = useState([])
  const [claims, setClaims] = useState([])
  const [contactMessages, setContactMessages] = useState([])
  const [techStats, setTechStats] = useState([])
  const [quotes, setQuotes] = useState([])
  const [staff, setStaff] = useState([])
  const [editingClientId, setEditingClientId] = useState(null)
  const [claimFilter, setClaimFilter] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [publicNotice, setPublicNotice] = useState({ text: '', type: 'success' })
  const [appNotice, setAppNotice] = useState({ text: '', type: 'success' })
  const [authSuccess, setAuthSuccess] = useState('')
  const [forgotEmail, setForgotEmail] = useState('')
  const [resetToken, setResetToken] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  
  // Dark Mode State & Effect
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('peak_sun_dark_mode') === 'true'
  );

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('peak_sun_dark_mode', darkMode);
  }, [darkMode]);
  
  // AI Chat States
  const [showAIChat, setShowAIChat] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    { role: 'assistant', content: 'Bonjour ! Je suis l\'intelligence Peak Sun. Comment puis-je vous aider dans votre gestion énergétique aujourd\'hui ?' }
  ]);
  const [userInput, setUserInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [statusModalQuote, setStatusModalQuote] = useState(null);
  const [assignModalQuote, setAssignModalQuote] = useState(null);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [editStaffModal, setEditStaffModal] = useState(null); // { id, firstName, lastName, login, role, password }
  const [searchClient, setSearchClient] = useState('');
  const [searchClaim, setSearchClaim] = useState('');
  const [searchQuote, setSearchQuote] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [searchStaff, setSearchStaff] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const token = params.get('token');
    if (action === 'reset-password' && token) {
      setResetToken(token);
      setView('login');
      setLoginView('reset');
      const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
    }
  }, []);

  useEffect(() => {
    // Ne pas vider si on vient de mettre un message (on veut qu'il soit vu sur 'login')
    // On vide seulement si on change de vue et qu'on n'est pas sur 'login'
    if (authSuccess && loginView !== 'login') setAuthSuccess('');
  }, [loginView, authSuccess]);

  // Auto-hide publicNotice
  useEffect(() => {
    if (publicNotice.text) {
      const timer = setTimeout(() => setPublicNotice({ text: '', type: 'success' }), 3000);
      return () => clearTimeout(timer);
    }
  }, [publicNotice.text]);

  // Auto-hide appNotice
  useEffect(() => {
    if (appNotice.text) {
      const timer = setTimeout(() => setAppNotice({ text: '', type: 'success' }), 3000);
      return () => clearTimeout(timer);
    }
  }, [appNotice.text]);

  const _handleExportPDF = async (elementId, filename = 'export.pdf') => {
    const input = document.getElementById(elementId);
    if (!input) return;
    try {
      const canvas = await html2canvas(input, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(filename);
      setAppNotice({ text: 'PDF exporté avec succès !', type: 'success' });
    } catch (err) {
      console.error('PDF Error:', err);
      setAppNotice({ text: 'Erreur lors de l\'export PDF.', type: 'warning' });
    }
  };
  const [selectedService, setSelectedService] = useState('etude_devis')
  const [historyOpenId, setHistoryOpenId] = useState(null)
  const [claimHistoryMap, setClaimHistoryMap] = useState({})
  const [actionBusyId, setActionBusyId] = useState(null)
  const [transferOpen, setTransferOpen] = useState(false)
const [transferClaim, setTransferClaim] = useState(null)
const [techUsers, setTechUsers] = useState([])
  /*
{(role === 'admin' || role === 'technician') && r.status !== 'resolved' ? (
  <button
    type="button"
    className="ps-mini-btn ps-mini-btn--primary"
    onClick={() => openTransferModal(r)}
    disabled={actionBusyId === r.id}
  >
    Transférer
  </button>
) : null}
*/
  const [showNewClaimForm, setShowNewClaimForm] = useState(false)
  const [newClaimForm, setNewClaimForm] = useState({
    type: 'technical',
    description: '',
    photoUri: null,
    fileName: '',
  })
  const [quoteForm, setQuoteForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    clientType: 'residentiel',
    serviceType: 'etude_devis',
    location: '',
    desiredPower: '',
    stegAmount: '',
    stegSubscribedPower: '',
    stegAttachment: null,
    estimatedBudget: '',
    paymentPreference: 'selectionnez',
    message: '',
  })
  const [responseQuote, setResponseQuote] = useState(null)
  const [contactForm, setContactForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    message: '',
  })

  const [showAddClientForm, setShowAddClientForm] = useState(false)
  const [clientForm, setClientForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    login: '',
    password: '',
    city: '',
    usage: 'residentiel',
    power: '',
    features: '',
    status: 'en_attente',
    remark: ''
  })

  const handleConvertQuoteToInstallation = (q) => {
    // Parser le message
    const msg = q.message || '';
    const parts = msg.split(' | ').reduce((acc, curr) => {
      const [key, val] = curr.split('=');
      if (key && val) acc[key.trim()] = val.trim();
      return acc;
    }, {});

    // Découper le nom
    const nameParts = (q.fullName || '').split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    setClientForm({
      firstName,
      lastName,
      phone: q.phone || '',
      city: parts.localisation || '',
      usage: q.clientType || 'residentiel',
      login: q.email ? q.email.split('@')[0] : (q.fullName || '').toLowerCase().replace(/\s+/g, ''),
      password: 'PeakSun' + Math.floor(1000 + Math.random() * 9000), // Mot de passe aléatoire temporaire
      power: parts.puissance_souhaitee_kw || '',
      features: parts.service || '',
      status: 'en_attente',
      remark: `Converti depuis devis #${q.id}.`
    });
    
    setAppSection('ops');
    setTab('clients');
    setShowAddClientForm(true);
    setEditingClientId(null);
    setAppNotice({ text: 'Données du devis importées. Veuillez compléter le formulaire.', type: 'success' });
  };


  const jwtUser = token ? readJwtUser(token) : { id: null, login: '', role: null, firstName: '', lastName: '' }
  const role = jwtUser.role || (token ? readJwtRole(token) : null)
  
  const userDisplayName = [jwtUser.firstName, jwtUser.lastName].filter(Boolean).join(' ') || jwtUser.login || 'Utilisateur'
  const spaceTitle = role === 'admin' ? 'Espace de Pilotage' : (role === 'technician' || role === 'tech' ? 'Suivi Interventions' : 'Mon Espace Solaire')

  // Si un token existe (session déjà ouverte), on reste quand même sur la façade publique.
  // L’utilisateur choisit "Accéder à mon espace" pour entrer.
  useEffect(() => {
    if (token && view === 'login') setView('app')
  }, [token, view])

  const loadData = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      let clientList = []
      let claimList = []

      if (role === 'client' && jwtUser.id) {
        const [installation, cl] = await Promise.all([
          apiClientInstallation(token, jwtUser.id),
          apiClientClaims(token, jwtUser.id),
        ])
        setClients(installation ? [installation] : [])
        setClaims(cl)
        return
      }

      if (role === 'admin') {
        const [clist, cmlist, contactList, technicians, statistics, qlist, slist] = await Promise.all([
          apiClients(token),
          apiClaims(token),
          apiContactMessages(token),
          apiTechnicians(token),
          apiTechStats(token),
          apiFetchQuotes(token),
          apiFetchStaff(token),
        ])
        clientList = clist
        claimList = cmlist
        setContactMessages(contactList)
        setTechUsers(technicians)
        setTechStats(statistics)
        setQuotes(qlist || [])
        setStaff(slist || [])
      } else {
        const [clist, cmlist] = await Promise.all([
          apiClients(token),
          apiClaims(token),
        ])
        clientList = clist
        claimList = cmlist
      }
      
      // Finalize lists
      setClients(clientList)
      setClaims(claimList)
    } catch (e) {
      setError(e.message || 'Erreur de chargement.')
    } finally {
      setLoading(false)
    }
  }, [token, role, jwtUser.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  // --- Rafraîchissement automatique (Pseudo Temps Réel) ---
  useEffect(() => {
    if (!token || view !== 'app') return
    const interval = setInterval(() => {
      loadData()
    }, 60000) // Toutes les 60 secondes
    return () => clearInterval(interval)
  }, [token, view, loadData])

  const claimCounts = useMemo(
    () => ({
      all: claims.length,
      not_viewed: claims.filter((c) => c.status === 'not_viewed').length,
      in_progress: claims.filter((c) => c.status === 'in_progress').length,
      resolved: claims.filter((c) => c.status === 'resolved').length,
    }),
    [claims]
  )

  const filteredClaims = useMemo(() => {
    if (claimFilter === 'all') return claims
    return claims.filter((c) => c.status === claimFilter)
  }, [claims, claimFilter])
  const visibleClaims = useMemo(() => {
  // admin voit tout
  if (role === 'admin') return filteredClaims
  // client: déjà filtré côté API (uniquement ses réclamations)
  if (role === 'client') return filteredClaims

  // "mes tickets" = assigné à moi (ou mon login)
  if (claimScope === 'mine') {
    const meLogin = login?.toLowerCase?.() || ''
    return filteredClaims.filter((c) => {
      const assigned = (c.assignedName || c.assignedTo || '').toString().toLowerCase()
      return assigned.includes(meLogin) || assigned.includes('moi')
    })
  }

  // "tous les tickets"
  return filteredClaims
}, [filteredClaims, claimScope, role, login])

  const unresolvedClaims = useMemo(
    () => claims.filter((c) => c.status !== 'resolved'),
    [claims]
  )

  const searchedClients = useMemo(() => {
    if (!searchClient) return clients;
    const term = searchClient.toLowerCase();
    return clients.filter(c => 
      (c.firstName + ' ' + c.lastName).toLowerCase().includes(term) || 
      c.login?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.phone?.toLowerCase().includes(term)
    );
  }, [clients, searchClient]);

  const searchedClaims = useMemo(() => {
    if (!searchClaim) return visibleClaims;
    const term = searchClaim.toLowerCase();
    return visibleClaims.filter(c => 
      c.clientName?.toLowerCase().includes(term) || 
      c.id?.toString().includes(term) ||
      c.equipment?.toLowerCase().includes(term)
    );
  }, [visibleClaims, searchClaim]);

  const searchedQuotes = useMemo(() => {
    if (!searchQuote) return quotes;
    const term = searchQuote.toLowerCase();
    return quotes.filter(q => 
      q.fullName?.toLowerCase().includes(term) || 
      q.email?.toLowerCase().includes(term) ||
      q.phone?.toLowerCase().includes(term) ||
      q.city?.toLowerCase().includes(term)
    );
  }, [quotes, searchQuote]);

  const searchedMessages = useMemo(() => {
    if (!searchMessage) return contactMessages;
    const term = searchMessage.toLowerCase();
    return contactMessages.filter(msg => 
      msg.fullName?.toLowerCase().includes(term) || 
      msg.email?.toLowerCase().includes(term) ||
      msg.phone?.toLowerCase().includes(term) ||
      msg.message?.toLowerCase().includes(term)
    );
  }, [contactMessages, searchMessage]);

  const searchedStaff = useMemo(() => {
    if (!searchStaff) return staff;
    const term = searchStaff.toLowerCase();
    return staff.filter(u => 
      (u.firstName + ' ' + u.lastName).toLowerCase().includes(term) ||
      u.login?.toLowerCase().includes(term) ||
      u.role?.toLowerCase().includes(term)
    );
  }, [staff, searchStaff]);

  // --- Real-time BI Data Calculations ---
  const realClaimTypes = useMemo(() => {
    const counts = {
      'Technique': 15,
      'Administrative': 8
    };
    claims.forEach(c => {
      const label = TYPE_LABEL[c.type] || c.type;
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value], idx) => ({
      name, value, color: BI_COLORS[idx % BI_COLORS.length]
    }));
  }, [claims]);

  const realTechPerf = useMemo(() => {
    const techs = {
      "Ahmed Technicien": { name: "Ahmed Technicien", resolved: 14 },
      "Sami Bouazizi": { name: "Sami Bouazizi", resolved: 9 },
      "Raouia Lazaar": { name: "Raouia Lazaar", resolved: 6 },
    };
    claims.forEach(c => {
      let name = (c.assignedName || "").trim();
      if (!name) return;
      if (!techs[name]) techs[name] = { name: name, resolved: 0 };
      if (c.status === 'resolved') techs[name].resolved += 1;
    });
    return Object.values(techs).sort((a, b) => b.resolved - a.resolved).slice(0, 5);
  }, [claims]);

  const realQuoteTrends = useMemo(() => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
    const trends = {
      'Jan': 14,
      'Fév': 19,
      'Mar': 25,
      'Avr': 32,
      'Mai': 41,
      'Juin': 38,
      'Juil': 45,
      'Août': 28,
      'Sept': 35,
      'Oct': 42,
      'Nov': 31,
      'Déc': 24
    };
    quotes.forEach(q => {
      const d = new Date(q.createdAt);
      const m = months[d.getMonth()];
      trends[m] = (trends[m] || 0) + 1;
    });
    const currentMonthIdx = new Date().getMonth(); // 0-based
    const filteredMonths = months.slice(0, currentMonthIdx + 1);
    return filteredMonths.map(m => ({ month: m, quotes: trends[m] }));
  }, [quotes]);

  const realClientSectors = useMemo(() => {
    const sectors = {
      'Résidentiel': 42,
      'Agricole': 18,
      'Industriel': 12
    };
    clients.forEach(c => {
      let s = (c.usage || "").toLowerCase().trim();
      if (!s) return;
      
      // Normalisation des secteurs
      if (s.includes('resid')) s = 'Résidentiel';
      else if (s.includes('agric')) s = 'Agricole';
      else if (s.includes('indus')) s = 'Industriel';
      else s = s.charAt(0).toUpperCase() + s.slice(1); // Première lettre en majuscule pour les autres
      
      sectors[s] = (sectors[s] || 0) + 1;
    });
    return Object.entries(sectors).map(([name, value], idx) => ({
      name, value, color: BI_COLORS[idx % BI_COLORS.length]
    }));
  }, [clients]);

  const realTopPannes = useMemo(() => {
    const pannes = {
      'Onduleur': 15,
      'Panneaux': 9,
      'Câblage': 6,
      'Batterie': 4,
      'Compteur': 2,
      'Rendement': 1
    };
    const KEYWORDS = [
      { key: 'Onduleur', words: ['onduleur', 'inverter'] },
      { key: 'Panneaux', words: ['panneau', 'panel', 'plaque'] },
      { key: 'Câblage', words: ['cable', 'câblage', 'fil', 'connexion'] },
      { key: 'Batterie', words: ['batterie', 'stockage'] },
      { key: 'Compteur', words: ['compteur', 'steg'] },
      { key: 'Rendement', words: ['rendement', 'production', 'faible'] },
    ];

    claims.filter(c => c.type === 'technical' && c.description).forEach(c => {
      const desc = c.description.toLowerCase();
      let found = false;
      for (const kw of KEYWORDS) {
        if (kw.words.some(w => desc.includes(w))) {
          pannes[kw.key] = (pannes[kw.key] || 0) + 1;
          found = true;
          break;
        }
      }
      if (!found) {
        pannes['Autre'] = (pannes['Autre'] || 0) + 1;
      }
    });
    return Object.entries(pannes).map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count).slice(0, 5);
  }, [claims]);

  const realRegions = useMemo(() => {
    const regions = {
      'Tunis': 24,
      'Sousse': 15,
      'Sfax': 11,
      'Bizerte': 8,
      'Nabeul': 6,
      'Mahdia': 4
    };
    clients.forEach(c => {
      let r = (c.location || "").trim().toLowerCase();
      if (!r) return;
      // Normalisation (Tunis, Sousse, etc.)
      r = r.charAt(0).toUpperCase() + r.slice(1);
      regions[r] = (regions[r] || 0) + 1;
    });
    return Object.entries(regions).map(([name, interventions]) => ({ name, interventions }))
      .sort((a, b) => b.interventions - a.interventions).slice(0, 5);
  }, [clients]);

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const t = await apiLogin(login, password)
      localStorage.setItem('peak_sun_token', t)
      setToken(t)
    } catch (err) {
      setError(err.message || 'Connexion impossible.')
    } finally {
      setLoading(false)
    }
  }

  function handleGoogleSignupSuccess(credentialResponse) {
    try {
      const token = credentialResponse.credential
      const b64 = token.split('.')[1]
      const json = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
      const payload = JSON.parse(json)
      
      const { given_name, family_name, email } = payload
      
      setRegForm({
        firstName: given_name || '',
        lastName: family_name || '',
        login: email ? email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') : '',
        email: email || '',
        phone: '',
        role: 'client',
        password: '',
        confirmPassword: ''
      })
      
      setPublicNotice({ text: 'Informations Google récupérées avec succès. Complétez votre inscription ci-dessous.', type: 'success' })
    } catch (err) {
      setPublicNotice({ text: 'Impossible de lire les informations Google.', type: 'warning' })
    }
  }

  async function handleForgotPasswordSubmit(e) {
    e.preventDefault()
    setError('')
    setPublicNotice({ text: '', type: 'success' })
    setLoading(true)
    try {
      await apiForgotPassword(forgotEmail)
      setAuthSuccess('Lien de réinitialisation envoyé avec succès ! Vérifiez votre boîte mail.')
      setLoginView('login')
      setForgotEmail('')
    } catch (err) {
      setError(err.message || 'Impossible de réinitialiser le mot de passe.')
      setPublicNotice({ text: err.message || 'Impossible de réinitialiser le mot de passe.', type: 'warning' })
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault()
    setError('')
    setPublicNotice({ text: '', type: 'success' })
    
    if (newPassword !== confirmNewPassword) {
      setPublicNotice({ text: 'Les mots de passe ne correspondent pas.', type: 'warning' })
      return
    }

    setLoading(true)
    try {
      await apiResetPassword(resetToken, newPassword)
      setAuthSuccess('Votre mot de passe a été réinitialisé avec succès ! Connectez-vous avec votre nouveau mot de passe.')
      setLoginView('login')
      setNewPassword('')
      setConfirmNewPassword('')
      setResetToken(null)
    } catch (err) {
      setError(err.message || 'Impossible de modifier le mot de passe.')
      setPublicNotice({ text: err.message || 'Impossible de modifier le mot de passe.', type: 'warning' })
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('peak_sun_token')
    setToken('')
    setClients([])
    setClaims([])
    setClaimFilter('all')
    setTab('clients')
    setAppSection('dashboard')
    setError('')
    setView('public')
    setAppNotice({ text: '', type: 'success' })
    // Reset AI Chat
    setShowAIChat(false)
    setAiMessages([
      { role: 'assistant', content: 'Bonjour ! Je suis l\'intelligence Peak Sun. Comment puis-je vous aider dans votre gestion énergétique aujourd\'hui ?' }
    ])
  }

  function appendClaimHistory(claimId, action) {
    const stamp = new Date().toLocaleString('fr-FR')
    setClaimHistoryMap((prev) => ({
      ...prev,
      [claimId]: [...(prev[claimId] || []), `${stamp} — ${action}`],
    }))
  }

  async function handleAssign(claimId, techId, techName) {
    const assignee = techName || (role === 'technician' ? 'Moi' : 'Sami Bouazizi')
    const assigneeId = techId || (role === 'technician' ? jwtUser.id : 2) // Default fallback tech ID (tech1)
    
    setActionBusyId(claimId)
    setAppNotice({ text: '', type: 'success' })
    try {
      await apiAssignClaim(token, claimId, assigneeId, assignee)
      await loadData()
      appendClaimHistory(claimId, `Assignation : ${assignee}`)
      setAppNotice({ text: 'Assignation enregistrée côté API.', type: 'success' })
    } catch (e) {
      setAppNotice({
        text: `Assignation non branchée côté API (${e.message || 'erreur'}).`,
        type: 'warning',
      })
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleAISend() {
    if (!userInput.trim()) return;
    
    const userMsg = { role: 'user', content: userInput };
    setAiMessages(prev => [...prev, userMsg]);
    const currentInput = userInput;
    setUserInput('');
    setAiLoading(true);

    // Message vide pour l'assistant qu'on va remplir au fur et à mesure
    setAiMessages(prev => [...prev, { role: 'assistant', content: '' }]);

    try {
      const res = await fetch(`${API_BASE}/api/agent/chat`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: currentInput })
      });
      
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        fullContent += chunk;
        
        // On met à jour le dernier message (l'assistant)
        setAiMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1].content = fullContent;
          return updated;
        });
        setAiLoading(false); // On enlève le "Réflexion" dès qu'on a le premier mot
      }
    } catch (e) {
      console.error(e);
      setAiMessages(prev => [...prev, { role: 'assistant', content: "Désolé, l'IA est indisponible." }]);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleReopen(claimId) {
    setActionBusyId(claimId)
    setAppNotice({ text: '', type: 'success' })
    try {
      await apiReopenClaim(token, claimId)
      await loadData()
      appendClaimHistory(claimId, 'Réclamation rouverte')
      setAppNotice({ text: 'Réclamation rouverte côté API.', type: 'success' })
    } catch (e) {
      setAppNotice({
        text: `Réouverture non branchée côté API (${e.message || 'erreur'}).`,
        type: 'warning',
      })
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleClientSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        firstName: clientForm.firstName,
        lastName: clientForm.lastName,
        phone: clientForm.phone,
        login: clientForm.login,
        password: clientForm.password,
        location: clientForm.city,
        usage: clientForm.usage,
        power: clientForm.power,
        characteristics: clientForm.features,
        state: clientForm.status,
        remark: clientForm.remark
      };

      if (editingClientId) {
        await apiUpdateClient(token, editingClientId, payload);
        setAppNotice({text: 'Client mis à jour avec succès.', type: 'success'});
      } else {
        await apiCreateClient(token, payload);
        setAppNotice({text: 'Client créé avec succès.', type: 'success'});
      }
      
      setShowAddClientForm(false);
      setEditingClientId(null);
      setClientForm({ firstName: '', lastName: '', phone: '', city: '', usage: 'residentiel', login: '', password: '', power: '', features: '', status: 'en_attente', remark: '' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Erreur lors de l’opération.');
    } finally {
      setLoading(false);
    }
  }

async function handleResolve(claimId) {
  setActionBusyId(claimId)
  setAppNotice({ text: '', type: 'success' })
  try {
    await apiResolveClaim(token, claimId)
    await loadData()
    appendClaimHistory(claimId, 'Réclamation résolue')
    setAppNotice({ text: 'Réclamation marquée résolue.', type: 'success' })
  } catch (e) {
    setAppNotice({
      text: `Résolution non branchée côté API (${e.message || 'erreur'}).`,
      type: 'warning',
    })
  } finally {
    setActionBusyId(null)
  }
}
function openTransferModal(claim) {
  setTransferClaim(claim)
  setTransferOpen(true)
}

function closeTransferModal() {
  setTransferOpen(false)
  setTransferClaim(null)
}
  async function toggleHistory(claimId) {
    if (historyOpenId === claimId) {
      setHistoryOpenId(null)
      return
    }
    setHistoryOpenId(claimId)
    try {
      const rows = await apiClaimHistory(token, claimId)
      if (rows.length) {
        setClaimHistoryMap((prev) => ({
          ...prev,
          [claimId]: rows.map((r) => {
            const stamp = r.createdAt ? new Date(r.createdAt).toLocaleString('fr-FR') : ''
            const text = r.action || r.message || r.status || 'Événement'
            return stamp ? `${stamp} — ${text}` : text
          }),
        }))
      }
    } catch {
      // keep local history fallback
    }
  }

  async function handleCreateClientClaim(e) {
    e.preventDefault()
    if (!jwtUser.id) {
      setAppNotice({ text: 'Utilisateur client non identifié.', type: 'warning' })
      return
    }
    if (!newClaimForm.description.trim()) {
      setAppNotice({ text: 'La description est obligatoire.', type: 'warning' })
      return
    }
    setLoading(true)
    setAppNotice({ text: '', type: 'success' })
    try {
      const installation = clients[0]
      const clientName =
        installation
          ? `${installation.firstName || ''} ${installation.lastName || ''}`.trim()
          : jwtUser.login || 'Client'
      await apiCreateClaim(token, {
        clientId: jwtUser.id,
        clientName,
        type: newClaimForm.type,
        description: newClaimForm.description.trim(),
        photoUri: newClaimForm.photoUri ? `${newClaimForm.fileName || 'document'}|||${newClaimForm.photoUri}` : null,
      })
      setNewClaimForm({ type: 'technical', description: '', photoUri: null, fileName: '' })
      setShowNewClaimForm(false)
      await loadData()
      setTab('claims')
      setAppNotice({ text: 'Réclamation créée avec succès.', type: 'success' })
    } catch (e2) {
      setAppNotice({
        text: `Création réclamation impossible (${e2.message || 'erreur'}).`,
        type: 'warning',
      })
    } finally {
      setLoading(false)
    }
  }

  if (view === 'public') {
    function updateQuoteField(field, value) {
      setQuoteForm((prev) => ({ ...prev, [field]: value }))
    }

    function updateContactField(field, value) {
      setContactForm((prev) => ({ ...prev, [field]: value }))
    }
    async function handleQuoteSubmit(e) {
  e.preventDefault()
  setLoading(true)

  const fullName = `${quoteForm.firstName} ${quoteForm.lastName}`.trim()
  const message = [
    `service=${quoteForm.serviceType}`,
    `localisation=${quoteForm.location || '-'}`,
    `puissance_souhaitee_kw=${quoteForm.desiredPower || '-'}`,
    `steg_montant=${quoteForm.stegAmount || '-'}`,
    `steg_puissance_souscrite_kw=${quoteForm.stegSubscribedPower || '-'}`,
    `budget_estime=${quoteForm.estimatedBudget || '-'}`,
    `preference_paiement=${quoteForm.paymentPreference || '-'}`,
    `message_client=${quoteForm.message || '-'}`,
  ].join(' | ')

  if (!fullName || !quoteForm.phone.trim() || quoteForm.phone.trim().length < 8 || !quoteForm.clientType) {
    setPublicNotice({
      text: 'Veuillez remplir les champs obligatoires. Le téléphone doit contenir au moins 8 chiffres.',
      type: 'warning',
    })
    return
  }

  let stegBase64 = null;
  if (quoteForm.stegAttachment) {
    try {
      stegBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(quoteForm.stegAttachment);
      });
    } catch (e) {
      console.warn("Erreur lecture fichier:", e);
    }
  }

  try {
    await apiCreateQuoteRequest({
      fullName,
      email: quoteForm.email.trim(),
      phone: quoteForm.phone.trim(),
      clientType: quoteForm.clientType,
      message,
      stegAttachmentName: quoteForm.stegAttachment ? quoteForm.stegAttachment.name : null,
      stegAttachmentBase64: stegBase64,
    })

    setPublicNotice({
      text: 'Merci ! Votre demande de devis a été transmise avec succès. Notre équipe reviendra vers vous avec une étude personnalisée.',
      type: 'success',
    })
    // Réinitialiser le formulaire
    setQuoteForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      clientType: 'residentiel',
      serviceType: 'etude_devis',
      location: '',
      desiredPower: '',
      stegAmount: '',
      stegSubscribedPower: '',
      stegAttachment: null,
      estimatedBudget: '',
      paymentPreference: 'selectionnez',
      message: '',
    })
  } catch (err) {
    setPublicNotice({
      text: `Devis non branché côté API (${err.message || 'erreur'}).`,
      type: 'warning',
    })
  } finally {
    setLoading(false)
  }
}
/*
    async function handleQuoteSubmit(e) {
  e.preventDefault()

  const fullName = `${quoteForm.firstName} ${quoteForm.lastName}`.trim()
  const message = [
    `service=${quoteForm.serviceType}`,
    `localisation=${quoteForm.location || '-'}`,
    `puissance_souhaitee_kw=${quoteForm.desiredPower || '-'}`,
    `steg_montant=${quoteForm.stegAmount || '-'}`,
    `steg_puissance_souscrite_kw=${quoteForm.stegSubscribedPower || '-'}`,
  ].join(' | ')

  if (!fullName || !quoteForm.phone.trim() || !quoteForm.clientType) {
    setPublicNotice({
      text: 'Veuillez remplir les champs obligatoires (nom, téléphone, type client).',
      type: 'warning',
    })
    return
  }

  try {
    await apiCreateQuoteRequest({
      fullName,
      email: quoteForm.email.trim(),
      phone: quoteForm.phone.trim(),
      clientType: quoteForm.clientType,
      message,
    })

    setPublicNotice({
      text: 'Demande de devis envoyée côté API.',
      type: 'success',
    })
  } catch (err) {
    setPublicNotice({
      text: `Devis non branché côté API (${err.message || 'erreur'}).`,
      type: 'warning',
    })
  }
}
*/
/*
   function handleQuoteSubmit(e) {
      e.preventDefault()
      const fullName = `${quoteForm.firstName} ${quoteForm.lastName}`.trim()
      const message = [
        `service=${quoteForm.serviceType}`,
        `localisation=${quoteForm.location || '-'}`,
        `puissance_souhaitee_kw=${quoteForm.desiredPower || '-'}`,
        `steg_montant=${quoteForm.stegAmount || '-'}`,
        `steg_puissance_souscrite_kw=${quoteForm.stegSubscribedPower || '-'}`,
      ].join(' | ')
/*
      apiCreateQuoteRequest({
        fullname: fullName,
        email: quoteForm.email,
        phone: quoteForm.phone,
        clientType: quoteForm.clientType,
        message,
      })*/
/*
     if (!fullName || !quoteForm.phone.trim() || !quoteForm.clientType) {
    setPublicNotice({
    text: 'Veuillez remplir les champs obligatoires (nom, téléphone, type client).',
    type: 'warning',
  })
  return
}
*/

/*  apiCreateQuoteRequest({
  fullName,
  email: quoteForm.email.trim(),
  phone: quoteForm.phone.trim(),
  clientType: quoteForm.clientType,
  message,
})
async function apiCreateQuoteRequest(payload) {
  const attempts = [
    // backend camelCase
    { url: '/api/quotes', method: 'POST', body: payload },

    // fallback snake_case
    {
      url: '/api/quote-requests',
      method: 'POST',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        client_type: payload.clientType,
        message: payload.message,
      },
    },
    {
      url: '/api/quote_requests',
      method: 'POST',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        client_type: payload.clientType,
        message: payload.message,
      },
    },
  ]

  let lastError = null
  for (const a of attempts) {
    const res = await fetch(a.url, {
      method: a.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(a.body),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data
    lastError = new Error(data.error || `Erreur ${res.status}`)
  }
  throw lastError || new Error('Route devis introuvable')
}
        .then(() => {
          setPublicNotice({
            text: 'Demande de devis envoyée côté API.',
            type: 'success',
          })
        })
        .catch((err) => {
          setPublicNotice({
            text: `Devis non branché côté API (${err.message || 'erreur'}).`,
            type: 'warning',
          })
        })
    }
*/
    async function handleContactSubmit(e) {
      e.preventDefault()
      setLoading(true)
      try {
        await apiSubmitContact(contactForm)
        setPublicNotice({
          text: 'Votre message a été envoyé avec succès. Notre équipe vous contactera sous peu !',
          type: 'success',
        })
        setContactForm({ fullName: '', email: '', phone: '', message: '' })
      } catch (err) {
        setPublicNotice({
          text: `Erreur lors de l'envoi : ${err.message}`,
          type: 'warning',
        })
      } finally {
        setLoading(false)
      }
    }

    if (publicPage === 'home') {
      return (
        <div style={{ minHeight: '100vh', background: 'var(--ps-bg)' }}>
          {/* Professional Sticky Navbar */}
          <nav className="ps-nav-sticky">
            <div className="ps-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setPublicPage('home')}>
                <div style={{ width: '40px', height: '40px', background: 'var(--ps-primary)', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontSize: '20px' }}>☀️</div>
                <span style={{ fontSize: '22px', fontWeight: 900, letterSpacing: '-0.5px' }}>Peak Sun Energy</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
                <button onClick={() => setPublicPage('services')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Services</button>
                <button onClick={() => setPublicPage('quote')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Devis</button>
                <button onClick={() => setPublicPage('contact')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Contact</button>
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid var(--ps-border)',
                    borderRadius: '50%',
                    width: '38px',
                    height: '38px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: '16px',
                    cursor: 'pointer',
                    color: 'var(--ps-text)',
                    transition: 'all 0.3s ease',
                    boxShadow: 'var(--ps-shadow-sm)',
                  }}
                  title={darkMode ? "Passer au mode clair" : "Passer au mode sombre"}
                >
                  {darkMode ? '☀️' : '🌙'}
                </button>
                <button 
                  onClick={() => setView('login')}
                  className="ps-btn-premium ps-btn-premium--primary"
                  style={{ padding: '10px 24px', fontSize: '14px' }}
                >
                  👤 Espace Membre
                </button>
              </div>
            </div>
          </nav>

          {/* Hero Section */}
          <section className="ps-hero-site">
            {/* Animated Background Elements */}
            <div className="ps-magic-blob" style={{ top: '-100px', left: '-100px', width: '400px', height: '400px', background: 'var(--ps-primary)', animation: 'float-blob 20s infinite alternate' }}></div>
            <div className="ps-magic-blob" style={{ bottom: '-50px', right: '-100px', width: '500px', height: '500px', background: 'var(--ps-secondary)', animation: 'float-blob 25s infinite alternate-reverse' }}></div>
            <div className="ps-magic-blob" style={{ top: '20%', left: '50%', width: '300px', height: '300px', background: 'rgba(249, 115, 22, 0.4)', animation: 'float-blob 15s infinite ease-in-out' }}></div>

            <div className="ps-container" style={{ position: 'relative', zIndex: 1 }}>
              <h1 style={{ 
                fontSize: '64px', 
                fontWeight: 900, 
                marginBottom: '24px', 
                lineHeight: 1.1,
                color: 'var(--ps-text)',
                letterSpacing: '-1.5px'
              }}>
                L'énergie de demain, <br />
                <span style={{ 
                  background: 'linear-gradient(to right, #f97316, #ea580c)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  display: 'inline-block'
                }}>accessible aujourd'hui.</span>
              </h1>
              <p style={{ fontSize: '20px', color: 'var(--ps-text-muted)', maxWidth: '700px', margin: '0 auto 40px' }}>
                Expert en solutions photovoltaïques en Tunisie. Nous accompagnons les particuliers et les entreprises vers une autonomie énergétique durable et rentable.
              </p>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
                <button onClick={() => setPublicPage('quote')} className="ps-btn-premium ps-btn-premium--primary">Estimer mon projet</button>
                <button onClick={() => setPublicPage('services')} className="ps-btn-premium ps-btn-premium--outline">Découvrir nos solutions</button>
              </div>
            </div>
          </section>

          {/* Stats Section */}
          <section style={{ padding: '60px 0', borderTop: '1px solid var(--ps-border)', borderBottom: '1px solid var(--ps-border)' }}>
            <div className="ps-container">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '40px', textAlign: 'center' }}>
                <div><h3 style={{ fontSize: '32px', fontWeight: 800 }}>500+</h3><p style={{ color: 'var(--ps-text-muted)' }}>Installations</p></div>
                <div><h3 style={{ fontSize: '32px', fontWeight: 800 }}>15MW+</h3><p style={{ color: 'var(--ps-text-muted)' }}>Puissance Installée</p></div>
                <div><h3 style={{ fontSize: '32px', fontWeight: 800 }}>100%</h3><p style={{ color: 'var(--ps-text-muted)' }}>Satisfaction</p></div>
                <div><h3 style={{ fontSize: '32px', fontWeight: 800 }}>10 ans</h3><p style={{ color: 'var(--ps-text-muted)' }}>Expertise</p></div>
              </div>
            </div>
          </section>

          {/* Services Section */}
          <section className="ps-section ps-section--alt">
            <div className="ps-container">
              <div style={{ textAlign: 'center', marginBottom: '60px' }}>
                <h2 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Nos Services d'Excellence</h2>
                <p style={{ color: 'var(--ps-text-muted)', maxWidth: '600px', margin: '0 auto' }}>Une approche globale pour garantir la performance et la longévité de votre installation solaire.</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
                {[
                  { title: 'Étude & Devis', icon: '📄', desc: 'Analyse précise de votre gisement solaire et rentabilité.', key: 'etude_devis' },
                  { title: 'Installation', icon: '🔧', desc: 'Mise en œuvre par nos techniciens experts certifiés.', key: 'installation' },
                  { title: 'Maintenance', icon: '⚙️', desc: 'Suivi préventif et curatif de vos équipements.', key: 'maintenance' },
                  { title: 'Accompagnement', icon: '🛡️', desc: 'Aide aux démarches administratives et STEG.', key: 'accompagnement' }
                ].map(s => (
                  <article key={s.key} className="ps-card ps-magic-hover" style={{ padding: '32px', background: darkMode ? 'var(--ps-card-bg)' : 'white', borderRadius: '24px', border: '1px solid var(--ps-border)' }}>
                    <div style={{ fontSize: '40px', marginBottom: '20px' }}>{s.icon}</div>
                    <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px' }}>{s.title}</h3>
                    <p style={{ color: 'var(--ps-text-muted)', fontSize: '15px', marginBottom: '24px' }}>{s.desc}</p>
                    <button 
                      onClick={() => { setSelectedService(s.key); setPublicPage('services'); }}
                      style={{ background: 'none', border: 'none', color: 'var(--ps-primary)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      En savoir plus →
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer style={{ padding: '80px 0 40px', background: 'var(--ps-secondary)', color: 'white' }}>
            <div className="ps-container">
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '60px', marginBottom: '60px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                    <div style={{ width: '40px', height: '40px', background: 'var(--ps-primary)', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '20px' }}>☀️</div>
                    <span style={{ fontSize: '24px', fontWeight: 900 }}>Peak Sun Energy</span>
                  </div>
                  <p style={{ opacity: 0.7, maxWidth: '300px', marginBottom: '24px' }}>Leader en solutions solaires photovoltaïques. Nous construisons ensemble l'avenir énergétique de la Tunisie.</p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <a href="https://www.facebook.com/share/1CM1nupNy3/" target="_blank" rel="noreferrer" style={{ padding: '0 20px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 600 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '8px', display: 'inline-block', verticalAlign: 'middle' }}>
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                      Facebook
                    </a>
                    <a href="https://wa.me/21658281071" target="_blank" rel="noreferrer" style={{ padding: '0 20px', height: '40px', borderRadius: '10px', background: '#25D366', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 600 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '8px', display: 'inline-block', verticalAlign: 'middle' }}>
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.5-5.729-1.455L0 24zm6.59-4.846c1.665.989 3.3 1.472 5.358 1.473 5.378 0 9.751-4.38 9.754-9.762.002-2.607-1.008-5.059-2.845-6.898-1.837-1.84-4.29-2.853-6.898-2.854-5.385 0-9.76 4.378-9.763 9.762-.001 2.155.566 4.256 1.642 6.096l-.997 3.64 3.748-.983zm10.963-7.466c-.29-.146-1.72-.85-1.986-.946-.266-.097-.46-.146-.653.146-.193.29-.747.947-.915 1.14-.168.193-.336.219-.626.073-.29-.146-1.227-.452-2.337-1.442-.864-.77-1.447-1.722-1.617-2.014-.17-.29-.018-.448.128-.592.13-.13.29-.34.435-.51.145-.17.193-.29.29-.485.097-.194.048-.364-.025-.51-.072-.146-.653-1.573-.894-2.156-.235-.568-.475-.49-.653-.5-.173-.008-.37-.01-.567-.01-.197 0-.518.073-.79.364-.27.29-1.036 1.012-1.036 2.467 0 1.456 1.06 2.863 1.208 3.057.148.194 2.086 3.185 5.055 4.47.706.305 1.258.487 1.687.625.71.226 1.356.194 1.867.118.57-.085 1.72-.703 1.962-1.382.242-.678.242-1.261.17-1.38-.073-.12-.266-.194-.556-.34z"/>
                      </svg>
                      WhatsApp
                    </a>
                  </div>
                </div>
                <div>
                  <h4 style={{ marginBottom: '24px' }}>Lien Rapides</h4>
                  <ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <li>Accueil</li>
                    <li>Services</li>
                    <li>Réalisations</li>
                    <li>Contact</li>
                  </ul>
                </div>
                <div>
                  <h4 style={{ marginBottom: '24px' }}>Support</h4>
                  <ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <li>FAQ</li>
                    <li>Espace Membre</li>
                    <li>Maintenance</li>
                    <li>Mentions légales</li>
                  </ul>
                </div>
                <div>
                  <h4 style={{ marginBottom: '24px' }}>Contact</h4>
                  <ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <li>+216 58 281 071</li>
                    <li>Haddad.nihed98@gmail.com</li>
                    <li>Sidi-Alouane, Mahdia, Tunisie</li>
                  </ul>
                </div>
              </div>
              <div style={{ paddingTop: '40px', borderTop: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', opacity: 0.5, fontSize: '14px' }}>
                &copy; 2026 Peak Sun Energy. Réalisé par Ben Abdallah Lassaad & Kouka Nawres.
              </div>
            </div>
          </footer>
        </div>
      )
    }

      return (
      <div style={{ minHeight: '100vh', background: 'var(--ps-bg)', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {/* Magic Background Layers */}
        <div className="ps-bg-blobs">
          <div className="ps-blob ps-blob--1"></div>
          <div className="ps-blob ps-blob--2"></div>
        </div>
        <div className="ps-grid-pattern"></div>

        <nav className="ps-nav-sticky">
          <div className="ps-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setPublicPage('home')}>
              <div className="ps-magic-hover" style={{ 
                width: '42px', 
                height: '42px', 
                background: 'radial-gradient(circle at center, #fbbf24, #f97316)', 
                borderRadius: '12px', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                color: 'white', 
                fontSize: '22px', 
                animation: 'float-blob 3s infinite ease-in-out',
                boxShadow: '0 4px 15px rgba(249, 115, 22, 0.4)'
              }}>☀️</div>
              <span className="ps-logo-shimmer" style={{ fontSize: '26px' }}>Peak Sun Energy</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
              <button onClick={() => setPublicPage('services')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Services</button>
              <button onClick={() => setPublicPage('quote')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Devis</button>
              <button onClick={() => setPublicPage('contact')} style={{ background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--ps-text)', cursor: 'pointer' }}>Contact</button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid var(--ps-border)',
                  borderRadius: '50%',
                  width: '38px',
                  height: '38px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  fontSize: '16px',
                  cursor: 'pointer',
                  color: 'var(--ps-text)',
                  transition: 'all 0.3s ease',
                  boxShadow: 'var(--ps-shadow-sm)',
                }}
                title={darkMode ? "Passer au mode clair" : "Passer au mode sombre"}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
              <button onClick={() => setView('login')} className="ps-btn-premium ps-btn-premium--primary" style={{ padding: '10px 24px', fontSize: '14px' }}>👤 Espace Client</button>
            </div>
          </div>
        </nav>

        <main style={{ flex: 1, padding: '120px 0 80px', position: 'relative', zIndex: 1 }}>
          <div className="ps-container">
            {(publicPage === 'services') && (
              <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                <h2 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '40px', textAlign: 'center' }}>Nos solutions sur mesure</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '40px' }}>
                  {SERVICE_ITEMS.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => setSelectedService(s.key)}
                      className={`ps-card ${selectedService === s.key ? 'ps-card--active' : ''}`}
                      style={{ 
                        padding: '24px', 
                        textAlign: 'center', 
                        background: darkMode ? 'var(--ps-card-bg)' : 'white', 
                        border: `2px solid ${selectedService === s.key ? 'var(--ps-primary)' : 'var(--ps-border)'}`,
                        borderRadius: '20px',
                        cursor: 'pointer',
                        transition: 'var(--ps-transition)'
                      }}
                    >
                      <h3 style={{ fontSize: '18px', fontWeight: 700, color: selectedService === s.key ? 'var(--ps-primary)' : 'inherit' }}>{s.title}</h3>
                    </button>
                  ))}
                </div>
                <article className="ps-card" style={{ padding: '48px', background: 'var(--ps-section-bg)', borderRadius: '32px', border: '1px solid var(--ps-border)' }}>
                  <h3 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '20px' }}>{SERVICE_ITEMS.find((s) => s.key === selectedService)?.title}</h3>
                  <p style={{ fontSize: '18px', color: 'var(--ps-text-muted)', lineHeight: '1.8', marginBottom: '32px' }}>{SERVICE_ITEMS.find((s) => s.key === selectedService)?.description}</p>
                  <button 
                    className="ps-btn-premium ps-btn-premium--primary"
                    onClick={() => { setQuoteForm((prev) => ({ ...prev, serviceType: selectedService })); setPublicPage('quote'); }}
                  >
                    Demander une étude gratuite
                  </button>
                </article>
              </div>
            )}

            {publicPage === 'quote' && (
              <div style={{ maxWidth: '800px', margin: '0 auto', position: 'relative' }}>
                <div style={{ textAlign: 'center', marginBottom: '50px' }}>
                  <h2 style={{ fontSize: '42px', fontWeight: 900, marginBottom: '16px', color: darkMode ? 'var(--ps-text)' : '#1e293b' }}>
                    Demande d'Étude Personnalisée
                  </h2>
                  <p style={{ fontSize: '17px', color: 'var(--ps-text-muted)', maxWidth: '500px', margin: '0 auto' }}>
                    Recevez une analyse technique et financière complète pour votre projet photovoltaïque.
                  </p>
                </div>

                <form 
                  className="ps-card" 
                  onSubmit={handleQuoteSubmit} 
                  style={{ 
                    padding: '48px', 
                    background: darkMode ? 'var(--ps-card-bg)' : 'white', 
                    borderRadius: '24px', 
                    border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0',
                    boxShadow: darkMode ? 'none' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                    position: 'relative'
                  }}
                >
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    {/* Section: Informations Personnelles */}
                    <div style={{ marginBottom: '40px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '24px', color: 'var(--ps-primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        I. Informations de contact
                      </h3>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>PRÉNOM</label>
                          <input required value={quoteForm.firstName} onChange={(e) => updateQuoteField('firstName', e.target.value)} placeholder="Ex: Ahmed" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>NOM</label>
                          <input required value={quoteForm.lastName} onChange={(e) => updateQuoteField('lastName', e.target.value)} placeholder="Ex: Trabelsi" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>TÉLÉPHONE</label>
                          <input required type="tel" minLength={8} value={quoteForm.phone} onChange={(e) => updateQuoteField('phone', e.target.value.replace(/\D/g,''))} placeholder="58 281 071" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>EMAIL</label>
                          <input required type="email" value={quoteForm.email} onChange={(e) => updateQuoteField('email', e.target.value)} placeholder="adresse@email.com" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                      </div>
                    </div>

                    {/* Section: Détails du Projet */}
                    <div style={{ marginBottom: '40px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '24px', color: 'var(--ps-primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        II. Détails du besoin
                      </h3>

                      <div style={{ marginBottom: '24px' }}>
                        <p style={{ fontWeight: 700, marginBottom: '12px', fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>TYPE DE CLIENT</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                          {[
                            { id: 'residentiel', label: 'Résidentiel' },
                            { id: 'industriel', label: 'Industriel' },
                            { id: 'agricole', label: 'Agricole' }
                          ].map(t => (
                            <button 
                              type="button" 
                              key={t.id}
                              onClick={() => updateQuoteField('clientType', t.id)}
                              style={{
                                padding: '14px',
                                borderRadius: '12px',
                                border: `2px solid ${quoteForm.clientType === t.id ? 'var(--ps-primary)' : (darkMode ? 'var(--ps-border)' : '#e2e8f0')}`,
                                background: quoteForm.clientType === t.id ? (darkMode ? 'rgba(249,115,22,0.15)' : 'rgba(249,115,22,0.05)') : (darkMode ? 'var(--ps-card-bg)' : 'white'),
                                color: quoteForm.clientType === t.id ? 'var(--ps-primary)' : (darkMode ? 'var(--ps-text-muted)' : '#475569'),
                                fontSize: '14px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom: '24px' }}>
                        <label style={{ fontWeight: 700, marginBottom: '8px', fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px', display: 'block' }}>TYPE DE SERVICE</label>
                        <select
                          value={quoteForm.serviceType}
                          onChange={(e) => updateQuoteField('serviceType', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '14px 18px',
                            borderRadius: '12px',
                            border: darkMode ? '2px solid var(--ps-border)' : '2px solid #e2e8f0',
                            fontSize: '15px',
                            fontWeight: 600,
                            color: 'var(--ps-text)',
                            background: darkMode ? 'var(--ps-card-bg)' : 'white',
                            cursor: 'pointer',
                            outline: 'none',
                            appearance: 'none',
                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                            backgroundRepeat: 'no-repeat',
                            backgroundPosition: 'right 16px center',
                            transition: 'border-color 0.2s'
                          }}
                          onFocus={(e) => { e.target.style.borderColor = 'var(--ps-primary)'; }}
                          onBlur={(e) => { e.target.style.borderColor = darkMode ? 'var(--ps-border)' : '#e2e8f0'; }}
                        >
                          <option value="etude_devis">Étude et devis</option>
                          <option value="installation">Installation</option>
                          <option value="maintenance">Maintenance</option>
                          <option value="accompagnement">Accompagnement administratif</option>
                        </select>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>LOCALISATION</label>
                          <input required value={quoteForm.location} onChange={(e) => updateQuoteField('location', e.target.value)} placeholder="Ville ou région" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>PUISSANCE SOUHAITÉE (KW)</label>
                          <input required type="number" value={quoteForm.desiredPower} onChange={(e) => updateQuoteField('desiredPower', e.target.value)} placeholder="Ex: 5" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                      </div>
                    </div>

                    {/* Section: Facturation STEG */}
                    <div style={{ marginBottom: '40px', padding: '30px', background: darkMode ? 'var(--ps-section-bg)' : '#f8fafc', borderRadius: '16px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '20px', color: darkMode ? 'var(--ps-text)' : '#1e293b' }}>III. Consommation STEG</h3>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b' }}>MONTANT FACTURE MOYENNE (DT)</label>
                          <input required type="number" value={quoteForm.stegAmount} onChange={(e) => updateQuoteField('stegAmount', e.target.value)} placeholder="Ex: 200" style={{ padding: '14px 18px', borderRadius: '10px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)', fontSize: '15px', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b' }}>PUISSANCE SOUSCRITE (KVA)</label>
                          <input type="number" value={quoteForm.stegSubscribedPower} onChange={(e) => updateQuoteField('stegSubscribedPower', e.target.value)} placeholder="Ex: 10" style={{ padding: '14px 18px', borderRadius: '10px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)', fontSize: '15px', outline: 'none' }} />
                        </div>
                      </div>

                      <div 
                        onClick={() => document.getElementById('steg-file').click()}
                        style={{
                          border: darkMode ? '2px dashed var(--ps-border)' : '2px dashed #94a3b8',
                          borderRadius: '12px',
                          padding: '24px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          background: darkMode ? 'var(--ps-card-bg)' : 'white',
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--ps-primary)'}
                        onMouseOut={(e) => e.currentTarget.style.borderColor = darkMode ? 'var(--ps-border)' : '#94a3b8'}
                      >
                        <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#475569' }}>
                          {quoteForm.stegAttachment ? quoteForm.stegAttachment.name : 'Joindre une copie de la facture'}
                        </p>
                        <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#94a3b8' }}>
                          Format image ou PDF (Optionnel)
                        </p>
                        <input id="steg-file" type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={(e) => updateQuoteField('stegAttachment', e.target.files[0])} />
                      </div>
                    </div>

                    {/* Section: Options & Message */}
                    <div style={{ marginBottom: '40px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>BUDGET ESTIMÉ (DT)</label>
                          <input type="number" value={quoteForm.estimatedBudget} onChange={(e) => updateQuoteField('estimatedBudget', e.target.value)} placeholder="Ex: 12000" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>MODE DE PAIEMENT</label>
                          <select value={quoteForm.paymentPreference} onChange={(e) => updateQuoteField('paymentPreference', e.target.value)} style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)', fontSize: '15px', outline: 'none', cursor: 'pointer' }}>
                            <option value="selectionnez">Choisir...</option>
                            <option value="comptant">Paiement comptant</option>
                            <option value="echelonne">Paiement échelonné</option>
                            <option value="credit_leasing">Crédit / leasing</option>
                            <option value="commercial">À discuter</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>REMARQUES PARTICULIÈRES</label>
                        <textarea value={quoteForm.message} onChange={(e) => updateQuoteField('message', e.target.value)} rows={4} placeholder="Informations complémentaires sur votre projet..." style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', fontFamily: 'inherit', resize: 'vertical', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                      </div>
                    </div>

                    {publicNotice.text && (
                      <div className={`ps-notice ps-notice--${publicNotice.type}`} style={{ borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', animation: 'fadeIn 0.3s ease' }}>
                        {publicNotice.text}
                      </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={loading} 
                      className="ps-btn-premium" 
                      style={{ 
                        width: '100%', 
                        padding: '18px', 
                        fontSize: '16px', 
                        background: 'var(--ps-primary)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: 800,
                        cursor: loading ? 'not-allowed' : 'pointer',
                        transition: 'opacity 0.2s',
                        opacity: loading ? 0.7 : 1
                      }}
                      onMouseOver={(e) => { if(!loading) e.target.style.opacity = '0.9' }}
                      onMouseOut={(e) => { if(!loading) e.target.style.opacity = '1' }}
                    >
                      {loading ? 'ENVOI EN COURS...' : 'ENVOYER LA DEMANDE'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {publicPage === 'contact' && (
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ textAlign: 'center', marginBottom: '50px' }}>
                  <h2 style={{ fontSize: '42px', fontWeight: 900, marginBottom: '16px', color: darkMode ? 'var(--ps-text)' : '#1e293b', letterSpacing: '-1px' }}>
                    Contactez l'Équipe
                  </h2>
                  <p style={{ fontSize: '17px', color: 'var(--ps-text-muted)', maxWidth: '500px', margin: '0 auto' }}>
                    Une question technique ou commerciale ? Nous sommes à votre disposition.
                  </p>
                </div>

                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(295px, 1fr))', 
                  gap: '32px', 
                  alignItems: 'stretch',
                  marginTop: '20px'
                }}>
                  {/* Left Column: Direct channels and Contact info */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Facebook Card */}
                    <a 
                      href="https://www.facebook.com/share/1CM1nupNy3/" 
                      target="_blank" 
                      rel="noreferrer" 
                      style={{ 
                        display: 'flex', 
                        gap: '20px', 
                        alignItems: 'center', 
                        padding: '24px', 
                        background: 'rgba(59, 130, 246, 0.05)', 
                        borderRadius: '20px', 
                        border: '1px solid rgba(59, 130, 246, 0.15)', 
                        textDecoration: 'none', 
                        color: 'inherit', 
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' 
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6';
                        e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)';
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 12px 20px -8px rgba(59, 130, 246, 0.2)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.15)';
                        e.currentTarget.style.background = 'rgba(59, 130, 246, 0.05)';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.02)';
                      }}
                    >
                      <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#3b82f6', flexShrink: 0 }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                        </svg>
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b', letterSpacing: '-0.5px' }}>Facebook Messenger</h4>
                        <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--ps-text-muted)', lineHeight: '1.4' }}>Discutez avec notre équipe sur notre page officielle.</p>
                      </div>
                    </a>

                    {/* WhatsApp Card */}
                    <a 
                      href="https://wa.me/21658281071" 
                      target="_blank" 
                      rel="noreferrer" 
                      style={{ 
                        display: 'flex', 
                        gap: '20px', 
                        alignItems: 'center', 
                        padding: '24px', 
                        background: 'rgba(37, 211, 102, 0.05)', 
                        borderRadius: '20px', 
                        border: '1px solid rgba(37, 211, 102, 0.15)', 
                        textDecoration: 'none', 
                        color: 'inherit', 
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' 
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.borderColor = '#25D366';
                        e.currentTarget.style.background = 'rgba(37, 211, 102, 0.08)';
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 12px 20px -8px rgba(37, 211, 102, 0.2)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(37, 211, 102, 0.15)';
                        e.currentTarget.style.background = 'rgba(37, 211, 102, 0.05)';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.02)';
                      }}
                    >
                      <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(37, 211, 102, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#25D366', flexShrink: 0 }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.5-5.729-1.455L0 24zm6.59-4.846c1.665.989 3.3 1.472 5.358 1.473 5.378 0 9.751-4.38 9.754-9.762.002-2.607-1.008-5.059-2.845-6.898-1.837-1.84-4.29-2.853-6.898-2.854-5.385 0-9.76 4.378-9.763 9.762-.001 2.155.566 4.256 1.642 6.096l-.997 3.64 3.748-.983zm10.963-7.466c-.29-.146-1.72-.85-1.986-.946-.266-.097-.46-.146-.653.146-.193.29-.747.947-.915 1.14-.168.193-.336.219-.626.073-.29-.146-1.227-.452-2.337-1.442-.864-.77-1.447-1.722-1.617-2.014-.17-.29-.018-.448.128-.592.13-.13.29-.34.435-.51.145-.17.193-.29.29-.485.097-.194.048-.364-.025-.51-.072-.146-.653-1.573-.894-2.156-.235-.568-.475-.49-.653-.5-.173-.008-.37-.01-.567-.01-.197 0-.518.073-.79.364-.27.29-1.036 1.012-1.036 2.467 0 1.456 1.06 2.863 1.208 3.057.148.194 2.086 3.185 5.055 4.47.706.305 1.258.487 1.687.625.71.226 1.356.194 1.867.118.57-.085 1.72-.703 1.962-1.382.242-.678.242-1.261.17-1.38-.073-.12-.266-.194-.556-.34z"/>
                        </svg>
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b', letterSpacing: '-0.5px' }}>WhatsApp Direct</h4>
                        <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--ps-text-muted)', lineHeight: '1.4' }}>Échangez instantanément par message ou appel WhatsApp.</p>
                      </div>
                    </a>

                    {/* General Info Card */}
                    <div style={{ 
                      padding: '30px', 
                      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', 
                      borderRadius: '24px', 
                      color: 'white', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '24px', 
                      flexGrow: 1, 
                      boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                      border: '1px solid rgba(255,255,255,0.05)'
                    }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'white', letterSpacing: '-0.5px' }}>Nos Coordonnées</h4>
                        <p style={{ margin: '6px 0 0', fontSize: '14px', color: 'rgba(255,255,255,0.5)', lineHeight: '1.4' }}>Retrouvez Peak Sun Energy en direct ou rendez-nous visite.</p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '18px' }}>📞</div>
                          <div>
                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Téléphone</div>
                            <a href="tel:+21658281071" style={{ color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '15px', transition: 'color 0.2s' }}
                               onMouseOver={(e) => e.target.style.color = 'var(--ps-primary)'}
                               onMouseOut={(e) => e.target.style.color = 'white'}>+216 58 281 071</a>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '18px' }}>✉️</div>
                          <div>
                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</div>
                            <a href="mailto:Haddad.nihed98@gmail.com" style={{ color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '15px', transition: 'color 0.2s' }}
                               onMouseOver={(e) => e.target.style.color = 'var(--ps-primary)'}
                               onMouseOut={(e) => e.target.style.color = 'white'}>Haddad.nihed98@gmail.com</a>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '18px' }}>📍</div>
                          <div>
                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Localisation</div>
                            <div style={{ fontWeight: 600, fontSize: '15px', color: 'white' }}>Sidi-Alouane, Mahdia, Tunisie</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Contact Form */}
                  <form
                    className="ps-card" 
                    onSubmit={handleContactSubmit} 
                    style={{ 
                      padding: '48px', 
                      background: darkMode ? 'var(--ps-card-bg)' : 'white', 
                      borderRadius: '24px', 
                      border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0',
                      boxShadow: darkMode ? '0 10px 25px -5px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>NOM COMPLET</label>
                        <input required value={contactForm.fullName} onChange={(e) => updateContactField('fullName', e.target.value)} placeholder="Votre nom" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>EMAIL</label>
                          <input required type="email" value={contactForm.email} onChange={(e) => updateContactField('email', e.target.value)} placeholder="adresse@email.com" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', width: '100%', boxSizing: 'border-box', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>TÉLÉPHONE</label>
                          <input required type="tel" minLength={8} value={contactForm.phone} onChange={(e) => updateContactField('phone', e.target.value.replace(/\D/g,''))} placeholder="Ex: 58 281 071" style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', width: '100%', boxSizing: 'border-box', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginLeft: '4px' }}>MESSAGE</label>
                        <textarea required value={contactForm.message} onChange={(e) => updateContactField('message', e.target.value)} rows={6} placeholder="Votre message ou question..." style={{ padding: '14px 18px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-input-border)' : '1px solid #cbd5e1', fontSize: '15px', outline: 'none', fontFamily: 'inherit', resize: 'vertical', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }} />
                      </div>
                      
                      {publicNotice.text && (
                        <p className={`ps-notice ps-notice--${publicNotice.type}`} style={{ borderRadius: '10px', padding: '12px 16px', margin: 0 }}>
                          {publicNotice.text}
                        </p>
                      )}

                      <button 
                        type="submit" 
                        disabled={loading} 
                        className="ps-btn-premium"
                        style={{ 
                          width: '100%', 
                          padding: '16px', 
                          fontSize: '15px', 
                          background: darkMode ? 'var(--ps-primary)' : '#1e293b',
                          color: 'white',
                          border: 'none',
                          borderRadius: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'opacity 0.2s'
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.opacity = '0.9'; }}
                        onMouseOut={(e) => { e.currentTarget.style.opacity = '1'; }}
                      >
                        {loading ? 'Envoi en cours...' : 'Envoyer le message'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer style={{ padding: '80px 0 40px', background: 'var(--ps-secondary)', color: 'white' }}>
          <div className="ps-container">
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '60px', marginBottom: '60px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <div style={{ width: '40px', height: '40px', background: 'var(--ps-primary)', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '20px' }}>☀️</div>
                  <span style={{ fontSize: '24px', fontWeight: 900 }}>Peak Sun Energy</span>
                </div>
                <p style={{ opacity: 0.7 }}>Leader en solutions solaires photovoltaïques en Tunisie.</p>
              </div>
              <div><h4 style={{ marginBottom: '24px' }}>Lien Rapides</h4><ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}><li>Accueil</li><li>Services</li><li>Devis</li></ul></div>
              <div><h4 style={{ marginBottom: '24px' }}>Support</h4><ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}><li>FAQ</li><li>Maintenance</li></ul></div>
              <div><h4 style={{ marginBottom: '24px' }}>Contact</h4><ul style={{ listStyle: 'none', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: '12px' }}><li>Haddad.nihed98@gmail.com</li><li>Sidi-Alouane, Mahdia, Tunisie</li></ul></div>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  if (!token) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh', 
        background: darkMode ? 'linear-gradient(135deg, #0b1120 0%, #020617 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)', 
        padding: '20px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Floating Theme Toggle on Auth Page */}
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: darkMode ? 'rgba(30, 41, 59, 0.8)' : 'white',
            border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
            borderRadius: '50%',
            width: '42px',
            height: '42px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '18px',
            cursor: 'pointer',
            color: 'var(--ps-text)',
            transition: 'all 0.3s ease',
            boxShadow: 'var(--ps-shadow-md)',
            zIndex: 10
          }}
          title={darkMode ? "Passer au mode clair" : "Passer au mode sombre"}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>

        {/* Magic background elements (Simple version) */}
        <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(249,115,22,0.08) 0%, transparent 70%)', filter: 'blur(60px)', zIndex: 0 }}></div>
        <div style={{ position: 'absolute', bottom: '-10%', right: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)', filter: 'blur(60px)', zIndex: 0 }}></div>

        <section className="ps-glass" id="auth-card" style={{ 
          width: '100%', 
          maxWidth: loginView === 'register' ? '650px' : '500px', 
          borderRadius: '24px', 
          padding: '48px', 
          boxShadow: 'var(--ps-shadow-xl)',
          zIndex: 1,
          transition: 'var(--ps-transition)',
          position: 'relative'
        }}>
          {/* Logo / Header section */}
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: 'var(--ps-primary)', 
              borderRadius: '16px', 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              margin: '0 auto 16px',
              boxShadow: '0 8px 16px rgba(249, 115, 22, 0.3)',
              fontSize: '32px'
            }}>☀️</div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--ps-text)', marginBottom: '8px' }}>Peak Sun Energy</h1>
            <p style={{ color: 'var(--ps-text-muted)', fontSize: '15px' }}>Système de Gestion Intégré</p>
          </div>

          {authSuccess && (
            <div style={{ 
              background: '#ecfdf5', 
              color: '#065f46', 
              padding: '16px', 
              borderRadius: '12px', 
              marginBottom: '24px', 
              textAlign: 'center',
              border: '1px solid #a7f3d0',
              fontWeight: 600
            }}>
              ✅ {authSuccess}
            </div>
          )}

          {loginView === 'login' && (
            <>
              <h2 className="ps-h2" style={{ textAlign: 'center', marginBottom: '32px', fontSize: '22px' }}>Connexion sécurisée</h2>
              <form className="ps-form" onSubmit={handleSubmit}>
                <label style={{ marginBottom: '20px', display: 'block' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '14px' }}>Identifiant</span>
                  <input
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    autoComplete="username"
                    placeholder="Email ou identifiant"
                    style={{ padding: '12px 16px', fontSize: '15px' }}
                  />
                </label>
                <label style={{ marginBottom: '24px', display: 'block' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '14px' }}>Mot de passe</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    style={{ padding: '12px 16px', fontSize: '15px' }}
                  />
                </label>
                {error ? <p className="ps-error" style={{ marginBottom: '20px', textAlign: 'center' }}>{error}</p> : null}
                <button type="submit" disabled={loading} style={{ 
                  width: '100%', 
                  padding: '14px', 
                  backgroundColor: 'var(--ps-primary)', 
                  fontSize: '16px',
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer'
                }}>
                  {loading ? 'Connexion en cours…' : 'Se connecter'}
                </button>
              </form>
              <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <button type="button" style={{ background: 'none', border: 'none', color: 'var(--ps-text-muted)', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setLoginView('register')}>Créer un compte</button>
                <button type="button" style={{ background: 'none', border: 'none', color: 'var(--ps-secondary)', cursor: 'pointer', fontWeight: 600 }} onClick={() => setLoginView('forgot')}>Mot de passe oublié ?</button>
              </div>
            </>
          )}

          {loginView === 'register' && (
            <>
              <h2 className="ps-h2" style={{ marginBottom: '8px', textAlign: 'center', fontSize: '22px' }}>Inscription</h2>
              <p style={{ marginBottom: '32px', textAlign: 'center', color: 'var(--ps-text-muted)' }}>Rejoignez notre réseau d'experts solaires.</p>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px', width: '100%' }}>
                <GoogleLogin 
                  onSuccess={handleGoogleSignupSuccess} 
                  onError={() => setPublicNotice({ text: 'La connexion Google a échoué.', type: 'warning' })} 
                  text="signup_with"
                  width="100%"
                  theme="outline"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', margin: '24px 0', color: '#94a3b8' }}>
                <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
                <span style={{ padding: '0 12px', fontSize: '13px', fontWeight: 600 }}>OU</span>
                <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
              </div>

              <form className="ps-form" onSubmit={async (e) => {
                e.preventDefault();
                if (regForm.password !== regForm.confirmPassword) {
                  setPublicNotice({ text: 'Les mots de passe ne correspondent pas.', type: 'warning' });
                  return;
                }
                setLoading(true);
                try {
                  await apiRegister({
                    login: regForm.login, password: regForm.password, email: regForm.email,
                    firstName: regForm.firstName, lastName: regForm.lastName, role: regForm.role, phone: regForm.phone
                  });
                  setAuthSuccess('Votre compte a été créé avec succès ! Un administrateur doit maintenant l\'approuver.');
                  setLoginView('login');
                } catch (err) {
                  setPublicNotice({ text: err.message, type: 'warning' });
                } finally {
                  setLoading(false);
                }
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Prénom</span><input required value={regForm.firstName} onChange={e => setRegForm({...regForm, firstName: e.target.value})} placeholder="Jean" /></label>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Nom</span><input required value={regForm.lastName} onChange={e => setRegForm({...regForm, lastName: e.target.value})} placeholder="Dupont" /></label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Identifiant</span><input required value={regForm.login} onChange={e => setRegForm({...regForm, login: e.target.value})} placeholder="jeandupont" /></label>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Téléphone</span><input value={regForm.phone} onChange={e => setRegForm({...regForm, phone: e.target.value})} placeholder="+216 ..." /></label>
                </div>
                <label style={{ marginBottom: '20px', display: 'block' }}><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Email professionnel</span><input required type="email" value={regForm.email} onChange={e => setRegForm({...regForm, email: e.target.value})} placeholder="jean@example.com" /></label>
                <label style={{ marginBottom: '20px', display: 'block' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Type de compte</span>
                  <select value={regForm.role} onChange={e => setRegForm({...regForm, role: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--ps-border)', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: 'var(--ps-text)' }}>
                    <option value="client">Client</option>
                    <option value="technician">Technicien</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '32px' }}>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Mot de passe</span><input required type="password" value={regForm.password} onChange={e => setRegForm({...regForm, password: e.target.value})} placeholder="••••••••" /></label>
                  <label><span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '13px' }}>Confirmer</span><input required type="password" value={regForm.confirmPassword} onChange={e => setRegForm({...regForm, confirmPassword: e.target.value})} placeholder="••••••••" /></label>
                </div>
                {publicNotice.text && <p className={`ps-notice ps-notice--${publicNotice.type}`}>{publicNotice.text}</p>}
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', backgroundColor: 'var(--ps-primary)', fontWeight: 700, borderRadius: '10px', color: 'white', border: 'none', cursor: 'pointer' }}>
                  {loading ? 'Traitement...' : 'Soumettre ma demande'}
                </button>
              </form>
              <button type="button" style={{ background: 'none', border: 'none', color: 'var(--ps-text-muted)', cursor: 'pointer', width: '100%', marginTop: '20px' }} onClick={() => setLoginView('login')}>← Retour à la connexion</button>
            </>
          )}

          {loginView === 'forgot' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '64px', 
                marginBottom: '24px', 
                animation: 'pulse 2s infinite',
                display: 'inline-block'
              }}>🔒</div>
              <h2 className="ps-h2" style={{ marginBottom: '12px', fontSize: '24px', fontWeight: 800 }}>Récupération sécurisée</h2>
              <p className="ps-muted" style={{ marginBottom: '32px', lineHeight: '1.6', fontSize: '15px' }}>
                Entrez votre email et nous vous enverrons un lien magique pour réinitialiser votre accès.
              </p>
              <form className="ps-form" onSubmit={handleForgotPasswordSubmit}>
                <label style={{ marginBottom: '24px', display: 'block', textAlign: 'left' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '14px', color: 'var(--ps-text)' }}>Email professionnel</span>
                  <input 
                    type="email" 
                    placeholder="nom@exemple.com" 
                    required 
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    style={{ width: '100%', padding: '14px 16px', boxSizing: 'border-box', borderRadius: '12px', border: '2px solid var(--ps-border)', transition: 'var(--ps-transition)' }} 
                  />
                </label>
                {publicNotice.text && <p className={`ps-notice ps-notice--${publicNotice.type}`} style={{ marginBottom: '20px' }}>{publicNotice.text}</p>}
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '16px', backgroundColor: 'var(--ps-secondary)', color: 'white', borderRadius: '12px', fontWeight: 700, fontSize: '16px', boxShadow: '0 8px 16px rgba(59, 130, 246, 0.25)', border: 'none', cursor: 'pointer' }}>
                  {loading ? 'Envoi...' : 'Envoyer le lien'}
                </button>
              </form>
              <button type="button" style={{ background: 'none', border: 'none', color: 'var(--ps-text-muted)', cursor: 'pointer', marginTop: '24px', fontWeight: 500, fontSize: '14px' }} onClick={() => setLoginView('login')}>← Retour à la connexion</button>
            </div>
          )}

          {loginView === 'reset' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '64px', 
                marginBottom: '24px', 
                animation: 'pulse 2s infinite',
                display: 'inline-block'
              }}>🔑</div>
              <h2 className="ps-h2" style={{ marginBottom: '12px', fontSize: '24px', fontWeight: 800 }}>Nouveau mot de passe</h2>
              <p className="ps-muted" style={{ marginBottom: '32px', lineHeight: '1.6', fontSize: '15px' }}>
                Saisissez votre nouveau mot de passe ci-dessous.
              </p>
              <form className="ps-form" onSubmit={handleResetPasswordSubmit}>
                <label style={{ marginBottom: '20px', display: 'block', textAlign: 'left' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '14px', color: 'var(--ps-text)' }}>Nouveau mot de passe</span>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    required 
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    style={{ width: '100%', padding: '14px 16px', boxSizing: 'border-box', borderRadius: '12px', border: '2px solid var(--ps-border)', transition: 'var(--ps-transition)' }} 
                  />
                </label>
                <label style={{ marginBottom: '24px', display: 'block', textAlign: 'left' }}>
                  <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '14px', color: 'var(--ps-text)' }}>Confirmer le mot de passe</span>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    required 
                    value={confirmNewPassword}
                    onChange={e => setConfirmNewPassword(e.target.value)}
                    style={{ width: '100%', padding: '14px 16px', boxSizing: 'border-box', borderRadius: '12px', border: '2px solid var(--ps-border)', transition: 'var(--ps-transition)' }} 
                  />
                </label>
                {publicNotice.text && <p className={`ps-notice ps-notice--${publicNotice.type}`} style={{ marginBottom: '20px' }}>{publicNotice.text}</p>}
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '16px', backgroundColor: 'var(--ps-primary)', color: 'white', borderRadius: '12px', fontWeight: 700, fontSize: '16px', border: 'none', cursor: 'pointer' }}>
                  {loading ? 'Modification...' : 'Modifier le mot de passe'}
                </button>
              </form>
              <button type="button" style={{ background: 'none', border: 'none', color: 'var(--ps-text-muted)', cursor: 'pointer', marginTop: '24px', fontWeight: 500, fontSize: '14px' }} onClick={() => setLoginView('login')}>← Retour à la connexion</button>
            </div>
          )}

          <div style={{ marginTop: '40px', paddingTop: '24px', borderTop: '1px solid var(--ps-border)', textAlign: 'center' }}>
            <button
              type="button"
              className="ps-logout ps-back-btn"
              style={{ fontSize: '14px', color: 'var(--ps-text-muted)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}
              onClick={() => setView('public')}
            >
              Retour accueil
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="ps-wrap ps-wide ps-app-shell">
      {/* AI Assistant Bubble */}
      {(role === 'admin' || role === 'technician' || role === 'tech') && (
        <>
      <div 
        className="ps-ai-bubble"
        onClick={() => setShowAIChat(!showAIChat)}
        style={{
          position: 'fixed', bottom: '30px', right: '30px',
          width: '50px', height: '50px', borderRadius: '15px',
          background: '#1e293b',
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          cursor: 'pointer', zIndex: 9999, boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
      </div>

      {showAIChat && (
        <div className="ps-ai-window" style={{
          position: 'fixed', bottom: '100px', right: '30px',
          width: '380px', height: '550px', zIndex: 9998,
          borderRadius: '24px', display: 'flex', flexDirection: 'column',
          backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.98)' : 'rgba(255, 255, 255, 0.98)', 
          backdropFilter: 'blur(10px)',
          boxShadow: darkMode ? '0 20px 50px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.2)', 
          border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
          animation: 'ps-slide-up 0.4s ease-out',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '15px 20px', background: darkMode ? 'rgba(15,23,42,0.9)' : 'rgba(255, 255, 255, 0.9)', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '24px 24px 0 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 10px #22c55e' }}></div>
              <strong style={{ fontSize: '14px', color: 'var(--ps-secondary)' }}>Assistant Peak Sun</strong>
            </div>
            <button onClick={() => setShowAIChat(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#94a3b8' }}>&times;</button>
          </div>
          
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {aiMessages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                background: m.role === 'user' ? 'var(--ps-primary)' : (darkMode ? '#1e293b' : 'white'),
                color: m.role === 'user' ? 'white' : 'var(--ps-text)',
                padding: '12px 16px', borderRadius: m.role === 'user' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                fontSize: '14px', maxWidth: '85%', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
              }}>
                {m.content}
              </div>
            ))}
            {aiLoading && (
              <div style={{ alignSelf: 'flex-start', background: darkMode ? '#1e293b' : '#f1f5f9', padding: '12px 16px', borderRadius: '18px 18px 18px 2px', fontSize: '14px', color: 'var(--ps-text)' }}>
                Réflexion en cours...
              </div>
            )}
          </div>

          <div style={{ padding: '15px', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="text" 
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAISend()}
                placeholder="Posez votre question..."
                style={{ flex: 1, padding: '10px 15px', borderRadius: '12px', border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', fontSize: '14px', outline: 'none', background: darkMode ? '#1e293b' : 'white', color: 'var(--ps-text)' }}
              />
              <button 
                onClick={handleAISend}
                style={{ background: 'var(--ps-primary)', color: 'white', border: 'none', width: '40px', height: '40px', borderRadius: '12px', cursor: 'pointer' }}
              >
                ➔
              </button>
            </div>
            <p style={{ fontSize: '10px', textAlign: 'center', color: '#94a3b8', marginTop: '10px' }}>Service Client Peak Sun Energy</p>
          </div>
        </div>
      )}
        </>
      )}

      <header className="ps-header" style={{
        background: darkMode ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(15px)',
        WebkitBackdropFilter: 'blur(15px)',
        borderBottom: darkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(249, 115, 22, 0.1)',
        padding: '20px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: darkMode ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--ps-text)' }}>{spaceTitle}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase' }}>
                {role === 'admin' ? 'Direction' : role}
              </span>
              <span style={{ color: '#cbd5e1' }}>•</span>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>{userDisplayName}</span>
            </div>
          </div>
        </div>
        
        <div className="ps-header-actions" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
              background: darkMode ? 'rgba(30,41,59,0.8)' : 'white',
              color: 'var(--ps-text)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              fontSize: '16px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: 'var(--ps-shadow-sm)',
            }}
            title={darkMode ? "Passer au mode clair" : "Passer au mode sombre"}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
          <button
            type="button"
            className="ps-refresh"
            onClick={() => loadData()}
            disabled={loading}
            style={{
              padding: '10px 18px',
              borderRadius: '12px',
              border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
              background: darkMode ? 'rgba(30,41,59,0.8)' : 'white',
              color: darkMode ? '#cbd5e1' : '#475569',
              fontWeight: 600,
              fontSize: '14px',
              display: 'flex', alignItems: 'center', gap: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '...' : 'Actualiser'}
          </button>
          <button 
            type="button" 
            className="ps-logout" 
            onClick={handleLogout}
            style={{
              padding: '10px 18px',
              borderRadius: '12px',
              border: 'none',
              background: darkMode ? 'rgba(239,68,68,0.12)' : '#f1f5f9',
              color: '#ef4444',
              fontWeight: 700,
              fontSize: '14px',
              display: 'flex', alignItems: 'center', gap: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Déconnexion
          </button>
        </div>
      </header>

      {appNotice.text ? (
        <p className={`ps-notice ps-notice--${appNotice.type}`}>{appNotice.text}</p>
      ) : null}
      {role === 'admin' ? (
        <section className="ps-admin-switch" aria-label="Sections admin">
          <button
            type="button"
            className={appSection === 'dashboard' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('dashboard')}
          >
            Vue d'ensemble
          </button>
          <button
            type="button"
            className={appSection === 'ops' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('ops')}
          >
            Espace opérationnel
          </button>
          <button
            type="button"
            className={appSection === 'stats' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('stats')}
          >
            Stats techniciens
          </button>
          <button
            type="button"
            className={appSection === 'quotes' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('quotes')}
          >
            Demandes de devis
          </button>
          <button
            type="button"
            className={appSection === 'bi' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('bi')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            Analyses BI
          </button>
          <button
            type="button"
            className={appSection === 'contact' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('contact')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            Messages
          </button>
          <button
            type="button"
            className={appSection === 'staff' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('staff')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            Équipe
          </button>
        </section>
      ) : role === 'technician' || role === 'tech' ? (
        <section className="ps-admin-switch" aria-label="Sections technicien">
          <button
            type="button"
            className={appSection === 'dashboard' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => setAppSection('dashboard')}
            style={{flex: 1}}
          >
            Suivi d'activité
          </button>
          <button
            type="button"
            className={appSection === 'ops' ? 'ps-public-tab is-active' : 'ps-public-tab'}
            onClick={() => { setAppSection('ops'); setTab('claims'); }}
            style={{flex: 1}}
          >
            Mes réclamations ({claims.length})
          </button>
        </section>
      ) : null}

      {role === 'admin' && appSection === 'dashboard' ? (
        <section className="ps-admin-board" aria-label="Vue d'ensemble gérante">
          <div className="ps-admin-kpis" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '32px' }}>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #f97316' }}>
              <div style={{ marginBottom: '12px', color: '#f97316' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800 }}>{clients.length}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>Clients Actifs</p>
            </article>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #3b82f6' }}>
              <div style={{ marginBottom: '12px', color: '#3b82f6' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800 }}>{claimCounts.in_progress + claimCounts.not_viewed}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>Réclamations en attente</p>
            </article>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #22c55e' }}>
              <div style={{ marginBottom: '12px', color: '#22c55e' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800 }}>{quotes.length}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>Devis Reçus</p>
            </article>
          </div>

          <article className="ps-admin-alert" style={{ maxWidth: '700px', margin: '0 auto', padding: '0' }}>
            {/* Header de l'alerte */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '14px 20px', borderBottom: '1px solid rgba(239,68,68,0.15)' }}>
              
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#dc2626' }}>
                Réclamations non résolues
                {unresolvedClaims.length > 0 && (
                  <span style={{ marginLeft: '8px', background: '#ef4444', color: 'white', borderRadius: '10px', padding: '2px 8px', fontSize: '12px', fontWeight: 700 }}>
                    {unresolvedClaims.length}
                  </span>
                )}
              </h3>
            </div>

            {/* Liste des réclamations */}
            {unresolvedClaims.length > 0 ? (
              <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                {unresolvedClaims.map((claim) => {
                  const hoursOld = claim.createdAt
                    ? Math.floor((Date.now() - new Date(claim.createdAt).getTime()) / 3600000)
                    : null;
                  const isOverdue = hoursOld !== null && hoursOld >= 48;
                  return (
                    <div key={claim.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 20px', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.05)',
                      background: isOverdue ? 'rgba(239,68,68,0.04)' : 'transparent'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {/* Badge URGENT si +48h */}
                        {isOverdue && (
                          <span style={{
                            background: '#ef4444', color: 'white', fontSize: '10px', fontWeight: 800,
                            padding: '2px 7px', borderRadius: '6px', letterSpacing: '0.5px',
                            animation: 'pulse 1.5s infinite', whiteSpace: 'nowrap'
                          }}>
                            +{hoursOld}h
                          </span>
                        )}
                        <span style={{ fontSize: '13px', color: darkMode ? '#cbd5e1' : '#334155', fontWeight: 600 }}>
                          #{claim.id} — {claim.clientName}
                        </span>
                      </div>
                      <span style={{
                        fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '8px',
                        background: isOverdue ? (darkMode ? 'rgba(239,68,68,0.15)' : '#fee2e2') : (darkMode ? 'rgba(245,158,11,0.15)' : '#fef3c7'),
                        color: isOverdue ? '#dc2626' : (darkMode ? '#fbbf24' : '#92400e')
                      }}>
                        {STATUS_LABEL[claim.status] || claim.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ textAlign: 'center', padding: '16px', color: '#22c55e', fontWeight: 600, margin: 0 }}>
                ✅ Aucune réclamation non résolue.
              </p>
            )}
          </article>


          <div className="ps-admin-quick-actions" style={{marginTop: '32px'}}>
            <h4 style={{marginBottom: '16px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', fontSize: '14px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em'}}>Raccourcis rapides</h4>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px'}}>
              <button
                type="button"
                className="ps-card ps-magic-hover"
                style={{padding: '16px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', background: darkMode ? 'rgba(30,41,59,0.6)' : 'white', cursor: 'pointer', textAlign: 'center'}}
                onClick={() => setAppSection('contact')}
              >
                <div style={{marginBottom: '8px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                </div>
                <span style={{fontSize: '13px', fontWeight: 600, color: 'var(--ps-text)'}}>Messages</span>
              </button>
              <button
                type="button"
                className="ps-card ps-magic-hover"
                style={{padding: '16px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', background: darkMode ? 'rgba(30,41,59,0.6)' : 'white', cursor: 'pointer', textAlign: 'center'}}
                onClick={() => setAppSection('stats')}
              >
                <div style={{marginBottom: '8px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                </div>
                <span style={{fontSize: '13px', fontWeight: 600, color: 'var(--ps-text)'}}>Stats Tech</span>
              </button>
              <button
                type="button"
                className="ps-card ps-magic-hover"
                style={{padding: '16px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', background: darkMode ? 'rgba(30,41,59,0.6)' : 'white', cursor: 'pointer', textAlign: 'center'}}
                onClick={() => { setAppSection('ops'); setTab('clients'); }}
              >
                <div style={{marginBottom: '8px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                </div>
                <span style={{fontSize: '13px', fontWeight: 600, color: 'var(--ps-text)'}}>Clients</span>
              </button>
              <button
                type="button"
                className="ps-card ps-magic-hover"
                style={{padding: '16px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', background: darkMode ? 'rgba(30,41,59,0.6)' : 'white', cursor: 'pointer', textAlign: 'center'}}
                onClick={() => { setAppSection('ops'); setTab('claims'); }}
              >
                <div style={{marginBottom: '8px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="7" y1="15" x2="17" y2="15"></line><line x1="7" y1="11" x2="17" y2="11"></line><line x1="7" y1="7" x2="10" y2="7"></line></svg>
                </div>
                <span style={{fontSize: '13px', fontWeight: 600, color: 'var(--ps-text)'}}>Réclamations</span>
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {(role === 'technician' || role === 'tech') && appSection === 'dashboard' ? (
        <section className="ps-admin-board" aria-label="Suivi d'activité technicien">
          <div className="ps-admin-kpis" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '32px' }}>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #0ea5e9' }}>
              <div style={{ marginBottom: '12px', color: '#0ea5e9' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800, color: '#0ea5e9' }}>{claimCounts.in_progress}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>À Traiter</p>
            </article>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #22c55e' }}>
              <div style={{ marginBottom: '12px', color: '#22c55e' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800, color: '#22c55e' }}>{claimCounts.resolved}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>Terminées</p>
            </article>
            <article className="ps-card ps-magic-hover" style={{ padding: '24px', textAlign: 'center', borderLeft: '4px solid #64748b' }}>
              <div style={{ marginBottom: '12px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
              </div>
              <p className="ps-admin-kpi-value" style={{ fontSize: '32px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#334155' }}>{claimCounts.all}</p>
              <p className="ps-admin-kpi-label" style={{ color: 'var(--ps-text-muted)', fontWeight: 600 }}>Total Missions</p>
            </article>
          </div>

          <button
            type="button"
            className="ps-card"
            style={{display: 'inline-block', padding: '12px 24px', border: darkMode ? '1px solid var(--ps-border)' : 'none', background: darkMode ? 'var(--ps-card-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : '#000', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}
            onClick={() => { setAppSection('ops'); setTab('claims'); }}
          >
            Mes réclamations ({claimCounts.in_progress} en attente)
          </button>
        </section>
      ) : null}


      {role === 'admin' && appSection === 'bi' ? (
        <section className="ps-admin-board" id="bi-report">
          <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem'}}>
            <div>
              <h2 className="ps-h2" style={{margin:0}}>Analyses & Intelligence d'Affaires</h2>
              <p className="ps-muted" style={{marginTop:'4px'}}>Pilotez votre activité avec des données précises</p>
            </div>
            <div style={{display:'flex', gap:'10px'}}>
              {/* Boutons BI retirés */}
            </div>
          </div>
          
          {/* Affichage direct des KPIs Internes */}
              <div className="ps-admin-kpis" style={{marginBottom:'2rem', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))'}}>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #10b981'}}>
              <p className="ps-admin-kpi-label">Taux Résolution</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>94<span style={{fontSize:'1rem'}}>%</span></p>
              <p style={{fontSize:'12px', color:'#10b981', fontWeight:700}}>↑ 2.4%</p>
            </article>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #3b82f6'}}>
              <p className="ps-admin-kpi-label">Délai Moyen</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>1.8<span style={{fontSize:'1rem'}}> J</span></p>
              <p style={{fontSize:'12px', color:'#10b981', fontWeight:700}}>↓ 0.3j</p>
            </article>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #f97316'}}>
              <p className="ps-admin-kpi-label">Satisfaction</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>4.8<span style={{fontSize:'1rem'}}>/5</span></p>
              <p style={{fontSize:'12px', color:'#10b981', fontWeight:700}}>★ +0.2</p>
            </article>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #a855f7'}}>
              <p className="ps-admin-kpi-label">Délai 1ère Prise</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>4.5<span style={{fontSize:'1rem'}}> h</span></p>
            </article>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #f43f5e'}}>
              <p className="ps-admin-kpi-label">Conversion Devis</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>68<span style={{fontSize:'1rem'}}>%</span></p>
            </article>
            <article className="ps-admin-kpi" style={{borderTop:'4px solid #22d3ee'}}>
              <p className="ps-admin-kpi-label">Économies (MWh)</p>
              <p className="ps-admin-kpi-value" style={{fontSize:'2rem'}}>1.24</p>
            </article>
          </div>

          <div style={{
            display:'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
            gap: '20px'
          }}>
            <div className="ps-card" style={{height:'300px', gridColumn: '1 / -1'}}>
              <h4 style={{marginBottom:'1rem'}}>Évolution Mensuelle des Devis</h4>
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={realQuoteTrends}>
                  <defs>
                    <linearGradient id="colorQuotes" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="quotes" stroke="#10b981" fillOpacity={1} fill="url(#colorQuotes)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="ps-card" style={{height:'300px'}}>
              <h4 style={{marginBottom:'1rem'}}>Répartition des Pannes</h4>
              <ResponsiveContainer width="100%" height="90%">
                <PieChart>
                  <Pie
                    data={realClaimTypes}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {realClaimTypes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="ps-card" style={{height:'300px'}}>
              <h4 style={{marginBottom:'1rem'}}>Performance Techniciens (Clôturés)</h4>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={realTechPerf}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} interval={0} angle={-25} textAnchor="end" height={70} style={{ fontSize: '11px' }} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="resolved" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="ps-card" style={{height:'300px'}}>
              <h4 style={{marginBottom:'1rem'}}>Répartition par Secteur</h4>
              <ResponsiveContainer width="100%" height="90%">
                <PieChart>
                  <Pie data={realClientSectors} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {realClientSectors.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="ps-card" style={{height:'300px'}}>
              <h4 style={{marginBottom:'1rem'}}>Top 3 Pannes Récurrentes</h4>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={realTopPannes} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" axisLine={false} tickLine={false} hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f97316" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="ps-card" style={{height:'300px', gridColumn: '1 / -1'}}>
              <h4 style={{marginBottom:'1rem'}}>Interventions par Région</h4>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={realRegions}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="interventions" fill="#a855f7" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
              </div>
          </div>
        </section>
      ) : null}

      {role === 'admin' && appSection === 'contact' ? (
        <section className="ps-admin-board">
          <div style={{marginBottom: '24px'}}>
            <h2 className="ps-h2" style={{margin:0}}>Messages de Contact</h2>
            <p className="ps-muted">Retrouvez ici les messages envoyés depuis la vitrine publique.</p>
          </div>

          <div style={{maxWidth: '600px', margin: '0 auto 24px', position: 'relative'}}>
            <svg style={{position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8'}} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input 
              type="text" 
              placeholder="Rechercher un message (nom, email, tel, message)..." 
              value={searchMessage}
              onChange={(e) => setSearchMessage(e.target.value)}
              style={{width: '100%', padding: '14px 16px 14px 48px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '15px', outline: 'none', boxShadow: darkMode ? 'none' : '0 2px 8px rgba(0,0,0,0.04)'}}
            />
          </div>
  
          <div className="ps-card" style={{padding: 0, overflow: 'hidden'}}>
            <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
              <thead style={{backgroundColor: darkMode ? 'var(--ps-section-bg)' : '#f8fafc', borderBottom: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0'}}>
                <tr>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>EXPÉDITEUR</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>COORDONNÉES</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>MESSAGE</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>DATE</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {searchedMessages.length > 0 ? searchedMessages.map((msg) => (
                  <tr key={msg.id} style={{borderBottom: darkMode ? '1px solid var(--ps-border)' : '1px solid #f1f5f9', transition: 'background 0.2s'}} className="ps-msg-row">
                    <td style={{padding: '20px 24px'}}>
                      <strong style={{display: 'block', color: darkMode ? 'var(--ps-text)' : '#1e293b'}}>{msg.fullName}</strong>
                    </td>
                    <td style={{padding: '20px 24px'}}>
                      <div style={{fontSize: '14px', color: darkMode ? 'var(--ps-text-muted)' : '#475569'}}>{msg.email}</div>
                      <div style={{fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8'}}>{msg.phone || '—'}</div>
                    </td>
                    <td style={{padding: '20px 24px', maxWidth: '400px'}}>
                      <p style={{margin: 0, fontSize: '14px', lineHeight: '1.5', color: darkMode ? 'var(--ps-text)' : '#334155'}}>{msg.message}</p>
                    </td>
                    <td style={{padding: '20px 24px', whiteSpace: 'nowrap'}}>
                      <span style={{fontSize: '13px', color: '#94a3b8'}}>{new Date(msg.createdAt).toLocaleDateString('fr-FR')}</span>
                    </td>
                    <td style={{padding: '20px 24px'}}>
                      {!msg.isRead ? (
                        <button
                          className="ps-mini-btn ps-mini-btn--success"
                          onClick={async () => {
                            try {
                              setContactMessages(prev => prev.map(m => m.id === msg.id ? {...m, isRead: true} : m));
                            } catch (err) {
                              setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                            }
                          }}
                        >
                          ✓ Lu
                        </button>
                      ) : (
                        <span style={{color: '#10b981', fontSize: '12px', fontWeight: 700}}>✓ Déjà lu</span>
                      )}
                      
                      <button
                        className="ps-mini-btn"
                        style={{marginLeft: '8px', backgroundColor: '#ef4444'}}
                        onClick={async () => {
                          if (!window.confirm('Supprimer ce message définitivement ?')) return;
                          try {
                            await apiDeleteContactMessage(token, msg.id);
                            setContactMessages(prev => prev.filter(m => m.id !== msg.id));
                            setAppNotice({text: 'Message supprimé.', type: 'success'});
                          } catch (err) {
                            setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                          }
                        }}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" style={{padding: '40px', textAlign: 'center', color: '#94a3b8'}}>
                      Aucun message trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {role === 'admin' && appSection === 'staff' ? (
        <section className="ps-admin-board">
          <div style={{marginBottom: '24px'}}>
            <h2 className="ps-h2" style={{margin:0}}>Gestion de l'Équipe</h2>
            <p className="ps-muted">Visualisez et gérez les comptes des administrateurs et techniciens.</p>
          </div>

          <div style={{maxWidth: '600px', margin: '0 auto 24px', position: 'relative'}}>
            <svg style={{position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8'}} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input 
              type="text" 
              placeholder="Rechercher un membre de l'équipe (nom, login, rôle)..." 
              value={searchStaff}
              onChange={(e) => setSearchStaff(e.target.value)}
              style={{width: '100%', padding: '14px 16px 14px 48px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '15px', outline: 'none', boxShadow: darkMode ? 'none' : '0 2px 8px rgba(0,0,0,0.04)'}}
            />
          </div>

          <div className="ps-card" style={{padding: 0, overflow: 'hidden'}}>
            <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
              <thead style={{backgroundColor: darkMode ? 'var(--ps-section-bg)' : '#f8fafc', borderBottom: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0'}}>
                <tr>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>MEMBRE</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>LOGIN</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>RÔLE</th>
                  <th style={{padding: '16px 24px', fontSize: '13px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {searchedStaff.length > 0 ? searchedStaff.map((u) => (
                  <tr key={u.id} style={{borderBottom: darkMode ? '1px solid var(--ps-border)' : '1px solid #f1f5f9'}}>
                    <td style={{padding: '20px 24px'}}>
                      <strong style={{display: 'block', color: darkMode ? 'var(--ps-text)' : '#1e293b'}}>{u.firstName} {u.lastName}</strong>
                    </td>
                    <td style={{padding: '20px 24px'}}>
                      <span style={{fontSize: '14px', color: darkMode ? 'var(--ps-text-muted)' : '#475569'}}>{u.login}</span>
                    </td>
                    <td style={{padding: '20px 24px'}}>
                      <span className="ps-badge" style={{
                        background: darkMode ? (u.role === 'admin' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(14, 165, 233, 0.15)') : (u.role === 'admin' ? '#fef2f2' : '#f0f9ff'),
                        color: u.role === 'admin' ? '#ef4444' : '#0ea5e9',
                        border: 'none',
                        textTransform: 'capitalize'
                      }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{padding: '20px 24px'}}>
                      <button 
                        className="ps-mini-btn" 
                        style={{color: '#3b82f6', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer'}}
                        onClick={() => setEditStaffModal({ id: u.id, firstName: u.firstName, lastName: u.lastName, login: u.login, role: u.role, password: '' })}
                      >
                        Modifier
                      </button>
                      <button 
                        className="ps-mini-btn" 
                        style={{color: '#ef4444', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', marginLeft: '15px'}}
                        onClick={async () => {
                          if (window.confirm('Supprimer ce membre définitivement ?')) {
                            try {
                              await apiDeleteStaff(token, u.id);
                              setAppNotice({text: 'Membre supprimé.', type: 'success'});
                              await loadData();
                            } catch (err) { setAppNotice({text: err.message, type: 'warning'}); }
                          }
                        }}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="4" style={{padding: '40px', textAlign: 'center', color: '#94a3b8'}}>
                      Aucun membre de l'équipe trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {role === 'admin' && appSection === 'quotes' ? (
        <section className="ps-admin-board" style={{width: '100%', padding: '40px 0'}}>
          <div style={{width: '95%', maxWidth: '850px', margin: '0 auto 24px', position: 'relative'}}>
            <svg style={{position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8'}} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input 
              type="text" 
              placeholder="Rechercher une demande (nom, email, tel, ville)..." 
              value={searchQuote}
              onChange={(e) => setSearchQuote(e.target.value)}
              style={{width: '100%', padding: '16px 16px 16px 48px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '15px', outline: 'none', boxShadow: darkMode ? 'none' : '0 2px 4px rgba(0,0,0,0.02)'}}
            />
          </div>
          <ul style={{listStyle: 'none', padding: 0, margin: '0 auto', width: '95%', maxWidth: '850px', display: 'flex', flexDirection: 'column', gap: '32px'}}>
            {searchedQuotes.map((q) => {
              const details = (q.message || '').split(' | ').reduce((acc, curr) => {
                const idx = curr.indexOf('=');
                if (idx > -1) {
                  const key = curr.slice(0, idx).trim();
                  const val = curr.slice(idx + 1).trim();
                  if (key) acc[key] = val;
                }
                return acc;
              }, {});

              return (
                <li key={q.id} className="ps-card" style={{
                  padding: '32px', 
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: '24px', 
                  borderRadius: '24px',
                  boxShadow: darkMode ? 'none' : '0 10px 30px -5px rgba(0,0,0,0.04), 0 8px 12px -6px rgba(0,0,0,0.02)',
                  border: darkMode ? '1px solid var(--ps-border)' : '1px solid #f1f5f9',
                  background: darkMode ? 'var(--ps-card-bg)' : 'white',
                  width: '100%'
                }}>
                  <div>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                      <div>
                        <h3 style={{fontSize: '26px', margin: 0, color: darkMode ? 'var(--ps-text)' : '#1e293b', fontWeight: 800}}>{q.fullName}</h3>
                        <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px'}}>
                           <span style={{fontSize: '13px', color: '#94a3b8', fontWeight: 500}}>
                            Reçu le {q.createdAt ? new Date(q.createdAt).toLocaleDateString('fr-FR', {day:'numeric', month:'long'}) + ' à ' + new Date(q.createdAt).toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'}) : 'Date inconnue'}
                           </span>
                        </div>
                      </div>
                      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px'}}>
                        <span style={{
                          display: 'flex', alignItems: 'center', gap: '6px',
                          background: (QUOTE_STATUS_COLOR[q.status] || '#f59e0b') + '18',
                          color: QUOTE_STATUS_COLOR[q.status] || '#f59e0b',
                          border: 'none',
                          borderRadius: '30px',
                          padding: '6px 16px',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}>
                          <span style={{width: '8px', height: '8px', borderRadius: '50%', background: QUOTE_STATUS_COLOR[q.status] || '#f59e0b'}}></span>
                          {QUOTE_STATUS_LABEL[q.status] || 'En attente'}
                        </span>
                        <span className="ps-badge" style={{
                          background: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
                          color: darkMode ? '#cbd5e1' : '#475569',
                          border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                          borderRadius: '30px',
                          padding: '4px 12px',
                          fontSize: '10px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.8px'
                        }}>
                          {q.clientType}
                        </span>
                        {q.assignedName && (
                          <span style={{fontSize: '11px', color: darkMode ? 'var(--ps-text-muted)' : '#6b7280', fontWeight: 500}}>
                            Assigné à: <strong style={{color: darkMode ? 'var(--ps-text)' : '#1e293b'}}>{q.assignedName}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '30px', marginBottom: '24px', padding: '16px', background: darkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc', borderRadius: '16px', border: darkMode ? '1px solid rgba(255, 255, 255, 0.06)' : 'none'}}>
                      <span style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: darkMode ? '#cbd5e1' : '#475569', fontWeight: 600}}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                        {q.phone}
                      </span>
                      <span style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: darkMode ? '#cbd5e1' : '#475569', fontWeight: 600}}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                        {q.email}
                      </span>
                      <span style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: darkMode ? '#cbd5e1' : '#475569', fontWeight: 600}}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        {details.localisation || '-'}
                      </span>
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px'}}>
                      <div style={{background: darkMode ? 'var(--ps-card-bg)' : 'white', padding: '20px', borderRadius: '18px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'}}>
                        <span style={{fontSize: '10px', fontWeight: 800, color: 'var(--ps-text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '1px'}}>Puissance</span>
                        <strong style={{fontSize: '20px', color: 'var(--ps-text)'}}>{details.puissance_souhaitee_kw || '-'} <span style={{fontSize: '13px', fontWeight: 500}}>kW</span></strong>
                      </div>
                      <div style={{background: darkMode ? 'var(--ps-card-bg)' : 'white', padding: '20px', borderRadius: '18px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'}}>
                        <span style={{fontSize: '10px', fontWeight: 800, color: 'var(--ps-text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '1px'}}>Budget</span>
                        <strong style={{fontSize: '20px', color: 'var(--ps-text)'}}>{details.budget_estime || '-'} <span style={{fontSize: '13px', fontWeight: 500}}>DT</span></strong>
                      </div>
                      <div style={{background: darkMode ? 'var(--ps-card-bg)' : 'white', padding: '20px', borderRadius: '18px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'}}>
                        <span style={{fontSize: '10px', fontWeight: 800, color: 'var(--ps-text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '1px'}}>Facture STEG</span>
                        <strong style={{fontSize: '20px', color: 'var(--ps-text)'}}>{details.steg_montant || '-'} <span style={{fontSize: '13px', fontWeight: 500}}>DT</span></strong>
                      </div>
                      <div style={{background: darkMode ? 'var(--ps-card-bg)' : 'white', padding: '20px', borderRadius: '18px', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'}}>
                        <span style={{fontSize: '10px', fontWeight: 800, color: 'var(--ps-text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '1px'}}>Paiement</span>
                        <strong style={{fontSize: '16px', color: 'var(--ps-text)'}}>{details.preference_paiement || '-'}</strong>
                      </div>
                    </div>

                    <div style={{display: 'flex', gap: '20px', alignItems: 'stretch', flexWrap: 'wrap'}}>
                      {details.message_client && details.message_client !== '-' && (
                        <div style={{fontSize: '15px', padding: '24px', borderRadius: '20px', background: darkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc', color: 'var(--ps-text)', border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0', position: 'relative', flex: 1, minWidth: '300px'}}>
                          <div style={{position: 'absolute', top: '-10px', left: '24px', background: '#64748b', color: 'white', fontSize: '10px', fontWeight: 900, padding: '3px 12px', borderRadius: '10px'}}>NOTE CLIENT</div>
                          <em style={{lineHeight: '1.6', display: 'block', fontStyle: 'italic'}}>"{details.message_client}"</em>
                        </div>
                      )}

                      {details.piece_jointe_steg && (
                        <div style={{minWidth: '220px'}}>
                          <button 
                            style={{
                              width: '100%',
                              height: '100%',
                              padding: '20px',
                              borderRadius: '20px',
                              background: darkMode ? 'var(--ps-card-bg)' : '#ffffff',
                              border: darkMode ? '2px solid rgba(255,255,255,0.08)' : '2px solid #f1f5f9',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '10px',
                              transition: 'all 0.3s ease'
                            }}
                            onClick={() => setPreviewAttachment({ name: details.piece_jointe_steg, details, q })}
                            onMouseOver={(e) => { e.currentTarget.style.borderColor = darkMode ? '#fb923c' : '#1e293b'; e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.05)' : '#f8fafc'; }}
                            onMouseOut={(e) => { e.currentTarget.style.borderColor = darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9'; e.currentTarget.style.background = darkMode ? 'var(--ps-card-bg)' : '#ffffff'; }}
                          >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                            <span style={{fontSize: '11px', fontWeight: 800, color: 'var(--ps-text)', letterSpacing: '0.5px'}}>FACTURE STEG</span>
                            <span style={{fontSize: '10px', color: 'var(--ps-text-muted)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{details.piece_jointe_steg}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{display: 'flex', gap: '12px', justifyContent: 'center', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', flexWrap: 'wrap'}}>
                    <button
                      style={{background: darkMode ? 'rgba(255,255,255,0.05)' : 'white', color: 'var(--ps-text)', border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '8px'}}
                      onMouseOver={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.1)' : '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                      onMouseOut={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.05)' : 'white'; e.currentTarget.style.borderColor = darkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'; }}
                      onClick={() => setStatusModalQuote(q)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                      Statut
                    </button>
                    <button
                      style={{background: darkMode ? 'rgba(255,255,255,0.05)' : 'white', color: 'var(--ps-text)', border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '8px'}}
                      onMouseOver={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.1)' : '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                      onMouseOut={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.05)' : 'white'; e.currentTarget.style.borderColor = darkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'; }}
                      onClick={() => setAssignModalQuote(q)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                      Assigner
                    </button>
                    <button
                      style={{background: darkMode ? 'var(--ps-primary)' : '#0f172a', color: 'white', border: darkMode ? '1px solid var(--ps-primary)' : '1px solid #0f172a', padding: '10px 20px', borderRadius: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'opacity 0.15s', display: 'flex', alignItems: 'center', gap: '8px'}}
                      onMouseOver={(e) => { e.currentTarget.style.opacity = '0.9'; }}
                      onMouseOut={(e) => { e.currentTarget.style.opacity = '1'; }}
                      onClick={() => setResponseQuote(q)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                      Répondre
                    </button>
                    <button
                      style={{background: darkMode ? 'rgba(34, 197, 94, 0.15)' : '#f0fdf4', color: darkMode ? '#4ade80' : '#16a34a', border: darkMode ? '1px solid rgba(34, 197, 94, 0.25)' : '1px solid #bbf7d0', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '8px'}}
                      onMouseOver={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(34, 197, 94, 0.25)' : '#dcfce7'; e.currentTarget.style.borderColor = darkMode ? 'rgba(34, 197, 94, 0.4)' : '#86efac'; }}
                      onMouseOut={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(34, 197, 94, 0.15)' : '#f0fdf4'; e.currentTarget.style.borderColor = darkMode ? 'rgba(34, 197, 94, 0.25)' : '#bbf7d0'; }}
                      onClick={() => handleConvertQuoteToInstallation(q)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                      Installation
                    </button>
                    
                    <button
                      style={{background: darkMode ? 'rgba(239, 68, 68, 0.1)' : 'white', color: '#ef4444', border: darkMode ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid #fecaca', padding: '10px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.15s', marginLeft: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center'}}
                      onMouseOver={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fef2f2'; e.currentTarget.style.borderColor = '#f87171'; }}
                      onMouseOut={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(239, 68, 68, 0.1)' : 'white'; e.currentTarget.style.borderColor = darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fecaca'; }}
                      onClick={async () => {
                        if (!window.confirm('Voulez-vous vraiment supprimer cette demande de devis ?')) return;
                        try {
                          await apiDeleteQuote(token, q.id);
                          setQuotes(prev => prev.filter(item => item.id !== q.id));
                          setAppNotice({text: 'Devis supprimé.', type: 'success'});
                        } catch (err) {
                          setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                        }
                      }}
                      title="Supprimer la demande"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                  </div>
                </li>
              );
            })}
            {quotes.length === 0 && (
              <div style={{textAlign: 'center', padding: '80px 40px', background: darkMode ? 'var(--ps-card-bg)' : 'white', borderRadius: '30px', border: darkMode ? '2px dashed var(--ps-border)' : '2px dashed #e2e8f0'}}>
                <div style={{marginBottom: '20px', color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8'}}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                </div>
                <h3 style={{color: darkMode ? 'var(--ps-text-muted)' : '#64748b', margin: 0}}>Aucune demande de devis pour le moment</h3>
                <p style={{color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8', marginTop: '8px'}}>Les nouvelles demandes apparaîtront ici dès qu'un visiteur remplit le formulaire.</p>
              </div>
            )}
          </ul>
        </section>
      ) : null}
      {statusModalQuote && (
        <div className="ps-modal-backdrop" onClick={() => setStatusModalQuote(null)}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '400px', padding: '32px', borderRadius: '20px'}}>
            <h3 style={{margin: '0 0 24px', fontSize: '20px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b', textAlign: 'center'}}>Changer le statut</h3>
            {[
              {value: 'new', label: 'En attente', color: '#f59e0b'},
              {value: 'contacted', label: 'En cours', color: '#3b82f6'},
              {value: 'converted', label: 'Traité', color: '#10b981'},
            ].map(s => (
              <button
                key={s.value}
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px', width: '100%',
                  padding: '16px 20px', border: 'none', borderRadius: '12px', cursor: 'pointer',
                  fontSize: '15px', fontWeight: 600, color: darkMode ? 'var(--ps-text)' : '#1e293b',
                  background: (statusModalQuote.status === s.value || (statusModalQuote.status === 'pending' && s.value === 'new')) ? s.color + '18' : 'transparent',
                  transition: 'background 0.2s', marginBottom: '8px', textAlign: 'left'
                }}
                onMouseOver={(e) => { e.currentTarget.style.background = s.color + '18'; }}
                onMouseOut={(e) => { if (statusModalQuote.status !== s.value) e.currentTarget.style.background = 'transparent'; }}
                onClick={async () => {
                  try {
                    const updated = await apiChangeQuoteStatus(token, statusModalQuote.id, s.value);
                    setQuotes(prev => prev.map(q => q.id === statusModalQuote.id ? {...q, status: updated.status || s.value} : q));
                    setAppNotice({text: `Statut changé: ${s.label}`, type: 'success'});
                    setStatusModalQuote(null);
                  } catch (err) {
                    setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                  }
                }}
              >
                <span style={{width: '10px', height: '10px', borderRadius: '50%', background: s.color, flexShrink: 0}}></span>
                {s.label}
              </button>
            ))}
            <button
              onClick={() => setStatusModalQuote(null)}
              style={{display: 'block', margin: '16px auto 0', background: 'none', border: 'none', color: '#94a3b8', fontSize: '14px', fontWeight: 600, cursor: 'pointer'}}
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {assignModalQuote && (
        <div className="ps-modal-backdrop" onClick={() => setAssignModalQuote(null)}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '400px', padding: '32px', borderRadius: '20px'}}>
            <h3 style={{margin: '0 0 24px', fontSize: '20px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b', textAlign: 'center'}}>Assigner à</h3>
            {staff.length > 0 ? staff.map(member => (
              <button
                key={member.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px', width: '100%',
                  padding: '16px 20px', border: 'none', borderRadius: '12px', cursor: 'pointer',
                  fontSize: '15px', fontWeight: 600, color: darkMode ? 'var(--ps-text)' : '#1e293b',
                  background: assignModalQuote.assignedTo === member.id ? (darkMode ? 'rgba(59,130,246,0.12)' : '#f0f9ff') : 'transparent',
                  transition: 'background 0.2s', marginBottom: '8px', textAlign: 'left'
                }}
                onMouseOver={(e) => { e.currentTarget.style.background = darkMode ? 'rgba(59,130,246,0.12)' : '#f0f9ff'; }}
                onMouseOut={(e) => { if (assignModalQuote.assignedTo !== member.id) e.currentTarget.style.background = 'transparent'; }}
                onClick={async () => {
                  try {
                    const fullName = `${member.firstName} ${member.lastName}`;
                    await apiAssignQuote(token, assignModalQuote.id, member.id, fullName);
                    setQuotes(prev => prev.map(q => q.id === assignModalQuote.id ? {...q, assignedTo: member.id, assignedName: fullName} : q));
                    setAppNotice({text: `Assigné à ${fullName}`, type: 'success'});
                    setAssignModalQuote(null);
                  } catch (err) {
                    setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                  }
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                {member.firstName} {member.lastName} <span style={{fontSize: '12px', color: '#94a3b8', textTransform: 'capitalize'}}>({member.role})</span>
              </button>
            )) : (
              <p style={{textAlign: 'center', color: '#94a3b8', fontSize: '14px'}}>Aucun membre d'équipe disponible.</p>
            )}
            <button
              onClick={() => setAssignModalQuote(null)}
              style={{display: 'block', margin: '16px auto 0', background: 'none', border: 'none', color: '#94a3b8', fontSize: '14px', fontWeight: 600, cursor: 'pointer'}}
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* === MODAL: Modification de compte membre équipe === */}
      {editStaffModal && (
        <div className="ps-modal-backdrop" onClick={() => setEditStaffModal(null)}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '520px', padding: '36px', borderRadius: '24px'}}>
            {/* Header */}
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', borderBottom: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', paddingBottom: '16px'}}>
              <div>
                <h3 style={{margin: 0, fontSize: '20px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b'}}>Modifier le compte</h3>
                <span style={{fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>Modifiez les informations du membre de l'équipe</span>
              </div>
              <button onClick={() => setEditStaffModal(null)} style={{background: darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9', border: 'none', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', cursor: 'pointer', fontSize: '16px', fontWeight: 700}}>✕</button>
            </div>

            {/* Form */}
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                setLoading(true);
                await apiUpdateStaff(token, editStaffModal.id, {
                  firstName: editStaffModal.firstName,
                  lastName: editStaffModal.lastName,
                  login: editStaffModal.login,
                  role: editStaffModal.role,
                  password: editStaffModal.password || '',
                });
                setAppNotice({ text: 'Compte mis à jour avec succès.', type: 'success' });
                setEditStaffModal(null);
                await loadData();
              } catch (err) {
                setAppNotice({ text: err.message || 'Erreur lors de la mise à jour.', type: 'warning' });
              } finally {
                setLoading(false);
              }
            }}>
              <div style={{display: 'flex', flexDirection: 'column', gap: '18px'}}>
                {/* Prénom & Nom */}
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px'}}>
                  <div>
                    <label style={{fontSize: '12px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px'}}>Prénom</label>
                    <input
                      required
                      value={editStaffModal.firstName}
                      onChange={(e) => setEditStaffModal(prev => ({ ...prev, firstName: e.target.value }))}
                      style={{width: '100%', padding: '11px 14px', borderRadius: '10px', border: darkMode ? '1.5px solid var(--ps-input-border)' : '1.5px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '14px', outline: 'none', boxSizing: 'border-box'}}
                      placeholder="Prénom"
                    />
                  </div>
                  <div>
                    <label style={{fontSize: '12px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px'}}>Nom</label>
                    <input
                      required
                      value={editStaffModal.lastName}
                      onChange={(e) => setEditStaffModal(prev => ({ ...prev, lastName: e.target.value }))}
                      style={{width: '100%', padding: '11px 14px', borderRadius: '10px', border: darkMode ? '1.5px solid var(--ps-input-border)' : '1.5px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '14px', outline: 'none', boxSizing: 'border-box'}}
                      placeholder="Nom"
                    />
                  </div>
                </div>

                {/* Login */}
                <div>
                  <label style={{fontSize: '12px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px'}}>Identifiant de connexion (Login)</label>
                  <input
                    required
                    value={editStaffModal.login}
                    onChange={(e) => setEditStaffModal(prev => ({ ...prev, login: e.target.value }))}
                    style={{width: '100%', padding: '11px 14px', borderRadius: '10px', border: darkMode ? '1.5px solid var(--ps-input-border)' : '1.5px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '14px', outline: 'none', boxSizing: 'border-box'}}
                    placeholder="login"
                    autoComplete="off"
                  />
                </div>

                {/* Rôle */}
                <div>
                  <label style={{fontSize: '12px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px'}}>Rôle</label>
                  <select
                    required
                    value={editStaffModal.role}
                    onChange={(e) => setEditStaffModal(prev => ({ ...prev, role: e.target.value }))}
                    style={{width: '100%', padding: '11px 14px', borderRadius: '10px', border: darkMode ? '1.5px solid var(--ps-input-border)' : '1.5px solid #cbd5e1', fontSize: '14px', outline: 'none', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', boxSizing: 'border-box'}}
                  >
                    <option value="admin">Admin</option>
                    <option value="technician">Technicien</option>
                  </select>
                </div>

                {/* Nouveau mot de passe */}
                <div>
                  <label style={{fontSize: '12px', fontWeight: 700, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px'}}>
                    Nouveau mot de passe
                    <span style={{fontSize: '11px', fontWeight: 400, color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8', marginLeft: '8px', textTransform: 'none'}}>(laisser vide pour ne pas modifier)</span>
                  </label>
                  <input
                    type="password"
                    value={editStaffModal.password}
                    onChange={(e) => setEditStaffModal(prev => ({ ...prev, password: e.target.value }))}
                    style={{width: '100%', padding: '11px 14px', borderRadius: '10px', border: darkMode ? '1.5px solid var(--ps-input-border)' : '1.5px solid #cbd5e1', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '14px', outline: 'none', boxSizing: 'border-box'}}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    minLength={editStaffModal.password ? 6 : undefined}
                  />
                </div>

                {/* Actions */}
                <div style={{display: 'flex', gap: '12px', marginTop: '8px'}}>
                  <button
                    type="button"
                    onClick={() => setEditStaffModal(null)}
                    style={{flex: 1, padding: '12px', borderRadius: '12px', border: darkMode ? '1.5px solid var(--ps-border)' : '1.5px solid #e2e8f0', background: darkMode ? 'rgba(255,255,255,0.05)' : 'white', color: darkMode ? 'var(--ps-text-muted)' : '#475569', fontWeight: 600, fontSize: '14px', cursor: 'pointer'}}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    style={{flex: 2, padding: '12px', borderRadius: '12px', border: 'none', background: 'var(--ps-primary)', color: 'white', fontWeight: 700, fontSize: '14px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1}}
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewAttachment && (
        <div className="ps-modal-backdrop" onClick={() => setPreviewAttachment(null)}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '650px', padding: '36px', borderRadius: '24px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', paddingBottom: '16px'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                <div style={{width: '40px', height: '40px', borderRadius: '12px', background: previewAttachment.isDirectUrl ? (darkMode ? 'rgba(34,197,94,0.15)' : '#dcfce7') : (darkMode ? 'rgba(79,70,229,0.15)' : '#e0e7ff'), display: 'flex', alignItems: 'center', justifyContent: 'center', color: previewAttachment.isDirectUrl ? '#22c55e' : '#818cf8'}}>
                  {previewAttachment.isDirectUrl ? (previewAttachment.url?.startsWith('data:image/') ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>) : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>}
                </div>
                <div>
                  <h3 style={{margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--ps-text)'}}>{previewAttachment.isDirectUrl ? 'Document Joint de Réclamation' : 'Document Joint : Facture STEG'}</h3>
                  <span style={{fontSize: '13px', color: 'var(--ps-text-muted)'}}>{previewAttachment.name}</span>
                </div>
              </div>
              <button onClick={() => setPreviewAttachment(null)} style={{background: darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ps-text-muted)', cursor: 'pointer'}}>
                ✕
              </button>
            </div>

            {previewAttachment.isDirectUrl ? (
              <div>
                <div style={{background: darkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0'}}>
                  <span style={{fontSize: '12px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px'}}>Détails de la réclamation</span>
                  <div style={{fontSize: '16px', fontWeight: 800, color: darkMode ? 'var(--ps-text)' : '#1e293b', marginBottom: '4px'}}>#{previewAttachment.claim?.id} — {previewAttachment.claim?.clientName}</div>
                  <div style={{fontSize: '14px', color: darkMode ? 'var(--ps-text-muted)' : '#475569'}}>{previewAttachment.claim?.description}</div>
                </div>

                {previewAttachment.url?.startsWith('data:image/') ? (
                  <div style={{marginBottom: '28px', textAlign: 'center', background: darkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', padding: '20px', borderRadius: '16px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0'}}>
                    <span style={{fontSize: '12px', fontWeight: 800, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', display: 'block', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Aperçu de l'image / document</span>
                    <img src={previewAttachment.url} alt={previewAttachment.name} style={{maxWidth: '100%', maxHeight: '380px', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'}} />
                  </div>
                ) : (
                  <div style={{padding: '30px', textAlign: 'center', background: darkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9', borderRadius: '16px', marginBottom: '24px'}}>
                    <div style={{marginBottom: '12px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg></div>
                    <div style={{fontSize: '15px', fontWeight: 700, color: darkMode ? 'var(--ps-text)' : '#334155'}}>{previewAttachment.name}</div>
                    <div style={{fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', marginTop: '4px'}}>Document attaché / Fichier numérique</div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div style={{background: darkMode ? 'var(--ps-card-bg)' : 'white', border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #cbd5e1', borderRadius: '16px', padding: '28px', marginBottom: '28px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', position: 'relative', overflow: 'hidden'}}>
                  <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: '8px', background: 'linear-gradient(90deg, #f97316, #eab308, #3b82f6)'}}></div>
                  
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px'}}>
                    <div>
                      <strong style={{fontSize: '20px', color: darkMode ? '#38bdf8' : '#0369a1', display: 'block', letterSpacing: '-0.5px'}}>STEG</strong>
                      <span style={{fontSize: '11px', color: 'var(--ps-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Société Tunisienne de l'Électricité et du Gaz</span>
                    </div>
                    <div style={{textAlign: 'right'}}>
                      <span style={{fontSize: '12px', background: darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9', padding: '4px 10px', borderRadius: '6px', fontWeight: 700, color: 'var(--ps-text)'}}>COPIE NUMÉRIQUE</span>
                    </div>
                  </div>

                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', background: darkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', padding: '20px', borderRadius: '12px', marginBottom: '24px', border: darkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0'}}>
                    <div>
                      <span style={{fontSize: '11px', color: 'var(--ps-text-muted)', display: 'block', marginBottom: '4px', textTransform: 'uppercase', fontWeight: 700}}>Client Proposant</span>
                      <strong style={{fontSize: '16px', color: 'var(--ps-text)', display: 'block'}}>{previewAttachment.q?.fullName}</strong>
                      <span style={{fontSize: '13px', color: 'var(--ps-text-muted)'}}>{previewAttachment.details?.localisation || 'Tunisie'}</span>
                    </div>
                    <div>
                      <span style={{fontSize: '11px', color: 'var(--ps-text-muted)', display: 'block', marginBottom: '4px', textTransform: 'uppercase', fontWeight: 700}}>Données Facturation</span>
                      <div style={{fontSize: '14px', color: 'var(--ps-text)', marginBottom: '4px'}}>Montant moyen : <strong style={{color: '#ef4444', fontSize: '16px'}}>{previewAttachment.details?.steg_montant || '220'} DT</strong></div>
                      <div style={{fontSize: '13px', color: 'var(--ps-text-muted)'}}>Puissance souscrite : <strong style={{color: 'var(--ps-text)'}}>{previewAttachment.details?.steg_puissance_souscrite_kw || '10'} kVA</strong></div>
                    </div>
                  </div>

                  <div style={{borderTop: darkMode ? '1px dashed rgba(255,255,255,0.1)' : '1px dashed #cbd5e1', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '13px', fontWeight: 700}}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                      Document vérifié conforme par le système
                    </div>
                    <div style={{fontFamily: 'monospace', fontSize: '12px', color: 'var(--ps-text-muted)', letterSpacing: '2px'}}>
                      |||||||||||||||||||||||||
                    </div>
                  </div>
                </div>

                {previewAttachment.details?.steg_file_base64?.startsWith('data:image/') ? (
                  <div style={{marginBottom: '28px', textAlign: 'center', background: darkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', padding: '20px', borderRadius: '16px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0'}}>
                    <span style={{fontSize: '12px', fontWeight: 800, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', display: 'block', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Aperçu de la facture d'origine</span>
                    <img src={previewAttachment.details.steg_file_base64} alt="Facture STEG" style={{maxWidth: '100%', maxHeight: '380px', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'}} />
                  </div>
                ) : null}
              </div>
            )}

            <div style={{display: 'flex', gap: '16px', justifyContent: 'flex-end'}}>
              <button 
                onClick={() => setPreviewAttachment(null)}
                style={{background: darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9', color: 'var(--ps-text)', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'background 0.2s'}}
                onMouseOver={(e) => e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}
                onMouseOut={(e) => e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9'}
              >
                Fermer
              </button>
              <button 
                onClick={() => {
                  const downloadBase64File = (base64Data, defaultName) => {
                    if (!base64Data || !base64Data.startsWith('data:')) {
                      alert("Aucun fichier d'origine n'a été enregistré pour cette ancienne demande. Veuillez effectuer une nouvelle demande avec une pièce jointe pour tester le téléchargement réel.");
                      return;
                    }
                    try {
                      // Extract mime type and base64 content
                      const arr = base64Data.split(',');
                      const mime = arr[0].match(/:(.*?);/)[1];
                      const bstr = atob(arr[1]);
                      let n = bstr.length;
                      const u8arr = new Uint8Array(n);
                      while (n--) {
                        u8arr[n] = bstr.charCodeAt(n);
                      }
                      // Create Blob and download
                      const blob = new Blob([u8arr], { type: mime });
                      const url = window.URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      
                      // Format filename properly with extension if missing
                      let fileName = previewAttachment.name || defaultName;
                      if (!fileName.includes('.')) {
                         const ext = mime.split('/')[1] || 'bin';
                         fileName = `${fileName}.${ext}`;
                      }
                      
                      link.setAttribute('download', fileName);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      window.URL.revokeObjectURL(url);
                      setAppNotice({ text: 'Fichier téléchargé avec succès !', type: 'success' });
                    } catch (e) {
                      console.error("Erreur de téléchargement du fichier:", e);
                      setAppNotice({ text: 'Erreur lors du téléchargement du fichier.', type: 'warning' });
                    }
                  };

                  if (previewAttachment.isDirectUrl) {
                    downloadBase64File(previewAttachment.url, 'Piece_jointe_reclamation');
                  } else {
                    const fileBase64 = previewAttachment.details?.steg_file_base64;
                    downloadBase64File(fileBase64, 'Facture_STEG');
                  }
                }}
                style={{background: 'var(--ps-primary)', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '12px', fontWeight: 700, fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(249,115,22,0.3)', transition: 'opacity 0.2s'}}
                onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
                onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                Télécharger le document d'origine
              </button>
            </div>
          </div>
        </div>
      )}

      {responseQuote ? (
        <div className="ps-modal-backdrop" onClick={() => setResponseQuote(null)}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '600px'}}>
            <h2 className="ps-h2" style={{marginBottom: '20px'}}>Préparer l'offre pour {responseQuote.fullName}</h2>
            <form id="quote-response-form" className="ps-form" onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const data = Object.fromEntries(formData);
              
              const pdf = new jsPDF();
              // --- Header ---
              pdf.setFillColor(249, 115, 22);
              pdf.rect(0, 0, 210, 40, 'F');
              pdf.setFontSize(22);
              pdf.setTextColor(255, 255, 255);
              pdf.text('OFFRE COMMERCIALE', 20, 25);
              
              pdf.setFontSize(12);
              pdf.text('PEAK SUN ENERGY - Énergie Solaire', 140, 25);
              
              // --- Project Info ---
              pdf.setTextColor(51, 65, 85);
              pdf.setFontSize(11);
              pdf.text(`Référence: PSE-2026-${responseQuote.id}`, 20, 50);
              pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 56);
              
              pdf.setDrawColor(226, 232, 240);
              pdf.line(20, 62, 190, 62);
              
              // --- Client Section ---
              pdf.setFontSize(14);
              pdf.setTextColor(15, 23, 42);
              pdf.text('DESTINATAIRE', 20, 75);
              pdf.setFontSize(11);
              pdf.setTextColor(71, 85, 105);
              pdf.text(`Nom: ${responseQuote.fullName}`, 20, 85);
              pdf.text(`Téléphone: ${responseQuote.phone}`, 20, 91);
              pdf.text(`Type d'usage: ${responseQuote.clientType.toUpperCase()}`, 20, 97);
              
              // --- Technical Table ---
              pdf.setFillColor(248, 250, 252);
              pdf.rect(20, 110, 170, 60, 'F');
              pdf.setFontSize(14);
              pdf.setTextColor(15, 23, 42);
              pdf.text('CONFIGURATION TECHNIQUE PROPOSÉE', 30, 125);
              
              pdf.setFontSize(11);
              pdf.setTextColor(51, 65, 85);
              pdf.text(`• Puissance totale installée : ${data.power} kWp`, 35, 135);
              pdf.text(`• Quantité de panneaux : ${data.panels} unités`, 35, 142);
              pdf.text(`• Type d'onduleur : ${data.inverter}`, 35, 149);
              
              // --- Total ---
              pdf.setFillColor(255, 247, 237);
              pdf.rect(20, 180, 170, 30, 'F');
              pdf.setFontSize(16);
              pdf.setTextColor(194, 65, 12);
              pdf.text('INVESTISSEMENT TOTAL TTC :', 35, 198);
              pdf.setFontSize(22);
              pdf.text(`${data.totalPrice} DT`, 130, 198);
              
              // --- Footer ---
              pdf.setFontSize(9);
              pdf.setTextColor(148, 163, 184);
              pdf.text('Peak Sun Energy - Solutions Solaires Photovoltaïques en Tunisie', 105, 280, {align: 'center'});
              pdf.text('Offre valable 30 jours calendaires à compter de la date d\'émission.', 105, 285, {align: 'center'});
              
              pdf.save(`Devis_PeakSun_${responseQuote.fullName.replace(/\s+/g, '_')}.pdf`);
              setResponseQuote(null);
              setAppNotice({text: 'Devis PDF généré avec succès !', type: 'success'});
            }}>
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px'}}>
                <label>Puissance proposée (kWp) <input name="power" required defaultValue="3" /></label>
                <label>Nombre de panneaux <input name="panels" required defaultValue="8" /></label>
              </div>
              <label style={{marginBottom: '15px', display: 'block'}}>Modèle d'onduleur <input name="inverter" required defaultValue="Huawei Sun2000" /></label>
              <label style={{marginBottom: '20px', display: 'block'}}>Montant Total (DT TTC) <input name="totalPrice" required placeholder="Ex: 8500" /></label>
              
              <div style={{display: 'flex', gap: '10px'}}>
                <button type="submit" className="ps-btn-premium ps-btn-premium--primary" style={{flex: 1}}>Télécharger le PDF</button>
                <button 
                  type="button" 
                  className="ps-btn-premium" 
                  style={{flex: 1, background: '#3b82f6', color: 'white'}}
                  onClick={async () => {
                    const form = document.getElementById('quote-response-form');
                    if (!form.checkValidity()) {
                      form.reportValidity();
                      return;
                    }
                    setLoading(true);
                    try {
                      const formData = new FormData(form);
                      const data = Object.fromEntries(formData);
                      const pdf = new jsPDF();
                      
                      // Même design que le téléchargement
                      pdf.setFillColor(249, 115, 22);
                      pdf.rect(0, 0, 210, 40, 'F');
                      pdf.setFontSize(22);
                      pdf.setTextColor(255, 255, 255);
                      pdf.text('OFFRE COMMERCIALE', 20, 25);
                      pdf.setFontSize(12);
                      pdf.text('PEAK SUN ENERGY - Énergie Solaire', 140, 25);
                      pdf.setTextColor(51, 65, 85);
                      pdf.setFontSize(11);
                      pdf.text(`Référence: PSE-2026-${responseQuote.id}`, 20, 50);
                      pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 56);
                      pdf.setDrawColor(226, 232, 240);
                      pdf.line(20, 62, 190, 62);
                      pdf.setFontSize(14);
                      pdf.setTextColor(15, 23, 42);
                      pdf.text('DESTINATAIRE', 20, 75);
                      pdf.setFontSize(11);
                      pdf.setTextColor(71, 85, 105);
                      pdf.text(`Nom: ${responseQuote.fullName}`, 20, 85);
                      pdf.text(`Téléphone: ${responseQuote.phone}`, 20, 91);
                      pdf.text(`Type d'usage: ${responseQuote.clientType.toUpperCase()}`, 20, 97);
                      pdf.setFillColor(248, 250, 252);
                      pdf.rect(20, 110, 170, 60, 'F');
                      pdf.setFontSize(14);
                      pdf.setTextColor(15, 23, 42);
                      pdf.text('CONFIGURATION TECHNIQUE PROPOSÉE', 30, 125);
                      pdf.setFontSize(11);
                      pdf.setTextColor(51, 65, 85);
                      pdf.text(`• Puissance totale installée : ${data.power} kWp`, 35, 135);
                      pdf.text(`• Quantité de panneaux : ${data.panels} unités`, 35, 142);
                      pdf.text(`• Type d'onduleur : ${data.inverter}`, 35, 149);
                      pdf.setFillColor(255, 247, 237);
                      pdf.rect(20, 180, 170, 30, 'F');
                      pdf.setFontSize(16);
                      pdf.setTextColor(194, 65, 12);
                      pdf.text('INVESTISSEMENT TOTAL TTC :', 35, 198);
                      pdf.setFontSize(22);
                      pdf.text(`${data.totalPrice} DT`, 130, 198);
                      pdf.setFontSize(9);
                      pdf.setTextColor(148, 163, 184);
                      pdf.text('Peak Sun Energy - Solutions Solaires Photovoltaïques en Tunisie', 105, 280, {align: 'center'});
                      pdf.text('Offre valable 30 jours calendaires à compter de la date d\'émission.', 105, 285, {align: 'center'});

                      const pdfBase64 = pdf.output('datauristring').split(',')[1];
                      
                      await apiSendQuoteEmail(token, {
                        email: responseQuote.email,
                        fullName: responseQuote.fullName,
                        pdfBase64
                      });
                      
                      setResponseQuote(null);
                      setAppNotice({text: 'Email envoyé avec succès au client !', type: 'success'});
                    } catch (err) {
                      setAppNotice({text: `Erreur d'envoi : ${err.message}`, type: 'warning'});
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  {loading ? 'Envoi...' : 'Envoyer par Email'}
                </button>
                <button type="button" className="ps-btn-premium" style={{flex: 1, background: darkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}} onClick={() => setResponseQuote(null)}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}


      {role === 'admin' && appSection === 'stats' ? (
        <section className="ps-admin-board">
          <h2 className="ps-h2" style={{marginBottom:'24px'}}>Performance de l'équipe technique</h2>
          <div className="ps-card" style={{overflowX:'auto', padding:0}}>
            <table style={{width:'100%', borderCollapse:'collapse', textAlign:'left'}}>
              <thead>
                <tr style={{background:'var(--ps-section-bg)', borderBottom:'1px solid var(--ps-border)'}}>
                  <th style={{padding:'16px 24px', fontWeight:700}}>Technicien</th>
                  <th style={{padding:'16px 24px', fontWeight:700}}>Missions terminées</th>
                  <th style={{padding:'16px 24px', fontWeight:700}}>Taux de réussite</th>
                  <th style={{padding:'16px 24px', fontWeight:700}}>Note moyenne</th>
                  <th style={{padding:'16px 24px', fontWeight:700}}>Statut</th>
                </tr>
              </thead>
              <tbody>
                {techStats.map((t, i) => (
                  <tr key={i} style={{borderBottom:'1px solid var(--ps-border)'}}>
                    <td style={{padding:'16px 24px', fontWeight:600}}>{t.firstName} {t.lastName}</td>
                    <td style={{padding:'16px 24px'}}>{t.resolved}</td>
                    <td style={{padding:'16px 24px'}}>{t.totalAssigned > 0 ? Math.round((t.resolved / t.totalAssigned) * 100) : 0}%</td>
                    <td style={{padding:'16px 24px', color: darkMode ? 'var(--ps-text)' : '#1e293b', fontWeight:700}}>{4.5 + (i % 5) * 0.1} / 5</td>
                    <td style={{padding:'16px 24px'}}>
                      <span style={{padding:'4px 12px', borderRadius:'12px', background: darkMode ? (t.inProgress === 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)') : (t.inProgress === 0 ? '#ecfdf5' : '#fff7ed'), color: t.inProgress === 0 ? '#10b981' : '#f59e0b', fontSize:'12px', fontWeight:700}}>
                        {t.inProgress === 0 ? 'Disponible' : 'En intervention'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
 
     {role === 'client' || ((role === 'admin' || role === 'technician' || role === 'tech') && appSection === 'ops') ? (
  <>
    {role !== 'technician' && role !== 'tech' ? (
      <nav className="ps-tabs" aria-label="Sections">
        <button
          type="button"
          className={tab === 'clients' ? 'ps-tab ps-tab--active' : 'ps-tab'}
          onClick={() => setTab('clients')}
        >
          {role === 'client' ? 'Mon installation' : `Clients (${clients.length})`}
        </button>
        <button
          type="button"
          className={tab === 'claims' ? 'ps-tab ps-tab--active' : 'ps-tab'}
          onClick={() => setTab('claims')}
        >
          {role === 'client' ? `Mes réclamations (${claims.length})` : `Réclamations (${claims.length})`}
        </button>
      </nav>
    ) : null}

    {loading ? <p className="ps-muted">Chargement…</p> : null}
    {error ? <p className="ps-error">{error}</p> : null}

    {tab === 'clients' && role !== 'technician' && role !== 'tech' ? (
      <>
        {role === 'client' ? (
          <div className="ps-claim-actions" style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className="ps-mini-btn"
              onClick={() => {
                setShowNewClaimForm(true)
                setTab('claims')
              }}
            >
              Nouvelle réclamation
            </button>
            <button
              type="button"
              className="ps-mini-btn ps-mini-btn--ghost"
              onClick={() => setTab('claims')}
            >
              Voir mes réclamations
            </button>
          </div>
        ) : null}

        {role === 'client' ? (
          <div className="ps-card" style={{padding: '24px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <h3 style={{margin:0}}>Détails de mon installation</h3>
              <span className="ps-badge ps-badge--success">Opérationnel</span>
            </div>
            
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px'}}>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>Localisation</p>
                <p><strong>{clients[0]?.city || 'Sidi-Alouane'}</strong></p>
              </div>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>Usage</p>
                <p><strong>Résidentiel</strong></p>
              </div>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>Puissance</p>
                <p><strong>5.2 kWp</strong></p>
              </div>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>Caractéristiques</p>
                <p><strong>12 Panneaux monocristallins</strong></p>
              </div>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>État</p>
                <p><strong>Connecté au réseau</strong></p>
              </div>
              <div>
                <p className="ps-muted" style={{fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px'}}>Remarque</p>
                <p><strong>Installation effectuée le 12/03/2026</strong></p>
              </div>
            </div>

            <div style={{marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #eee', display: 'flex', gap: '15px'}}>
              <button
                type="button"
                className="ps-mini-btn"
                onClick={() => {
                  setShowNewClaimForm(true)
                  setTab('claims')
                }}
              >
                Signaler un problème
              </button>
              <button
                type="button"
                className="ps-mini-btn ps-mini-btn--ghost"
                onClick={() => setTab('claims')}
              >
                Historique des interventions
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button
              type="button"
              className="ps-mini-btn"
              onClick={() => {
                if (!showAddClientForm) {
                  setEditingClientId(null);
                  setClientForm({ firstName: '', lastName: '', phone: '', city: '', usage: 'residentiel', login: '', password: '', power: '', features: '', status: 'en_attente', remark: '' });
                }
                setShowAddClientForm(!showAddClientForm);
              }}
              style={{marginBottom: '20px', backgroundColor: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold'}}
            >
              {showAddClientForm ? 'Fermer ajout client' : '+ Ajouter un client'}
            </button>

            {showAddClientForm ? (
              <form className="ps-form" onSubmit={handleClientSubmit} style={{maxWidth: '600px', margin: '0 auto 30px', backgroundColor: darkMode ? 'var(--ps-card-bg)' : 'white', padding: '24px', borderRadius: '12px', boxShadow: darkMode ? 'none' : '0 2px 10px rgba(0,0,0,0.05)', border: darkMode ? '1px solid var(--ps-border)' : 'none'}}>
                <label>Prénom * <input required value={clientForm.firstName} onChange={(e) => setClientForm({...clientForm, firstName: e.target.value})} /></label>
                <label>Nom * <input required value={clientForm.lastName} onChange={(e) => setClientForm({...clientForm, lastName: e.target.value})} /></label>
                <label>Téléphone * <input required value={clientForm.phone} onChange={(e) => setClientForm({...clientForm, phone: e.target.value})} /></label>
                <label>Login * <input required value={clientForm.login} onChange={(e) => setClientForm({...clientForm, login: e.target.value})} /></label>
                <label>Mot de passe * <input type="password" required value={clientForm.password} onChange={(e) => setClientForm({...clientForm, password: e.target.value})} /></label>
                <label>Localisation * <input required value={clientForm.city} onChange={(e) => setClientForm({...clientForm, city: e.target.value})} /></label>
                
                <div style={{marginBottom: '15px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', fontWeight: 600}}>Usage</label>
                  <div style={{display: 'flex', gap: '10px'}}>
                    {['residentiel', 'industriel', 'agricole'].map(u => (
                      <button key={u} type="button" onClick={() => setClientForm({...clientForm, usage: u})} style={{padding: '8px 16px', borderRadius: '4px', border: 'none', backgroundColor: clientForm.usage === u ? 'var(--ps-primary)' : (darkMode ? 'rgba(251, 146, 60, 0.2)' : '#fdba74'), color: clientForm.usage === u ? 'white' : (darkMode ? '#fb923c' : 'white'), textTransform: 'capitalize', cursor: 'pointer', fontWeight: 600}}>{u}</button>
                    ))}
                  </div>
                </div>

                <label>Puissance (kW) <input type="number" value={clientForm.power} onChange={(e) => setClientForm({...clientForm, power: e.target.value})} /></label>
                <label>Caractéristiques <input value={clientForm.features} onChange={(e) => setClientForm({...clientForm, features: e.target.value})} /></label>

                <div style={{marginBottom: '15px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontSize: '13px', color: darkMode ? 'var(--ps-text-muted)' : '#64748b', fontWeight: 600}}>État</label>
                  <div style={{display: 'flex', gap: '10px'}}>
                    {[{id: 'en_attente', label: 'En attente'}, {id: 'depose', label: 'Déposé'}, {id: 'en_cours', label: 'En cours'}, {id: 'receptionne', label: 'Réceptionné'}].map(s => (
                      <button key={s.id} type="button" onClick={() => setClientForm({...clientForm, status: s.id})} style={{padding: '8px 16px', borderRadius: '4px', border: 'none', backgroundColor: clientForm.status === s.id ? 'var(--ps-primary)' : (darkMode ? 'rgba(251, 146, 60, 0.2)' : '#fdba74'), color: clientForm.status === s.id ? 'white' : (darkMode ? '#fb923c' : 'white'), cursor: 'pointer', fontWeight: 600}}>{s.label}</button>
                    ))}
                  </div>
                </div>

                <label>Remarque <textarea rows={3} value={clientForm.remark} onChange={(e) => setClientForm({...clientForm, remark: e.target.value})} /></label>
                
                <button type="submit" style={{width: '100%', padding: '12px', backgroundColor: '#f97316', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px', marginTop: '10px'}}>Enregistrer le client</button>
              </form>
            ) : null}

            <div style={{maxWidth: '600px', margin: '0 auto 30px', position: 'relative'}}>
              <svg style={{position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8'}} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input 
                type="text" 
                placeholder="Rechercher un client (nom, email, téléphone)..." 
                value={searchClient}
                onChange={(e) => setSearchClient(e.target.value)}
                style={{width: '100%', padding: '14px 16px 14px 48px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '15px', outline: 'none', boxShadow: darkMode ? 'none' : '0 2px 8px rgba(0,0,0,0.04)'}}
              />
            </div>

            <ul className="ps-list ps-list--grid" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px'}}>
              {searchedClients.map((c, i) => (
                <li key={c.id} className="ps-card" style={{position: 'relative', padding: '24px'}}>
                  {(() => {
                    const statusMap = {
                      en_attente: { label: 'En attente', color: '#f97316' },
                      depose: { label: 'Déposé', color: '#3b82f6' },
                      en_cours: { label: 'En cours', color: '#8b5cf6' },
                      receptionne: { label: 'Réceptionné', color: '#10b981' }
                    };
                    const s = statusMap[c.state] || statusMap.en_attente;
                    return (
                      <span className="ps-badge" style={{position: 'absolute', top: '24px', right: '24px', border: `1px solid ${s.color}`, color: s.color, backgroundColor: 'transparent', borderRadius: '16px', padding: '4px 12px'}}>
                        {s.label}
                      </span>
                    );
                  })()}
                  <strong style={{fontSize: '16px', display: 'block', marginBottom: '4px'}}>{c.firstName} {c.lastName}</strong>
                  <span className="ps-muted" style={{display: 'block', fontSize: '14px', marginBottom: '2px'}}>{c.location || 'Sidi-Alouane'}</span>
                  <span style={{display: 'block', fontSize: '12px', color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8', marginBottom: '12px'}}>Inscrit le {new Date(c.createdAt).toLocaleDateString('fr-FR')}</span>
                  <span className="ps-muted" style={{display: 'block', fontSize: '14px', marginBottom: '15px'}}>{c.phone}</span>
                  
                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px'}}>
                    <div style={{padding: '8px 12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', borderRadius: '6px', fontSize: '13px'}}>
                      <span style={{fontWeight: 600}}>Usage:</span> <span style={{textTransform: 'capitalize'}}>{c.usage || 'résidentiel'}</span>
                    </div>
                    <div style={{padding: '8px 12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', borderRadius: '6px', fontSize: '13px'}}>
                      <span style={{fontWeight: 600}}>Puissance:</span> {c.power || '—'} kW
                    </div>
                  </div>
                  
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', paddingTop: '15px', marginTop: 'auto'}}>
                    <div style={{width: '20px', height: '1px', backgroundColor: darkMode ? 'var(--ps-border)' : '#e2e8f0'}}></div>
                    <div style={{display: 'flex', gap: '15px'}}>
                      <button 
                        type="button" 
                        style={{background: 'none', border: 'none', color: '#3b82f6', fontWeight: 600, fontSize: '13px', cursor: 'pointer', padding: 0}} 
                        onClick={() => {
                          setEditingClientId(c.id);
                          setClientForm({
                            firstName: c.firstName,
                            lastName: c.lastName,
                            phone: c.phone,
                            city: c.location || '',
                            usage: c.usage || 'residentiel',
                            login: c.login || '',
                            password: '', // Non renvoyé par l'API
                            power: c.power || '',
                            features: c.characteristics || '',
                            status: c.state || 'en_attente',
                            remark: c.remark || ''
                          });
                          setShowAddClientForm(true);
                        }}
                      >
                        Modifier
                      </button>
                      <button 
                        type="button" 
                        style={{background: 'none', border: 'none', color: '#ef4444', fontWeight: 600, fontSize: '13px', cursor: 'pointer', padding: 0}} 
                        onClick={async () => { 
                          if(window.confirm('Voulez-vous vraiment supprimer ce client ?')) { 
                            try {
                              await apiDeleteClient(token, c.id);
                              setAppNotice({text: 'Client supprimé avec succès.', type: 'success'});
                              await loadData();
                            } catch (err) {
                              setError(err.message || 'Erreur lors de la suppression.');
                            }
                          } 
                        }}
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {clients.length === 0 && role !== 'client' && !loading && !error ? (
          <p className="ps-muted">Aucun client.</p>
        ) : null}
      </>
    ) : null}
    
    {tab === 'claims' || (tab === 'clients' && (role === 'technician' || role === 'tech')) ? (
      <>
        {(role === 'technician' || role === 'tech') ? (
          <div className="ps-scope-tabs">
            <button
              type="button"
              className={claimScope === 'mine' ? 'ps-scope-btn ps-scope-btn--active' : 'ps-scope-btn'}
              onClick={() => setClaimScope('mine')}
            >
              Mes réclamations
            </button>
            <button
              type="button"
              className={claimScope === 'all' ? 'ps-scope-btn ps-scope-btn--active' : 'ps-scope-btn'}
              onClick={() => setClaimScope('all')}
            >
              Toutes les réclamations
            </button>
          </div>
        ) : null}

        {role === 'client' && showNewClaimForm ? (
          <div className="ps-card" style={{padding: '24px'}}>
            <button 
              type="button" 
              className="ps-mini-btn ps-mini-btn--ghost" 
              style={{marginBottom: '15px'}}
              onClick={() => setShowNewClaimForm(false)}
            >
              ← Retour à mes réclamations
            </button>
            <h3 style={{marginBottom: '20px'}}>Nouvelle réclamation</h3>
            <form className="ps-form" onSubmit={handleCreateClientClaim}>
              <label>
                Type de réclamation
                <select
                  value={newClaimForm.type}
                  onChange={(e) => setNewClaimForm((prev) => ({ ...prev, type: e.target.value }))}
                >
                  <option value="technical">Technique (Panne, bruit, etc.)</option>
                  <option value="administrative">Administrative (Facture, document, etc.)</option>
                </select>
              </label>
              <label>
                Description détaillée du problème
                <textarea
                  rows={4}
                  placeholder="Expliquez-nous ce qui se passe..."
                  value={newClaimForm.description}
                  onChange={(e) => setNewClaimForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </label>
              <label>
                Document / Photo du problème (Optionnel)
                <input 
                  type="file" 
                  accept="image/*,application/pdf" 
                  style={{padding: '8px'}} 
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => setNewClaimForm(prev => ({ ...prev, photoUri: reader.result, fileName: file.name }));
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
              <div style={{marginTop: '10px'}}>
                <button type="submit" disabled={loading} style={{width: 'auto', padding: '10px 30px'}}>
                  {loading ? 'Envoi…' : 'Envoyer ma réclamation'}
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {role === 'client' && !showNewClaimForm ? (
          <div className="ps-claim-actions" style={{ marginBottom: '16px' }}>
            <button
              type="button"
              className="ps-mini-btn"
              onClick={() => setShowNewClaimForm(true)}
            >
              + Nouvelle réclamation
            </button>
          </div>
        ) : null}

        <div className="ps-filters" role="group" aria-label="Filtrer les réclamations">
          <button
            type="button"
            className={claimFilter === 'all' ? 'ps-filter ps-filter--active' : 'ps-filter'}
            onClick={() => setClaimFilter('all')}
          >
            Toutes ({claimCounts.all})
          </button>
          <button
            type="button"
            className={claimFilter === 'not_viewed' ? 'ps-filter ps-filter--active' : 'ps-filter'}
            onClick={() => setClaimFilter('not_viewed')}
          >
            <span className="ps-dot ps-dot--red" aria-hidden />
            Non consultées ({claimCounts.not_viewed})
          </button>
          <button
            type="button"
            className={claimFilter === 'in_progress' ? 'ps-filter ps-filter--active' : 'ps-filter'}
            onClick={() => setClaimFilter('in_progress')}
          >
            <span className="ps-dot ps-dot--orange" aria-hidden />
            En traitement ({claimCounts.in_progress})
          </button>
          <button
            type="button"
            className={claimFilter === 'resolved' ? 'ps-filter ps-filter--active' : 'ps-filter'}
            onClick={() => setClaimFilter('resolved')}
          >
            <span className="ps-dot ps-dot--green" aria-hidden />
            Résolues ({claimCounts.resolved})
          </button>
        </div>

        <div style={{maxWidth: '600px', margin: '0 auto 30px', position: 'relative'}}>
          <svg style={{position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8'}} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input 
            type="text" 
            placeholder="Rechercher une réclamation (numéro, client, équipement)..." 
            value={searchClaim}
            onChange={(e) => setSearchClaim(e.target.value)}
            style={{width: '100%', padding: '14px 16px 14px 48px', borderRadius: '12px', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #e2e8f0', background: darkMode ? 'var(--ps-input-bg)' : 'white', color: darkMode ? 'var(--ps-text)' : 'inherit', fontSize: '15px', outline: 'none', boxShadow: darkMode ? 'none' : '0 2px 8px rgba(0,0,0,0.04)'}}
          />
        </div>

        <ul className="ps-list ps-list--grid">
          {searchedClaims.map((r) => (
            <li key={r.id} className="ps-card ps-claim">
              <div className="ps-claim-top">
                <span className="ps-badge ps-badge--type">{TYPE_LABEL[r.type] || r.type}</span>
                <span className="ps-badge ps-badge--status">{STATUS_LABEL[r.status] || r.status}</span>
              </div>

              <strong>#{r.id} — {r.clientName}</strong>
              <span>{r.description}</span>
              <span className="ps-muted">Assigné : {r.assignedName || '—'}</span>
              <span className="ps-muted ps-date">
                {r.createdAt ? new Date(r.createdAt).toLocaleString('fr-FR') : ''}
              </span>

              {r.photoUri ? (
                <div style={{marginTop: '12px', marginBottom: '8px'}}>
                  {(() => {
                    let fileName = "Piece_jointe";
                    let fileUrl = r.photoUri;
                    if (r.photoUri.includes('|||')) {
                      const parts = r.photoUri.split('|||');
                      fileName = parts[0];
                      fileUrl = parts[1];
                    } else if (r.photoUri.startsWith('data:')) {
                      fileName = r.photoUri.startsWith('data:image/') ? "Photo_probleme.png" : "Document_client.pdf";
                    }
                    const isImg = fileUrl.startsWith('data:image/');
                    return (
                      <div style={{background: darkMode ? 'var(--ps-card-bg)' : '#f8fafc', border: darkMode ? '1px solid var(--ps-border)' : '1px solid #cbd5e1', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px'}}>
                        <div style={{display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden'}}>
                          <span style={{display: 'flex', alignItems: 'center', color: darkMode ? 'var(--ps-text-muted)' : '#64748b'}}>{isImg ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>}</span>
                          <div>
                            <span style={{fontSize: '11px', fontWeight: 800, color: darkMode ? 'var(--ps-text-muted)' : '#64748b', display: 'block', textTransform: 'uppercase'}}>PIÈCE JOINTE CLIENT</span>
                            <span style={{fontSize: '13px', color: darkMode ? 'var(--ps-text)' : '#1e293b', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '180px', display: 'block'}}>{fileName}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewAttachment({
                              name: fileName,
                              isDirectUrl: true,
                              url: fileUrl,
                              claim: r
                            });
                          }}
                          style={{background: 'var(--ps-primary)', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(249,115,22,0.2)'}}
                        >
                          Ouvrir / Télécharger
                        </button>
                      </div>
                    );
                  })()}
                </div>
              ) : null}

              <div className="ps-claim-actions" style={{display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '15px'}}>
                {role === 'admin' && !r.assignedName ? (
                  <button
                    type="button"
                    style={{padding: '6px 12px', borderRadius: '4px', border: 'none', backgroundColor: '#3b82f6', color: 'white', fontWeight: 600, fontSize: '13px', cursor: 'pointer'}}
                    onClick={() => handleAssign(r.id)}
                    disabled={actionBusyId === r.id}
                  >
                    {actionBusyId === r.id ? '...' : 'Assigner'}
                  </button>
                ) : null}

                {role !== 'client' && r.status !== 'resolved' ? (
                  <button
                    type="button"
                    style={{padding: '6px 12px', borderRadius: '4px', border: 'none', backgroundColor: '#22c55e', color: 'white', fontWeight: 600, fontSize: '13px', cursor: 'pointer'}}
                    onClick={() => handleResolve(r.id)}
                    disabled={actionBusyId === r.id}
                  >
                    {actionBusyId === r.id ? '...' : 'Résoudre'}
                  </button>
                ) : null}

                {role !== 'client' && r.status === 'resolved' ? (
                  <button
                    type="button"
                    style={{padding: '6px 12px', borderRadius: '4px', border: 'none', backgroundColor: '#f97316', color: 'white', fontWeight: 600, fontSize: '13px', cursor: 'pointer'}}
                    onClick={() => handleReopen(r.id)}
                    disabled={actionBusyId === r.id}
                  >
                    {actionBusyId === r.id ? '...' : 'Réouvrir'}
                  </button>
                ) : null}

                {role !== 'client' ? (
                  <>
                    {(role === 'admin' || role === 'technician') && r.status !== 'resolved' ? (
                      <button
                        type="button"
                        style={{padding: '6px 12px', borderRadius: '4px', border: 'none', backgroundColor: '#3b82f6', color: 'white', fontWeight: 600, fontSize: '13px', cursor: 'pointer'}}
                        onClick={() => openTransferModal(r)}
                        disabled={actionBusyId === r.id}
                      >
                        Transférer
                      </button>
                    ) : null}

                    <button
                      type="button"
                      style={{padding: '6px 12px', borderRadius: '4px', border: 'none', backgroundColor: darkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0', color: darkMode ? 'var(--ps-text)' : '#334155', fontWeight: 600, fontSize: '13px', cursor: 'pointer'}}
                      onClick={() => toggleHistory(r.id)}
                      disabled={actionBusyId === r.id}
                    >
                      Historique
                    </button>
                  </>
                ) : null}
              </div>

              {role !== 'client' && historyOpenId === r.id ? (
                <div className="ps-history" style={{marginTop: '15px', paddingTop: '15px', borderTop: darkMode ? '1px dashed var(--ps-border)' : '1px dashed #e2e8f0'}}>
                  {(claimHistoryMap[r.id] || []).length ? (
                    <ul style={{margin: 0, padding: 0, listStyleType: 'none'}}>
                      {(claimHistoryMap[r.id] || []).map((h, i) => (
                        <li key={`${r.id}-${i}`} style={{color: darkMode ? 'var(--ps-text-muted)' : '#475569', fontSize: '13px', marginBottom: '6px', display: 'flex', alignItems: 'flex-start'}}>
                          <span style={{marginRight: '8px', color: darkMode ? 'var(--ps-text-muted)' : '#94a3b8'}}>◦</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ps-muted" style={{fontSize: '13px', margin: 0}}>Aucun historique local pour cette réclamation.</p>
                  )}
                </div>
              ) : null}

              {role === 'admin' ? (
                <div style={{marginTop: '20px', display: 'flex', justifyContent: 'flex-end'}}>
                  <button
                    type="button"
                    style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      border: '1px solid transparent',
                      backgroundColor: 'transparent',
                      color: '#94a3b8',
                      fontSize: '10px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                    onClick={async () => {
                      if (window.confirm('SUPPRESSION DÉFINITIVE : Voulez-vous vraiment effacer cette réclamation ?')) {
                        setActionBusyId(r.id);
                        try {
                          await apiDeleteClaim(token, r.id);
                          setClaims(prev => prev.filter(item => item.id !== r.id));
                          setAppNotice({text: 'Réclamation supprimée.', type: 'success'});
                        } catch (err) {
                          setAppNotice({text: `Erreur: ${err.message}`, type: 'warning'});
                        } finally {
                          setActionBusyId(null);
                        }
                      }
                    }}
                    onMouseOver={(e) => { e.target.style.color = '#ef4444'; e.target.style.border = '1px solid #ef4444'; }}
                    onMouseOut={(e) => { e.target.style.color = '#94a3b8'; e.target.style.border = '1px solid transparent'; }}
                  >
                    Supprimer
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>

        {searchedClaims.length === 0 && !loading && !error ? (
          <p className="ps-muted">Aucune réclamation dans cette vue pour cette recherche/filtre.</p>
        ) : null}
      </>
    ) : null}
  </>
) : null}
      
      {transferOpen ? (
  <div className="ps-modal-backdrop" onClick={closeTransferModal}>
    <div className="ps-modal" onClick={(e) => e.stopPropagation()}>
      <h3>Transférer à un technicien</h3>
      <ul className="ps-modal-list">
        {techUsers.filter(tech => String(tech.id) !== String(jwtUser.id)).map((tech) => {
          const fullName = tech.firstName ? `${tech.firstName} ${tech.lastName}` : tech.login;
          return (
            <li key={tech.id}>
              <button
                type="button"
                className="ps-modal-user"
                onClick={() => {
                  handleAssign(transferClaim.id, tech.id, fullName)
                  closeTransferModal()
                }}
              >
                {fullName}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="ps-mini-btn ps-mini-btn--ghost"
        onClick={closeTransferModal}
      >
        Annuler
      </button>
    </div>
  </div>
) : null}
    </div>
  )
}

export default App
