import { useEffect, useMemo, useState } from 'react';
import { api, DashboardLayout, SimpleDialog, exportCSV, openExecutiveReport, AdminChatSection } from '../components/SharedComponents';

const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

export default function AdminDashboard({ user, onLogout }) {
  const [activeMenu, setActiveMenu] = useState(() => {
    return localStorage.getItem('adminActiveMenu') || 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('adminActiveMenu', activeMenu);
  }, [activeMenu]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiMessage, setApiMessage] = useState('');
  const [form, setForm] = useState({ nome: '', nif: '' });
  const [selectedItem, setSelectedItem] = useState(null);
  
  const [showAddUserDialog, setShowAddUserDialog] = useState(false);
  const [showAddManagerDialog, setShowAddManagerDialog] = useState(false);
  const [showAddDocDialog, setShowAddDocDialog] = useState(false);
  
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showBackupDialog, setShowBackupDialog] = useState(false);
  const [showNotificationsDialog, setShowNotificationsDialog] = useState(false);

  const [alerts, setAlerts] = useState([]);
  const [permissionsUser, setPermissionsUser] = useState(null);
  const [tempPermissions, setTempPermissions] = useState([]);
  const [viewingDoc, setViewingDoc] = useState(null);

  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsFilter, setLogsFilter] = useState('todos');
  const [reportLoading, setReportLoading] = useState(null);
  const [monitoringData, setMonitoringData] = useState(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);
  const [monitoringError, setMonitoringError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [statsData, setStatsData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [newUserData, setNewUserData] = useState({
    name: '', username: '', password: '', email: '', phone: '', department: '', managerId: '',
    resp_seguranca_nome: '', resp_seguranca_email: '', resp_seguranca_telefone: '',
    contacto_perm_nome: '', contacto_perm_email: '', contacto_perm_telefone: '',
    id_empresa: ''
  });
  
  const [newManagerData, setNewManagerData] = useState({
    name: '', username: '', password: '', email: '', phone: '', department: '', teamSize: '',
    resp_seguranca_nome: '', resp_seguranca_email: '', resp_seguranca_telefone: '',
    contacto_perm_nome: '', contacto_perm_email: '', contacto_perm_telefone: ''
  });
  const [newDocData, setNewDocData] = useState({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' });

  const [homepageData, setHomepageData] = useState({
    hero_title: '',
    hero_desc: '',
    missao: '',
    visao: '',
    valores: '',
    noticias: '[]',
    servicos: '[]'
  });
  const [servicesList, setServicesList] = useState([]);
  const [noticiasList, setNoticiasList] = useState([]);
  const [hpSaved, setHpSaved] = useState(false);

  const [twoFAConfig, setTwoFAConfig] = useState({ enabled: false, method: 'Aplicação autenticadora' });
  const [passwordConfig, setPasswordConfig] = useState({ minLength: '8', requireUppercase: true, requireNumbers: true, expirationDays: '90' });
  const [backupConfig, setBackupConfig] = useState({ frequency: 'Diário', time: '02:00', retention: '30' });
  const [notificationConfig, setNotificationConfig] = useState({ email: true, sms: false, push: true });

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'monitoring', label: 'Monitorização' },
    { id: 'tickets', label: 'Tickets' },
    { id: 'stats', label: 'Estatísticas' },
    { id: 'users', label: 'Clientes' },
    { id: 'managers', label: 'Gestores' },
    { id: 'documents', label: 'Documentos' },
    { id: 'alerts', label: 'Alertas' },
    { id: 'logs', label: 'Logs' },
    { id: 'reports', label: 'Relatórios' },
    { id: 'chat', label: 'Chat' },
    { id: 'settings', label: 'Configurações' },
    { id: 'homepage', label: 'Página Principal' },
  ];

  const stats = useMemo(() => {
    const totalUsers = statsData?.kpis?.totalUsers ?? (users.length + managers.length + 1);
    const failureRate = statsData?.kpis?.taxaFalhasLogin ?? 0;
    const successRate = 100 - failureRate;
    const loginsFalhados = statsData?.kpis?.loginsFalhadosHoje ?? 0;

    return [
      { title: 'Utilizadores Ativos', value: String(totalUsers), change: '+12%', tone: 'text-success' },
      { title: 'Ameaças Bloqueadas', value: String(loginsFalhados), change: '-8%', tone: 'text-danger' },
      { title: 'Alertas Críticos', value: String(alerts.filter((item) => item.type === 'Crítico').length), change: '+3', tone: 'text-success' },
      { title: 'Taxa de Sucesso', value: `${successRate}%`, change: '+2.1%', tone: 'text-success' },
    ];
  }, [statsData, users, managers, alerts]);

  const loadStats = async () => {
    try {
      const res = await api.get('/stats/summary');
      setStatsData(res.data.data);
    } catch (err) {
      console.error('Erro ao carregar estatísticas:', err);
    }
  };

  const loadMonitoring = async () => {
    try {
      const res = await api.get('/monitoring/status');
      setMonitoringData(res.data.data);
    } catch (err) {
      console.error('Erro ao carregar monitorização:', err);
    }
  };

  const loadUsers = async () => {
    const response = await api.get('/users');
    setUsers(response.data.data || []);
  };

  const loadManagers = async () => {
    const response = await api.get('/users/managers');
    setManagers(response.data.data || []);
  };

  const loadTickets = async () => {
    const response = await api.get('/tickets');
    setTickets(response.data.data || []);
  };

  const loadDocuments = async () => {
    try {
      setDocsLoading(true);
      const res = await api.get('/documentos');
      setDocuments(res.data.data || []);
    } catch (e) {
      console.error('Erro ao listar documentos:', e);
    } finally {
      setDocsLoading(false);
    }
  };

  const loadHomepageData = async () => {
    try {
      const res = await api.get('/homepage');
      if (res.data && res.data.success && res.data.data) {
        const data = res.data.data;
        setHomepageData({
          hero_title: data.hero_title || '',
          hero_desc: data.hero_desc || '',
          missao: data.missao || '',
          visao: data.visao || '',
          valores: data.valores || '',
          noticias: data.noticias || '[]',
          servicos: data.servicos || '[]'
        });
        try {
          setServicesList(JSON.parse(data.servicos || '[]'));
        } catch (e) {
          setServicesList([]);
        }
        try {
          setNoticiasList(JSON.parse(data.noticias || '[]'));
        } catch (e) {
          setNoticiasList([]);
        }
      }
    } catch (e) {
      console.error('Erro ao carregar homepage:', e);
    }
  };

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        setLoading(true);
        const response = await api.get('/empresas');
        setEmpresas(response.data.data || []);
        setApiMessage('');
      } catch (error) {
        setApiMessage(error.response?.data?.message || 'Erro ao listar empresas.');
      } finally {
        setLoading(false);
      }
    };

    fetchEmpresas();
    loadDocuments();
    loadHomepageData();
  }, []);

  useEffect(() => {
    const fetchSupportData = async () => {
      try {
        await Promise.all([loadUsers(), loadManagers(), loadTickets(), loadStats(), loadMonitoring()]);
      } catch (error) {
        setApiMessage(error.response?.data?.message || 'Erro ao listar utilizadores.');
      }
    };

    fetchSupportData();
  }, []);

  useEffect(() => {
    if (monitoringData?.ultimosEventos) {
      const mapped = monitoringData.ultimosEventos.map((log) => {
        let type = 'Informação';
        if (log.nivel === 'Critical' || log.nivel === 'Erro' || log.nivel === 'High' || log.nivel === 'Crítico') {
          type = 'Crítico';
        } else if (log.nivel === 'Warning' || log.nivel === 'Aviso' || log.nivel === 'Medium') {
          type = 'Aviso';
        }
        
        const logTime = new Date(log.created_at);
        const diffMs = new Date() - logTime;
        const diffMins = Math.floor(diffMs / 60000);
        let timeStr = '';
        if (diffMins < 1) {
          timeStr = 'Agora mesmo';
        } else if (diffMins < 60) {
          timeStr = `${diffMins} min atrás`;
        } else {
          timeStr = logTime.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) + ' - ' + logTime.toLocaleDateString('pt-PT');
        }

        return {
          id: log.id_log,
          type,
          message: log.evento,
          time: timeStr,
          source: log.origem,
        };
      });
      setAlerts(mapped);
    }
  }, [monitoringData]);

  useEffect(() => {
    if (activeMenu === 'logs') {
      const fetchLogs = async () => {
        try {
          setLogsLoading(true);
          const res = await api.get('/logs', { params: { tipo: logsFilter } });
          setLogs(res.data.data || []);
        } catch {
          setLogs([]);
        } finally {
          setLogsLoading(false);
        }
      };
      fetchLogs();
    } else if (activeMenu === 'documents') {
      loadDocuments();
    } else if (activeMenu === 'homepage') {
      loadHomepageData();
    }
  }, [activeMenu, logsFilter]);

  useEffect(() => {
    if (activeMenu !== 'monitoring') return;

    const fetchMonitoring = async () => {
      try {
        setMonitoringError('');
        const res = await api.get('/monitoring/status');
        setMonitoringData(res.data.data);
      } catch {
        setMonitoringError('Não foi possível obter dados de monitorização.');
      } finally {
        setMonitoringLoading(false);
      }
    };

    setMonitoringLoading(true);
    fetchMonitoring();

    if (!autoRefresh) return;
    const interval = setInterval(fetchMonitoring, 30000);
    return () => clearInterval(interval);
  }, [activeMenu, autoRefresh]);

  useEffect(() => {
    if (activeMenu !== 'stats') return;
    const fetchStats = async () => {
      try {
        setStatsLoading(true);
        const res = await api.get('/stats/summary');
        setStatsData(res.data.data);
      } catch {
        setStatsData(null);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, [activeMenu]);

  const handleExportReport = async (tipo) => {
    setReportLoading(tipo);
    try {
      if (tipo === 'executivo') {
        const res = await api.get('/reports/summary');
        openExecutiveReport(res.data.data, res.data.generatedAt);
        return;
      }
      if (tipo === 'utilizadores') {
        const res = await api.get('/users');
        const rows = (res.data.data || []).map((u) => [
          u.id, u.name, u.username, u.email || '', u.phone || '', u.department || '', u.status, u.ticketsOpen,
        ]);
        exportCSV(['ID', 'Nome', 'Username', 'Email', 'Telefone', 'Departamento', 'Estado', 'Tickets Abertos'], rows, 'utilizadores.csv');
        return;
      }
      if (tipo === 'gestores') {
        const res = await api.get('/users/managers');
        const rows = (res.data.data || []).map((m) => [
          m.id, m.name, m.username, m.email || '', m.phone || '', m.department || '', m.team, m.status,
        ]);
        exportCSV(['ID', 'Nome', 'Username', 'Email', 'Telefone', 'Departamento', 'Equipa', 'Estado'], rows, 'gestores.csv');
        return;
      }
      if (tipo === 'tickets') {
        const res = await api.get('/tickets');
        const rows = (res.data.data || []).map((t) => [
          t.id, t.titulo, t.prioridade, t.estado, t.createdBy || '', t.assignedTo || '',
          t.createdAt ? new Date(t.createdAt).toLocaleString('pt-PT') : '',
        ]);
        exportCSV(['ID', 'Título', 'Prioridade', 'Estado', 'Criado Por', 'Atribuído A', 'Data'], rows, 'tickets.csv');
        return;
      }
      if (tipo === 'logs') {
        const res = await api.get('/logs', { params: { limit: 500 } });
        const rows = (res.data.data || []).map((l) => [
          l.id_log, new Date(l.created_at).toLocaleString('pt-PT'), l.origem, l.tipo, l.actor_username || '', l.nivel, l.evento,
        ]);
        exportCSV(['ID', 'Data/Hora', 'Origem', 'Tipo', 'Utilizador', 'Nível', 'Evento'], rows, 'logs.csv');
        return;
      }
    } catch (err) {
      alert('Erro ao gerar relatório: ' + (err.response?.data?.message || err.message));
    } finally {
      setReportLoading(null);
    }
  };
  
  const validarNIF = (nif) => {
    if (!/^\d{9}$/.test(nif)) return false;
    if (nif[0] === '0') return false;
    const pesos = [9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, peso, i) => acc + peso * parseInt(nif[i]), 0);
    const resto = soma % 11;
    const digito = resto < 2 ? 0 : 11 - resto;
    return digito === parseInt(nif[8]);
  };

  const submitEmpresa = async (e) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.nif.trim()) return;
    if (!validarNIF(form.nif)) {
      setApiMessage('NIF inválido. Deve ter 9 dígitos e ser um NIF português válido.');
      return;
    }
    try {
      await api.post('/empresas', { nome: form.nome.trim(), nif: form.nif.trim() });
      setForm({ nome: '', nif: '' });
      const response = await api.get('/empresas');
      setEmpresas(response.data.data || []);
      setApiMessage('Empresa criada com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Não foi possível criar empresa.');
    }
  };

  const addUser = async () => {
    if (
      !newUserData.name.trim() ||
      !newUserData.username.trim() ||
      !newUserData.password.trim() ||
      !newUserData.email.trim() ||
      !newUserData.phone.trim() ||
      !newUserData.resp_seguranca_nome.trim() ||
      !newUserData.resp_seguranca_email.trim() ||
      !newUserData.resp_seguranca_telefone.trim() ||
      !newUserData.contacto_perm_nome.trim() ||
      !newUserData.contacto_perm_email.trim() ||
      !newUserData.contacto_perm_telefone.trim()
    ) {
      setApiMessage('Erro: Todos os dados (Cliente, Responsável de Segurança e Contacto Permanente) são obrigatórios.');
      return;
    }
    if (!validateEmail(newUserData.email.trim())) {
      setApiMessage('Erro: O E-mail do Cliente introduzido não é válido.');
      return;
    }
    if (!validateEmail(newUserData.resp_seguranca_email.trim())) {
      setApiMessage('Erro: O E-mail do Responsável de Segurança introduzido não é válido.');
      return;
    }
    if (!validateEmail(newUserData.contacto_perm_email.trim())) {
      setApiMessage('Erro: O E-mail do Contacto Permanente introduzido não é válido.');
      return;
    }
    try {
      const response = await api.post('/users', {
        nome: newUserData.name.trim(),
        username: newUserData.username.trim(),
        password: newUserData.password.trim(),
        email: newUserData.email.trim(),
        telefone: newUserData.phone.trim(),
        departamento: newUserData.department.trim(),
        managerId: newUserData.managerId || null,
        resp_seguranca_nome: newUserData.resp_seguranca_nome.trim() || null,
        resp_seguranca_email: newUserData.resp_seguranca_email.trim() || null,
        resp_seguranca_telefone: newUserData.resp_seguranca_telefone.trim() || null,
        contacto_perm_nome: newUserData.contacto_perm_nome.trim() || null,
        contacto_perm_email: newUserData.contacto_perm_email.trim() || null,
        contacto_perm_telefone: newUserData.contacto_perm_telefone.trim() || null,
        id_empresa: newUserData.id_empresa ? Number(newUserData.id_empresa) : null,
        createdBy: user.username
      });
      setUsers((current) => [response.data.data, ...current]);
      setNewUserData({
        name: '', username: '', password: '', email: '', phone: '', department: '', managerId: '',
        resp_seguranca_nome: '', resp_seguranca_email: '', resp_seguranca_telefone: '',
        contacto_perm_nome: '', contacto_perm_email: '', contacto_perm_telefone: '',
        id_empresa: ''
      });
      setShowAddUserDialog(false);
      setApiMessage('Cliente criado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Não foi possível criar o utilizador.');
    }
  };

  const addManager = async () => {
    if (
      !newManagerData.name.trim() ||
      !newManagerData.username.trim() ||
      !newManagerData.password.trim() ||
      !newManagerData.email.trim() ||
      !newManagerData.phone.trim() ||
      !newManagerData.department.trim() ||
      String(newManagerData.teamSize).trim() === '' ||
      !newManagerData.resp_seguranca_nome.trim() ||
      !newManagerData.resp_seguranca_email.trim() ||
      !newManagerData.resp_seguranca_telefone.trim() ||
      !newManagerData.contacto_perm_nome.trim() ||
      !newManagerData.contacto_perm_email.trim() ||
      !newManagerData.contacto_perm_telefone.trim()
    ) {
      setApiMessage('Erro: Todos os dados (Gestor, Responsável de Segurança e Contacto Permanente) são obrigatórios.');
      return;
    }
    if (!validateEmail(newManagerData.email.trim())) {
      setApiMessage('Erro: O E-mail do Gestor introduzido não é válido.');
      return;
    }
    if (!validateEmail(newManagerData.resp_seguranca_email.trim())) {
      setApiMessage('Erro: O E-mail do Responsável de Segurança introduzido não é válido.');
      return;
    }
    if (!validateEmail(newManagerData.contacto_perm_email.trim())) {
      setApiMessage('Erro: O E-mail do Contacto Permanente introduzido não é válido.');
      return;
    }
    try {
      const response = await api.post('/users/managers', {
        nome: newManagerData.name.trim(),
        username: newManagerData.username.trim(),
        password: newManagerData.password.trim(),
        email: newManagerData.email.trim(),
        telefone: newManagerData.phone.trim(),
        departamento: newManagerData.department.trim(),
        teamSize: newManagerData.teamSize,
        resp_seguranca_nome: newManagerData.resp_seguranca_nome.trim() || null,
        resp_seguranca_email: newManagerData.resp_seguranca_email.trim() || null,
        resp_seguranca_telefone: newManagerData.resp_seguranca_telefone.trim() || null,
        contacto_perm_nome: newManagerData.contacto_perm_nome.trim() || null,
        contacto_perm_email: newManagerData.contacto_perm_email.trim() || null,
        contacto_perm_telefone: newManagerData.contacto_perm_telefone.trim() || null,
        createdBy: user.username
      });
      setManagers((current) => [response.data.data, ...current]);
      setNewManagerData({
        name: '', username: '', password: '', email: '', phone: '', department: '', teamSize: '',
        resp_seguranca_nome: '', resp_seguranca_email: '', resp_seguranca_telefone: '',
        contacto_perm_nome: '', contacto_perm_email: '', contacto_perm_telefone: ''
      });
      setShowAddManagerDialog(false);
      setApiMessage('Gestor criado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Não foi possível criar o gestor.');
    }
  };

  const saveUserPermissions = async () => {
    if (!permissionsUser) return;
    try {
      const response = await api.put(`/users/${permissionsUser.id}/permissao`, {
        permissions: tempPermissions,
        actor: user.username
      });
      if (permissionsUser.role === 'Gestor') {
        setManagers((current) => current.map((mgr) => mgr.id === permissionsUser.id ? { ...mgr, permissao_revogada: response.data.data.permissao_revogada, permissions: response.data.data.permissions } : mgr));
      } else {
        setUsers((current) => current.map((u) => u.id === permissionsUser.id ? { ...u, permissao_revogada: response.data.data.permissao_revogada, permissions: response.data.data.permissions } : u));
      }
      setPermissionsUser(null);
      setApiMessage('Permissões de acesso atualizadas com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Erro ao atualizar permissões.');
    }
  };

  const handleUpdateManager = async (userId, managerId) => {
    try {
      await api.put(`/users/${userId}/manager`, {
        managerId: managerId ? Number(managerId) : null,
        actor: user.username
      });
      setUsers((current) =>
        current.map((u) => (u.id === userId ? { ...u, managerId: managerId ? Number(managerId) : null } : u))
      );
      setSelectedItem((current) =>
        current && current.id === userId ? { ...current, managerId: managerId ? Number(managerId) : null } : current
      );
      setApiMessage('Gestor responsável atualizado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Erro ao atualizar gestor responsável.');
    }
  };

  const addDocument = async () => {
    if (!newDocData.nome.trim() || !newDocData.caminho.trim()) return;
    try {
      await api.post('/documentos', {
        nome: newDocData.nome.trim(),
        caminho: newDocData.caminho.trim(),
        tipo: newDocData.tipo,
        id_empresa: newDocData.id_empresa ? Number(newDocData.id_empresa) : null,
        uploaded_by: user.id
      });
      setNewDocData({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' });
      setShowAddDocDialog(false);
      await loadDocuments();
      setApiMessage('Documento registado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Erro ao registar documento.');
    }
  };

  const deleteDocument = async (docId) => {
    if (!window.confirm('Tem a certeza que pretende eliminar este documento?')) return;
    try {
      await api.delete(`/documentos/${docId}`);
      await loadDocuments();
      setApiMessage('Documento eliminado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Erro ao eliminar documento.');
    }
  };

  const saveHomepageContent = async (key, value) => {
    await api.post('/homepage', { key, value });
  };

  const handleAddService = () => {
    setServicesList([...servicesList, { icon: 'bi-shield-check', title: 'Novo Serviço', description: '', items: [] }]);
  };

  const handleUpdateService = (index, field, value) => {
    const updated = [...servicesList];
    updated[index][field] = value;
    setServicesList(updated);
  };

  const handleRemoveService = (index) => {
    setServicesList(servicesList.filter((_, i) => i !== index));
  };

  const saveAllHomepageData = async () => {
    try {
      await Promise.all([
        saveHomepageContent('hero_title', homepageData.hero_title),
        saveHomepageContent('hero_desc', homepageData.hero_desc),
        saveHomepageContent('missao', homepageData.missao),
        saveHomepageContent('visao', homepageData.visao),
        saveHomepageContent('valores', homepageData.valores),
        saveHomepageContent('noticias', JSON.stringify(noticiasList)),
        saveHomepageContent('servicos', JSON.stringify(servicesList)),
      ]);
      setHpSaved(true);
      setTimeout(() => setHpSaved(false), 3000);
      setApiMessage('Conteúdos institucionais atualizados com sucesso.');
    } catch (error) {
      setApiMessage('Erro ao guardar conteúdos.');
    }
  };
  
  const deleteUser = async (id) => {
    try {
      await api.delete(`/users/${id}`);
      setUsers((current) => current.filter((entry) => entry.id !== id));
      setApiMessage('Utilizador eliminado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Não foi possível eliminar o utilizador.');
    }
  };

  const deleteManager = async (id) => {
    try {
      await api.delete(`/users/managers/${id}`);
      setManagers((current) => current.filter((entry) => entry.id !== id));
      setApiMessage('Gestor eliminado com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Não foi possível eliminar o gestor.');
    }
  };

  const resolveTicket = async (id) => {
    try {
      const response = await api.put(`/tickets/${id}/status`, { estado: 'Resolvido' });
      setTickets((current) => current.map((entry) => (entry.id === id ? response.data.data : entry)));
      setApiMessage('Ticket marcado como resolvido com sucesso.');
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Nao foi possivel marcar o ticket como resolvido.');
    }
  };

  return (
    <>
      {selectedItem && (
        <SimpleDialog
          show={Boolean(selectedItem)}
          title={`Detalhes de ${selectedItem.role === 'Gestor' ? 'Gestor' : 'Cliente'}: ${selectedItem.name}`}
          onClose={() => setSelectedItem(null)}
        >
          <div className="d-grid gap-3 text-dark">
            {selectedItem.role === 'Gestor' ? (
              <>
                <div className="border-bottom border-secondary pb-2">
                  <h6 className="fw-bold mb-1 text-primary">Informações Básicas</h6>
                  <div className="row g-2 mt-1">
                    <div className="col-6 small"><strong>Username:</strong> {selectedItem.username}</div>
                    <div className="col-6 small"><strong>E-mail:</strong> {selectedItem.email}</div>
                    <div className="col-6 small"><strong>Telefone:</strong> {selectedItem.phone}</div>
                    <div className="col-6 small"><strong>Departamento:</strong> {selectedItem.department}</div>
                    <div className="col-6 small"><strong>Tamanho da Equipa:</strong> {selectedItem.team}</div>
                    <div className="col-6 small"><strong>Estado:</strong> {selectedItem.status}</div>
                  </div>
                </div>

                <div className="border-bottom border-secondary pb-2">
                  <h6 className="fw-bold mb-1 text-primary">Contactos de Segurança</h6>
                  <div className="row g-2 mt-1">
                    <div className="col-12 small">
                      <strong>Responsável de Segurança:</strong> {selectedItem.resp_seguranca_nome || 'Não definido'} 
                      {selectedItem.resp_seguranca_email && ` (${selectedItem.resp_seguranca_email})`}
                      {selectedItem.resp_seguranca_telefone && ` - ${selectedItem.resp_seguranca_telefone}`}
                    </div>
                    <div className="col-12 small mt-1">
                      <strong>Contacto Permanente (24/7):</strong> {selectedItem.contacto_perm_nome || 'Não definido'}
                      {selectedItem.contacto_perm_email && ` (${selectedItem.contacto_perm_email})`}
                      {selectedItem.contacto_perm_telefone && ` - ${selectedItem.contacto_perm_telefone}`}
                    </div>
                  </div>
                </div>

                <div>
                  <h6 className="fw-bold mb-1 text-primary">Clientes Associados</h6>
                  {(() => {
                    const assignedClients = users.filter((u) => Number(u.managerId) === Number(selectedItem.id));
                    if (assignedClients.length === 0) {
                      return <span className="small text-muted">Nenhum cliente associado a este gestor.</span>;
                    }
                    return (
                      <div className="d-grid gap-1 mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        {assignedClients.map((c) => (
                          <div key={c.id} className="p-2 border border-secondary rounded bg-dark text-light small d-flex justify-content-between align-items-center">
                            <span>{c.name} ({c.email})</span>
                            <span className="badge bg-secondary">Cliente</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : selectedItem.role === 'Utilizador' ? (
              <>
                <div className="border-bottom border-secondary pb-2">
                  <h6 className="fw-bold mb-1 text-success">Informações Básicas</h6>
                  <div className="row g-2 mt-1">
                    <div className="col-6 small"><strong>Username:</strong> {selectedItem.username}</div>
                    <div className="col-6 small"><strong>E-mail:</strong> {selectedItem.email}</div>
                    <div className="col-6 small"><strong>Telefone:</strong> {selectedItem.phone}</div>
                    <div className="col-6 small"><strong>Departamento:</strong> {selectedItem.department}</div>
                    <div className="col-6 small"><strong>Estado:</strong> {selectedItem.status}</div>
                    <div className="col-6 small d-flex align-items-center gap-1">
                      <strong className="text-nowrap">Gestor:</strong>
                      <select
                        className="form-select form-select-sm bg-dark text-light border-secondary py-0 px-1"
                        style={{ height: '24px', fontSize: '12px', width: 'auto', minWidth: '120px' }}
                        value={selectedItem.managerId || ''}
                        onChange={(e) => handleUpdateManager(selectedItem.id, e.target.value)}
                      >
                        <option value="">Nenhum</option>
                        {managers.map((mgr) => (
                          <option key={mgr.id} value={mgr.id}>
                            {mgr.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="border-bottom border-secondary pb-2">
                  <h6 className="fw-bold mb-1 text-success">Contactos de Segurança</h6>
                  <div className="row g-2 mt-1">
                    <div className="col-12 small">
                      <strong>Responsável de Segurança:</strong> {selectedItem.resp_seguranca_nome || 'Não definido'} 
                      {selectedItem.resp_seguranca_email && ` (${selectedItem.resp_seguranca_email})`}
                      {selectedItem.resp_seguranca_telefone && ` - ${selectedItem.resp_seguranca_telefone}`}
                    </div>
                    <div className="col-12 small mt-1">
                      <strong>Contacto Permanente (24/7):</strong> {selectedItem.contacto_perm_nome || 'Não definido'}
                      {selectedItem.contacto_perm_email && ` (${selectedItem.contacto_perm_email})`}
                      {selectedItem.contacto_perm_telefone && ` - ${selectedItem.contacto_perm_telefone}`}
                    </div>
                  </div>
                </div>

                <div>
                  <h6 className="fw-bold mb-1 text-success">Tickets / Incidentes do Cliente</h6>
                  {(() => {
                    const clientTickets = tickets.filter((t) => Number(t.createdBy) === Number(selectedItem.id));
                    if (clientTickets.length === 0) {
                      return <span className="small text-muted">Nenhum ticket submetido por este cliente.</span>;
                    }
                    return (
                      <div className="d-grid gap-1 mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        {clientTickets.map((t) => (
                          <div key={t.id} className="p-2 border border-secondary rounded bg-dark text-light small d-flex justify-content-between align-items-center">
                            <span>{t.title}</span>
                            <span className={`badge ${t.status === 'Resolvido' ? 'bg-success' : 'bg-warning text-dark'}`}>{t.status}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : (
              Object.entries(selectedItem).map(([key, value]) => {
                if (typeof value === 'object') return null;
                return (
                  <div className="detail-box" key={key}>
                    <div className="small text-muted text-capitalize">{key}</div>
                    <div>{String(value)}</div>
                  </div>
                );
              })
            )}
            <div className="d-flex justify-content-end mt-3 border-top pt-2">
              <button className="btn btn-outline-secondary" onClick={() => setSelectedItem(null)}>Fechar</button>
            </div>
          </div>
        </SimpleDialog>
      )}

      {viewingDoc && (
        <SimpleDialog show={Boolean(viewingDoc)} title={`Visualizar: ${viewingDoc.nome}`} description={`Ficheiro: ${viewingDoc.nome}`} onClose={() => setViewingDoc(null)}>
          <div className="mb-3">
            {(() => {
              if (!viewingDoc.caminho) return <p className="text-muted">Nenhum ficheiro associado.</p>;
              
              if (viewingDoc.caminho.startsWith('data:image/')) {
                return (
                  <div className="text-center p-2 bg-dark rounded border border-secondary">
                    <img src={viewingDoc.caminho} alt={viewingDoc.nome} style={{ maxWidth: '100%', maxHeight: '350px', objectFit: 'contain' }} />
                  </div>
                );
              }

              if (viewingDoc.caminho.startsWith('data:application/pdf')) {
                return (
                  <div className="bg-dark rounded border border-secondary" style={{ height: '400px' }}>
                    <iframe src={viewingDoc.caminho} title={viewingDoc.nome} width="100%" height="100%" style={{ border: 'none' }} />
                  </div>
                );
              }

              if (viewingDoc.caminho.startsWith('data:text/') || viewingDoc.caminho.startsWith('data:application/json')) {
                try {
                  const base64Content = viewingDoc.caminho.split(',')[1];
                  const decodedText = atob(base64Content);
                  return (
                    <pre className="p-3 bg-dark text-light border border-secondary rounded overflow-auto font-monospace" style={{ maxHeight: '350px', fontSize: '0.85rem' }}>
                      {decodedText}
                    </pre>
                  );
                } catch (e) {
                  return <p className="text-muted font-monospace">Erro ao ler ficheiro de texto.</p>;
                }
              }

              return (
                <div className="card bg-dark text-light p-3 border-secondary mb-3 font-monospace" style={{ fontSize: '0.85rem', minHeight: 180 }}>
                  <div className="border-bottom border-secondary pb-2 mb-3 d-flex justify-content-between align-items-center">
                    <span className="text-warning fw-bold">🛡️ LUMERA SECURE PROTOCOL</span>
                    <span className="badge bg-secondary text-capitalize">{viewingDoc.tipo}</span>
                  </div>
                  <div><strong>Documento:</strong> {viewingDoc.nome}</div>
                  <div><strong>Carregado por:</strong> {viewingDoc.uploader?.nome || 'Administrador'}</div>
                  <hr className="border-secondary" />
                  <div className="lh-lg text-muted small">
                    O formato deste documento não suporta pré-visualização direta. Use o botão abaixo para descarregar o ficheiro original.
                  </div>
                </div>
              );
            })()}
          </div>
          <div className="d-flex gap-2 justify-content-end">
            <button className="btn btn-outline-secondary" onClick={() => setViewingDoc(null)}>Fechar</button>
            <a
              href={viewingDoc.caminho.startsWith('data:') ? viewingDoc.caminho : `data:text/plain;charset=utf-8,${encodeURIComponent(`Documento: ${viewingDoc.nome}\nTipo: ${viewingDoc.tipo}\nRelatório de segurança.`)}`}
              download={viewingDoc.nome}
              className="btn btn-primary"
            >
              Descarregar Ficheiro
            </a>
          </div>
        </SimpleDialog>
      )}

      {/* dialogs */}
      <SimpleDialog
        show={Boolean(permissionsUser)}
        title={`Gerir Permissões: ${permissionsUser?.name}`}
        description="Selecione as áreas às quais o utilizador deve ter acesso. Remova a seleção para retirar o acesso."
        onClose={() => setPermissionsUser(null)}
      >
        <div className="d-grid gap-3 text-dark">
          {permissionsUser && (permissionsUser.role === 'Gestor' || permissionsUser.classe === 'manager') ? (
            <>
              <div className="border-bottom border-secondary pb-2">
                <h6 className="fw-bold mb-1 text-primary">Módulos de Acesso (Gestor)</h6>
                <p className="text-muted small mb-0">Ative ou desative os módulos operacionais autorizados para este gestor:</p>
              </div>
              <div className="row g-2">
                {[
                  { id: 'dashboard', label: 'Painel Geral (Dashboard)' },
                  { id: 'team', label: 'Minha Equipa' },
                  { id: 'users', label: 'Gestão de Clientes' },
                  { id: 'documents', label: 'Gestão de Documentos' },
                  { id: 'incidents', label: 'Gestão de Incidentes' },
                  { id: 'alerts', label: 'Alertas' },
                  { id: 'reports', label: 'Relatórios' },
                  { id: 'chat', label: 'Chat' },
                ].map((opt) => (
                  <div className="col-md-6" key={opt.id}>
                    <div className="p-2 border border-secondary rounded bg-light text-dark small d-flex align-items-center gap-2 cursor-pointer h-100">
                      <input
                        type="checkbox"
                        className="form-check-input m-0 cursor-pointer"
                        checked={tempPermissions.includes(opt.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTempPermissions([...tempPermissions, opt.id]);
                          } else {
                            setTempPermissions(tempPermissions.filter((x) => x !== opt.id));
                          }
                        }}
                        id={`perm-${opt.id}`}
                      />
                      <label htmlFor={`perm-${opt.id}`} className="m-0 fw-semibold cursor-pointer text-dark small">
                        {opt.label}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="border-bottom border-secondary pb-2">
                <h6 className="fw-bold mb-1 text-success">Módulos de Acesso (Cliente)</h6>
                <p className="text-muted small mb-0">Ative ou desative os módulos operacionais autorizados para este cliente:</p>
              </div>
              <div className="row g-2">
                {[
                  { id: 'dashboard', label: 'Painel Geral' },
                  { id: 'ativos', label: 'Ativos Tecnológicos' },
                  { id: 'incidentes', label: 'Incidentes & Pedidos' },
                  { id: 'ficheiros', label: 'Ficheiros & Evidências' },
                  { id: 'chat', label: 'Chat Operacional' },
                  { id: 'help', label: 'Centro de Ajuda' },
                ].map((opt) => (
                  <div className="col-md-6" key={opt.id}>
                    <div className="p-2 border border-secondary rounded bg-light text-dark small d-flex align-items-center gap-2 cursor-pointer h-100">
                      <input
                        type="checkbox"
                        className="form-check-input m-0 cursor-pointer"
                        checked={tempPermissions.includes(opt.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTempPermissions([...tempPermissions, opt.id]);
                          } else {
                            setTempPermissions(tempPermissions.filter((x) => x !== opt.id));
                          }
                        }}
                        id={`perm-${opt.id}`}
                      />
                      <label htmlFor={`perm-${opt.id}`} className="m-0 fw-semibold cursor-pointer text-dark small">
                        {opt.label}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="d-flex gap-2 justify-content-end mt-3 border-top pt-2">
            <button className="btn btn-outline-secondary" onClick={() => setPermissionsUser(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={saveUserPermissions}>Guardar Alterações</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showAddUserDialog} title="Adicionar Novo Cliente" description="Preencha os dados da empresa e dos contactos" onClose={() => setShowAddUserDialog(false)}>
        <div className="d-grid gap-2">
          <h6 className="fw-bold mb-0 mt-1">Conta de Acesso Cliente</h6>
          <input className="form-control" placeholder="Nome do Cliente (Nome da Empresa)" value={newUserData.name} onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })} />
          <input className="form-control" placeholder="Nome de utilizador (Login)" value={newUserData.username} onChange={(e) => setNewUserData({ ...newUserData, username: e.target.value })} />
          <input type="password" className="form-control" placeholder="Senha" value={newUserData.password} onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Cliente" value={newUserData.email} onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Cliente" value={newUserData.phone} onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })} />
          <input className="form-control" placeholder="Departamento" value={newUserData.department} onChange={(e) => setNewUserData({ ...newUserData, department: e.target.value })} />
          
          <select className="form-select" value={newUserData.id_empresa} onChange={(e) => setNewUserData({ ...newUserData, id_empresa: e.target.value })}>
            <option value="">Empresa Fiscal Associada (NIF)</option>
            {empresas.map((emp) => (
              <option key={emp.id_empresa} value={emp.id_empresa}>{emp.nome} ({emp.nif})</option>
            ))}
          </select>

          <select className="form-select" value={newUserData.managerId} onChange={(e) => setNewUserData({ ...newUserData, managerId: e.target.value })}>
            <option value="">Gestor operacional associado (opcional)</option>
            {managers.map((mgr) => (
              <option key={mgr.id} value={mgr.id}>{mgr.name}</option>
            ))}
          </select>

          <h6 className="fw-bold mb-0 mt-3 border-top pt-2">Responsável de Segurança</h6>
          <input className="form-control" placeholder="Nome do Responsável de Segurança" value={newUserData.resp_seguranca_nome} onChange={(e) => setNewUserData({ ...newUserData, resp_seguranca_nome: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Responsável de Segurança" value={newUserData.resp_seguranca_email} onChange={(e) => setNewUserData({ ...newUserData, resp_seguranca_email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Responsável de Segurança" value={newUserData.resp_seguranca_telefone} onChange={(e) => setNewUserData({ ...newUserData, resp_seguranca_telefone: e.target.value })} />

          <h6 className="fw-bold mb-0 mt-3 border-top pt-2">Contacto Permanente (24/7)</h6>
          <input className="form-control" placeholder="Nome do Contacto Permanente" value={newUserData.contacto_perm_nome} onChange={(e) => setNewUserData({ ...newUserData, contacto_perm_nome: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Contacto Permanente" value={newUserData.contacto_perm_email} onChange={(e) => setNewUserData({ ...newUserData, contacto_perm_email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Contacto Permanente" value={newUserData.contacto_perm_telefone} onChange={(e) => setNewUserData({ ...newUserData, contacto_perm_telefone: e.target.value })} />

          <div className="d-flex gap-2 justify-content-end mt-3 border-top pt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowAddUserDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={addUser}>Adicionar Cliente</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showAddManagerDialog} title="Adicionar Novo Gestor" description="Preencha os dados do novo gestor" onClose={() => setShowAddManagerDialog(false)}>
        <div className="d-grid gap-3">
          <input className="form-control" placeholder="Nome do Gestor" value={newManagerData.name} onChange={(e) => setNewManagerData({ ...newManagerData, name: e.target.value })} />
          <input className="form-control" placeholder="Nome de utilizador (Login)" value={newManagerData.username} onChange={(e) => setNewManagerData({ ...newManagerData, username: e.target.value })} />
          <input type="password" className="form-control" placeholder="Senha" value={newManagerData.password} onChange={(e) => setNewManagerData({ ...newManagerData, password: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Gestor" value={newManagerData.email} onChange={(e) => setNewManagerData({ ...newManagerData, email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Gestor" value={newManagerData.phone} onChange={(e) => setNewManagerData({ ...newManagerData, phone: e.target.value })} />
          <input className="form-control" placeholder="Departamento" value={newManagerData.department} onChange={(e) => setNewManagerData({ ...newManagerData, department: e.target.value })} />
          <input className="form-control" placeholder="Tamanho da equipa" value={newManagerData.teamSize} onChange={(e) => setNewManagerData({ ...newManagerData, teamSize: e.target.value })} />
          
          <h6 className="fw-bold mb-0 mt-3 border-top pt-2">Responsável de Segurança</h6>
          <input className="form-control" placeholder="Nome do Responsável de Segurança" value={newManagerData.resp_seguranca_nome} onChange={(e) => setNewManagerData({ ...newManagerData, resp_seguranca_nome: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Responsável de Segurança" value={newManagerData.resp_seguranca_email} onChange={(e) => setNewManagerData({ ...newManagerData, resp_seguranca_email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Responsável de Segurança" value={newManagerData.resp_seguranca_telefone} onChange={(e) => setNewManagerData({ ...newManagerData, resp_seguranca_telefone: e.target.value })} />

          <h6 className="fw-bold mb-0 mt-3 border-top pt-2">Contacto Permanente (24/7)</h6>
          <input className="form-control" placeholder="Nome do Contacto Permanente" value={newManagerData.contacto_perm_nome} onChange={(e) => setNewManagerData({ ...newManagerData, contacto_perm_nome: e.target.value })} />
          <input className="form-control" placeholder="E-mail do Contacto Permanente" value={newManagerData.contacto_perm_email} onChange={(e) => setNewManagerData({ ...newManagerData, contacto_perm_email: e.target.value })} />
          <input className="form-control" placeholder="Telefone do Contacto Permanente" value={newManagerData.contacto_perm_telefone} onChange={(e) => setNewManagerData({ ...newManagerData, contacto_perm_telefone: e.target.value })} />

          <div className="d-flex gap-2 justify-content-end mt-3 border-top pt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowAddManagerDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={addManager}>Adicionar Gestor</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showAddDocDialog} title="Registar Documento" description="Preencha as informações do documento" onClose={() => setShowAddDocDialog(false)}>
        <div className="d-grid gap-3">
          <div>
            <label className="form-label mb-1 small text-muted">Selecionar Ficheiro</label>
            <input
              type="file"
              className="form-control"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const mockCaminho = `/uploads/${file.name.replace(/\s+/g, '_')}_${Date.now()}`;
                  setNewDocData({
                    ...newDocData,
                    nome: file.name,
                    caminho: mockCaminho
                  });
                }
              }}
            />
          </div>
          <div>
            <label className="form-label mb-1 small text-muted">Nome do Documento</label>
            <input className="form-control" placeholder="Nome do documento (Ex: Auditoria_Rede.pdf)" value={newDocData.nome} onChange={(e) => setNewDocData({ ...newDocData, nome: e.target.value })} />
          </div>
          
          <select className="form-select" value={newDocData.tipo} onChange={(e) => setNewDocData({ ...newDocData, tipo: e.target.value })}>
            <option value="documentacao">Documentação Interna</option>
            <option value="pentest">Relatório Pen Test</option>
            <option value="evidencia">Outras Evidências</option>
            <option value="ativo">Inventário de Ativos</option>
          </select>

          <select className="form-select" value={newDocData.id_empresa} onChange={(e) => setNewDocData({ ...newDocData, id_empresa: e.target.value })}>
            <option value="">Associar a Cliente (opcional)</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>

          <div className="d-flex gap-2 justify-content-end">
            <button className="btn btn-outline-secondary" onClick={() => setShowAddDocDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={addDocument}>Guardar Documento</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={show2FADialog} title="Autenticação de Dois Fatores" description="Configure a autenticação de dois fatores" onClose={() => setShow2FADialog(false)}>
        <div className="d-grid gap-3">
          <label className="settings-inline"><span>Ativar 2FA</span><input type="checkbox" checked={twoFAConfig.enabled} onChange={(e) => setTwoFAConfig({ ...twoFAConfig, enabled: e.target.checked })} /></label>
          <select className="form-select" value={twoFAConfig.method} onChange={(e) => setTwoFAConfig({ ...twoFAConfig, method: e.target.value })}>
            <option>Aplicação autenticadora</option>
            <option>SMS</option>
            <option>Email</option>
          </select>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showPasswordDialog} title="Política de Senhas" description="Defina os requisitos de palavra-passe" onClose={() => setShowPasswordDialog(false)}>
        <div className="d-grid gap-3">
          <input className="form-control" value={passwordConfig.minLength} onChange={(e) => setPasswordConfig({ ...passwordConfig, minLength: e.target.value })} placeholder="Comprimento mínimo" />
          <label className="settings-inline"><span>Requer letras maiúsculas</span><input type="checkbox" checked={passwordConfig.requireUppercase} onChange={(e) => setPasswordConfig({ ...passwordConfig, requireUppercase: e.target.checked })} /></label>
          <label className="settings-inline"><span>Requer números</span><input type="checkbox" checked={passwordConfig.requireNumbers} onChange={(e) => setPasswordConfig({ ...passwordConfig, requireNumbers: e.target.checked })} /></label>
          <input className="form-control" value={passwordConfig.expirationDays} onChange={(e) => setPasswordConfig({ ...passwordConfig, expirationDays: e.target.value })} placeholder="Expiração em dias" />
        </div>
      </SimpleDialog>

      <SimpleDialog show={showBackupDialog} title="Backup Automático" description="Configure a frequência de backup" onClose={() => setShowBackupDialog(false)}>
        <div className="d-grid gap-3">
          <select className="form-select" value={backupConfig.frequency} onChange={(e) => setBackupConfig({ ...backupConfig, frequency: e.target.value })}>
            <option>Diário</option>
            <option>Semanal</option>
            <option>Mensal</option>
          </select>
          <input className="form-control" value={backupConfig.time} onChange={(e) => setBackupConfig({ ...backupConfig, time: e.target.value })} placeholder="Hora" />
          <input className="form-control" value={backupConfig.retention} onChange={(e) => setBackupConfig({ ...backupConfig, retention: e.target.value })} placeholder="Retenção em dias" />
        </div>
      </SimpleDialog>

      <SimpleDialog show={showNotificationsDialog} title="Notificações de Segurança" description="Gerir canais de notificação" onClose={() => setShowNotificationsDialog(false)}>
        <div className="d-grid gap-3">
          <label className="settings-inline"><span>Email</span><input type="checkbox" checked={notificationConfig.email} onChange={(e) => setNotificationConfig({ ...notificationConfig, email: e.target.checked })} /></label>
          <label className="settings-inline"><span>SMS</span><input type="checkbox" checked={notificationConfig.sms} onChange={(e) => setNotificationConfig({ ...notificationConfig, sms: e.target.checked })} /></label>
          <label className="settings-inline"><span>Push</span><input type="checkbox" checked={notificationConfig.push} onChange={(e) => setNotificationConfig({ ...notificationConfig, push: e.target.checked })} /></label>
        </div>
      </SimpleDialog>

      <DashboardLayout
        user={user}
        title="Dashboard do Administrador"
        subtitle="Visão geral do sistema de segurança"
        menuItems={menuItems}
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        onLogout={onLogout}
        alertCount={alerts.length}
      >
        {apiMessage ? <div className="alert alert-info py-2">{apiMessage}</div> : null}

        {activeMenu === 'dashboard' ? (
          <>
            <div className="row g-4 mb-4">
              {stats.map((stat) => (
                <div className="col-md-6 col-xl-3" key={stat.title}>
                  <div className="card shadow-sm border-0 h-100">
                    <div className="card-body">
                      <div className="text-muted small mb-2">{stat.title}</div>
                      <div className="fs-3 fw-semibold">{stat.value}</div>
                      <div className={`small mt-2 ${stat.tone}`}>{stat.change} vs semana passada</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card shadow-sm border-0 mb-4">
              <div className="card-body">
                <h3 className="h5 mb-1">Alertas Recentes</h3>
                <p className="text-muted small mb-4">Atividade de segurança em tempo real</p>
                <div className="d-grid gap-3">
                  {alerts.slice(0, 4).map((alert) => (
                    <div className="alert-row" key={alert.id}>
                      <span className={`alert-dot ${alert.type === 'Crítico' ? 'critical' : alert.type === 'Aviso' ? 'warning' : 'info'}`} />
                      <div className="flex-grow-1">
                        <div>{alert.message}</div>
                        <div className="small text-muted mt-1">{alert.source} • {alert.time}</div>
                      </div>
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(alert)}>Investigar</button>
                    </div>
                  ))}
                </div>

                <div className="text-center mt-3 pt-2 border-top">
                  <button className="btn btn-sm btn-link text-primary text-decoration-none fw-semibold" onClick={() => setActiveMenu('alerts')}>
                    Ver mais <i className="bi bi-arrow-right ms-1"></i>
                  </button>
                </div>
              </div>
            </div>

            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h3 className="h5 mb-3">Nova Empresa Fiscal</h3>
                <form className="row g-2 mb-4" onSubmit={submitEmpresa}>
                  <div className="col-md-5"><input className="form-control" placeholder="Nome da empresa" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                  <div className="col-md-5"><input className="form-control" placeholder="NIF (9 dígitos)" maxLength={9} value={form.nif} onChange={(e) => setForm({ ...form, nif: e.target.value.replace(/\D/g, '').slice(0, 9) })} /></div>
                  <div className="col-md-2 d-grid"><button className="btn btn-success" type="submit">Guardar</button></div>
                </form>
                <h4 className="h6 mb-3">Empresas Registadas</h4>
                {loading ? <p className="mb-0">A carregar...</p> : (
                  <ul className="list-group">
                    {empresas.map((empresa) => (
                      <li key={empresa.id_empresa} className="list-group-item d-flex justify-content-between">
                        <span>{empresa.nome}</span>
                        <span className="text-muted">{empresa.nif}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        ) : null}

        {activeMenu === 'monitoring' ? (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h3 className="h5 mb-1">Monitorização do Sistema</h3>
                <p className="text-muted small mb-0">
                  {monitoringData
                    ? `Última atualização: ${new Date().toLocaleTimeString('pt-PT')}`
                    : 'A carregar...'}
                </p>
              </div>
              <div className="d-flex gap-2 align-items-center">
                <div className="form-check form-switch mb-0 me-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="autoRefreshToggle"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                  />
                  <label className="form-check-label small" htmlFor="autoRefreshToggle">
                    Auto-refresh (30s)
                  </label>
                </div>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => { setMonitoringLoading(true); api.get('/monitoring/status').then(r => setMonitoringData(r.data.data)).catch(() => {}).finally(() => setMonitoringLoading(false)); }}
                  disabled={monitoringLoading}
                >
                  {monitoringLoading ? '...' : '↻ Atualizar'}
                </button>
              </div>
            </div>

            {monitoringError ? (
              <div className="alert alert-danger">{monitoringError}</div>
            ) : monitoringLoading && !monitoringData ? (
              <div className="text-center py-5 text-muted">A carregar dados de monitorização...</div>
            ) : monitoringData ? (
              <>
                <div className="row g-3 mb-4">
                  {[
                    {
                      title: 'Utilizadores Online',
                      value: `${monitoringData.utilizadores.online}/${monitoringData.utilizadores.total}`,
                      sub: `${monitoringData.utilizadores.gestoresOnline}/${monitoringData.utilizadores.gestoresTotal} gestores online`,
                      color: 'text-success',
                    },
                    {
                      title: 'Tickets Abertos',
                      value: monitoringData.tickets.abertos,
                      sub: `${monitoringData.tickets.emCurso} em curso · ${monitoringData.tickets.fechados} fechados`,
                      color: monitoringData.tickets.abertos > 10 ? 'text-danger' : 'text-warning',
                    },
                    {
                      title: 'Eventos Hoje',
                      value: monitoringData.logs.eventosHoje,
                      sub: `${monitoringData.logs.loginsSuccessHoje} logins · ${monitoringData.logs.loginsFalhadosHoje} falhados`,
                      color: monitoringData.logs.loginsFalhadosHoje > 5 ? 'text-danger' : 'text-success',
                    },
                    {
                      title: 'Taxa de Resolução',
                      value: `${monitoringData.tickets.taxaResolucao}%`,
                      sub: `${monitoringData.tickets.total} tickets no total`,
                      color: monitoringData.tickets.taxaResolucao >= 70 ? 'text-success' : 'text-warning',
                    },
                  ].map(({ title, value, sub, color }) => (
                    <div className="col-md-6 col-xl-3" key={title}>
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <div className="text-muted small mb-2">{title}</div>
                          <div className={`fs-3 fw-semibold ${color}`}>{value}</div>
                          <div className="small text-muted mt-2">{sub}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
  
                <div className="row g-3">
                  <div className="col-lg-4">
                    <div className="card shadow-sm border-0 h-100">
                      <div className="card-body">
                        <h6 className="fw-semibold mb-3">Estado dos Serviços</h6>
                        <div className="d-grid gap-2">
                          {monitoringData.servicos.map((s) => (
                            <div key={s.nome} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                              <div>
                                <div className="fw-medium small">{s.nome}</div>
                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>{s.descricao}</div>
                              </div>
                              <span className={`badge ${s.estado === 'online' ? 'text-bg-success' : s.estado === 'degradado' ? 'text-bg-warning' : 'text-bg-danger'}`}>
                                {s.estado === 'online' ? 'Online' : s.estado === 'degradado' ? 'Degradado' : 'Offline'}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 d-flex align-items-center gap-2">
                          <span className="badge text-bg-success rounded-pill" style={{ width: 10, height: 10, padding: 0 }}>&nbsp;</span>
                          <span className="small text-muted">Todos os serviços operacionais</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-lg-8">
                    <div className="card shadow-sm border-0 h-100">
                      <div className="card-body">
                        <h6 className="fw-semibold mb-3">Eventos Recentes</h6>
                        {monitoringData.ultimosEventos.length === 0 ? (
                           <p className="text-muted small">Sem eventos registados.</p>
                        ) : (
                          <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                              <thead className="table-light">
                                <tr>
                                  <th style={{ width: 130 }}>Hora</th>
                                  <th style={{ width: 60 }}>Origem</th>
                                  <th>Evento</th>
                                  <th style={{ width: 80 }}>Nível</th>
                                </tr>
                              </thead>
                              <tbody>
                                {monitoringData.ultimosEventos.map((ev) => {
                                  const nivelBadge = ev.nivel === 'Info'
                                    ? 'text-bg-success'
                                    : ev.nivel === 'Aviso'
                                    ? 'text-bg-warning'
                                    : 'text-bg-danger';
                                  return (
                                    <tr key={ev.id_log}>
                                      <td className="text-muted small text-nowrap">
                                        {new Date(ev.created_at).toLocaleTimeString('pt-PT')}
                                      </td>
                                      <td>
                                        <span className="badge text-bg-secondary">{ev.origem}</span>
                                      </td>
                                      <td className="small">{ev.evento}</td>
                                      <td>
                                        <span className={`badge ${nivelBadge}`}>{ev.nivel}</span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        {activeMenu === 'tickets' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-1">Tickets dos Clientes</h3>
              <p className="text-muted small mb-4">Todos os tickets abertos no sistema</p>
              <div className="d-grid gap-3">
                {tickets.map((ticket) => (
                  <div className="admin-list-row" key={ticket.id}>
                    <div className="flex-grow-1">
                      <div className="fw-medium">#{ticket.id} - {ticket.title}</div>
                      <div className="small text-muted">Cliente: {ticket.requester || 'N/A'} | Prioridade: {ticket.priority}</div>
                    </div>
                    <span className="badge text-bg-secondary">{ticket.status}</span>
                    <div className="d-flex gap-2">
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(ticket)}>Ver Detalhes</button>
                      {ticket.status !== 'Resolvido' ? (
                        <button className="btn btn-sm btn-outline-success" onClick={() => resolveTicket(ticket.id)}>Marcar Resolvido</button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'stats' ? (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h3 className="h5 mb-0">Estatísticas do Sistema</h3>
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={statsLoading}
                onClick={() => { setStatsLoading(true); api.get('/stats/summary').then(r => setStatsData(r.data.data)).catch(() => {}).finally(() => setStatsLoading(false)); }}
              >
                {statsLoading ? '...' : '↻ Atualizar'}
              </button>
            </div>

            {statsLoading && !statsData ? (
              <div className="text-center py-5 text-muted">A calcular estatísticas...</div>
            ) : statsData ? (() => {
              const totalTickets = statsData.ticketsPorEstado.reduce((s, r) => s + r.count, 0);
              const totalPrioridade = statsData.ticketsPorPrioridade.reduce((s, r) => s + r.count, 0);
              const totalUsers = statsData.utilizadoresPorClasse.reduce((s, r) => s + r.count, 0);
              const maxTicketDia = Math.max(1, ...statsData.ticketsPorDia.map(r => r.total));
              const maxLogDia = Math.max(1, ...statsData.logsPorDia.map(r => r.total));

              const estadoCores = { 'Aberto': 'bg-danger', 'Em Curso': 'bg-warning', 'Fechado': 'bg-success' };
              const prioridadeCores = { 'Baixa': 'bg-success', 'Média': 'bg-info', 'Alta': 'bg-warning', 'Crítica': 'bg-danger' };
              const classeCores = { admin: 'bg-primary', manager: 'bg-info', user: 'bg-secondary' };
              const classeLabels = { admin: 'Administradores', manager: 'Gestores', user: 'Utilizadores' };

              return (
                <>
                  <div className="row g-3 mb-4">
                    {[
                      { label: 'Total Utilizadores', value: statsData.kpis.totalUsers, sub: 'na plataforma', color: 'text-primary' },
                      { label: 'Taxa de Resolução', value: `${statsData.kpis.taxaResolucao}%`, sub: 'tickets fechados', color: statsData.kpis.taxaResolucao >= 70 ? 'text-success' : 'text-warning' },
                      { label: 'MTTR Médio', value: statsData.kpis.mttr || '—', sub: 'tempo de resolução', color: 'text-info' },
                      { label: 'Falhas de Login Hoje', value: `${statsData.kpis.taxaFalhasLogin}%`, sub: `${statsData.kpis.loginsFalhadosHoje} de ${statsData.kpis.loginsHoje + statsData.kpis.loginsFalhadosHoje} tentativas`, color: statsData.kpis.taxaFalhasLogin > 20 ? 'text-danger' : 'text-success' },
                    ].map(({ label, value, sub, color }) => (
                      <div className="col-md-6 col-xl-3" key={label}>
                        <div className="card shadow-sm border-0 h-100">
                          <div className="card-body">
                            <div className="text-muted small mb-1">{label}</div>
                            <div className={`fs-2 fw-bold ${color}`}>{value}</div>
                            <div className="text-muted small mt-1">{sub}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-lg-4">
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <h6 className="fw-semibold mb-3">Tickets por Estado</h6>
                          {totalTickets === 0 ? <p className="text-muted small">Sem tickets.</p> : (
                            <div className="d-grid gap-3">
                              {statsData.ticketsPorEstado.map(({ estado, count }) => (
                                <div key={estado}>
                                  <div className="d-flex justify-content-between small mb-1">
                                    <span>{estado}</span>
                                    <span className="fw-semibold">{count} <span className="text-muted fw-normal">({Math.round(count / totalTickets * 100)}%)</span></span>
                                  </div>
                                  <div className="progress" style={{ height: 8 }}>
                                    <div className={`progress-bar ${estadoCores[estado] || 'bg-secondary'}`} style={{ width: `${Math.round(count / totalTickets * 100)}%` }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="text-muted small mt-3">Total: {totalTickets} tickets</div>
                        </div>
                      </div>
                    </div>

                    <div className="col-lg-4">
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <h6 className="fw-semibold mb-3">Tickets por Prioridade</h6>
                          {totalPrioridade === 0 ? <p className="text-muted small">Sem tickets.</p> : (
                            <div className="d-grid gap-3">
                              {['Crítica', 'Alta', 'Média', 'Baixa'].map((pri) => {
                                const item = statsData.ticketsPorPrioridade.find(r => r.prioridade === pri);
                                const count = item?.count || 0;
                                return (
                                  <div key={pri}>
                                    <div className="d-flex justify-content-between small mb-1">
                                      <span>{pri}</span>
                                      <span className="fw-semibold">{count} <span className="text-muted fw-normal">({Math.round(count / totalPrioridade * 100)}%)</span></span>
                                    </div>
                                    <div className="progress" style={{ height: 8 }}>
                                      <div className={`progress-bar ${prioridadeCores[pri] || 'bg-secondary'}`} style={{ width: `${Math.round(count / totalPrioridade * 100)}%` }} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="col-lg-4">
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <h6 className="fw-semibold mb-3">Utilizadores por Tipo</h6>
                          {totalUsers === 0 ? <p className="text-muted small">Sem utilizadores.</p> : (
                            <div className="d-grid gap-3">
                              {statsData.utilizadoresPorClasse.map(({ classe, count }) => (
                                <div key={classe}>
                                  <div className="d-flex justify-content-between small mb-1">
                                    <span>{classeLabels[classe] || classe}</span>
                                    <span className="fw-semibold">{count}</span>
                                  </div>
                                  <div className="progress" style={{ height: 8 }}>
                                    <div className={`progress-bar ${classeCores[classe] || 'bg-secondary'}`} style={{ width: `${Math.round(count / totalUsers * 100)}%` }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {statsData.utilizadoresPorDept.length > 0 && (
                            <>
                              <h6 className="fw-semibold mt-4 mb-2" style={{ fontSize: '0.8rem' }}>Por Departamento</h6>
                              {statsData.utilizadoresPorDept.map(({ departamento, count }) => (
                                <div key={departamento} className="d-flex justify-content-between small py-1 border-bottom">
                                  <span className="text-truncate me-2">{departamento}</span>
                                  <span className="fw-semibold text-nowrap">{count}</span>
                                </div>
                              ))}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-lg-6">
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <h6 className="fw-semibold mb-3">Tickets criados — últimos 7 dias</h6>
                          {statsData.ticketsPorDia.length === 0 ? (
                            <p className="text-muted small">Sem atividade recente.</p>
                          ) : (
                            <div className="d-grid gap-2">
                              {statsData.ticketsPorDia.map(({ dia, total }) => (
                                <div key={dia} className="d-flex align-items-center gap-2">
                                  <span className="text-muted small" style={{ width: 42, flexShrink: 0 }}>{dia}</span>
                                  <div className="flex-grow-1 bg-light rounded" style={{ height: 20 }}>
                                    <div
                                      className="bg-primary rounded"
                                      style={{ height: 20, width: `${Math.round(total / maxTicketDia * 100)}%`, minWidth: total > 0 ? 4 : 0, transition: 'width .3s' }}
                                    />
                                  </div>
                                  <span className="fw-semibold small" style={{ width: 24, flexShrink: 0 }}>{total}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="col-lg-6">
                      <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                          <h6 className="fw-semibold mb-3">Atividade de login — últimos 7 dias</h6>
                          {statsData.logsPorDia.length === 0 ? (
                            <p className="text-muted small">Sem atividade recente.</p>
                          ) : (
                            <div className="d-grid gap-2">
                              {statsData.logsPorDia.map(({ dia, loginsOk, loginsFail }) => {
                                const tot = loginsOk + loginsFail || 1;
                                return (
                                  <div key={dia} className="d-flex align-items-center gap-2">
                                    <span className="text-muted small" style={{ width: 42, flexShrink: 0 }}>{dia}</span>
                                    <div className="flex-grow-1 bg-light rounded overflow-hidden" style={{ height: 20 }}>
                                      <div className="d-flex h-100" style={{ width: `${Math.round((loginsOk + loginsFail) / maxLogDia * 100)}%` }}>
                                        <div className="bg-success" style={{ width: `${Math.round(loginsOk / tot * 100)}%` }} />
                                        <div className="bg-danger" style={{ width: `${Math.round(loginsFail / tot * 100)}%` }} />
                                      </div>
                                    </div>
                                    <span className="small text-nowrap" style={{ width: 60, flexShrink: 0 }}>
                                      <span className="text-success">{loginsOk}</span>
                                      <span className="text-muted"> / </span>
                                      <span className="text-danger">{loginsFail}</span>
                                    </span>
                                  </div>
                                );
                              })}
                              <div className="d-flex gap-3 mt-1">
                                <span className="small"><span className="text-success fw-semibold">■</span> Sucesso</span>
                                <span className="small"><span className="text-danger fw-semibold">■</span> Falhado</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })() : <div className="text-center py-5 text-muted">Sem dados disponíveis.</div>}
          </div>
        ) : null}

        {activeMenu === 'users' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Todos os Clientes</h3>
                  <p className="text-muted small mb-0">Clientes ativos no sistema</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddUserDialog(true)}>Adicionar Cliente</button>
              </div>
              <div className="d-grid gap-3">
                {users.map((item) => (
                  <div className="admin-list-row" key={item.id}>
                    <div className="list-avatar user" style={item.permissao_revogada ? { background: '#64748b' } : {}}>{item.name.charAt(0)}</div>
                    <div className="flex-grow-1">
                      <div className="fw-medium d-flex align-items-center gap-2">
                        {item.name}
                        {item.permissao_revogada && <span className="badge bg-danger small" style={{ fontSize: '0.65rem' }}>Revogado</span>}
                      </div>
                      <div className="small text-muted">{item.email}</div>
                      <div className="small text-muted">Utilizador: {item.username}</div>
                      {item.managerId ? (
                        <div className="small text-muted">Gestor: {managers.find((mgr) => mgr.id === item.managerId)?.name || 'ID ' + item.managerId}</div>
                      ) : null}
                    </div>
                    <span className="badge text-bg-secondary">{item.role}</span>
                    <div className="small text-muted">{item.lastActive}</div>
                    <div className="d-flex gap-2">
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(item)}>Ver Detalhes</button>
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => {
                          setPermissionsUser(item);
                          const allowed = item.permissions ? item.permissions.split(',') : ['dashboard', 'ativos', 'incidentes', 'ficheiros', 'chat', 'help'];
                          setTempPermissions(allowed);
                        }}
                      >
                        Gerir Acessos
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => deleteUser(item.id)}>Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'managers' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Todos os Gestores</h3>
                  <p className="text-muted small mb-0">Gestores ativos e as suas equipas</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddManagerDialog(true)}>Adicionar Gestor</button>
              </div>
              <div className="d-grid gap-3">
                {managers.map((item) => (
                  <div className="admin-list-row" key={item.id}>
                    <div className="list-avatar manager" style={item.permissao_revogada ? { background: '#64748b' } : {}}>{item.name.charAt(0)}</div>
                    <div className="flex-grow-1">
                      <div className="fw-medium d-flex align-items-center gap-2">
                        {item.name}
                        {item.permissao_revogada && <span className="badge bg-danger small" style={{ fontSize: '0.65rem' }}>Revogado</span>}
                      </div>
                      <div className="small text-muted">{item.email}</div>
                      <div className="small text-muted">Utilizador: {item.username}</div>
                      <div className="small text-muted">Departamento: {item.department}</div>
                    </div>
                    <div className="text-center small"><div className="text-muted">Equipa</div><div className="fw-semibold">{item.team}</div></div>
                    <div className="text-center small"><div className="text-muted">Estado</div><div className="fw-semibold">{item.status}</div></div>
                    <div className="d-flex gap-2">
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(item)}>Ver Detalhes</button>
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => {
                          setPermissionsUser(item);
                          const allowed = item.permissions ? item.permissions.split(',') : ['dashboard', 'team', 'users', 'documents', 'incidents', 'alerts', 'reports', 'chat'];
                          setTempPermissions(allowed);
                        }}
                      >
                        Gerir Acessos
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => deleteManager(item.id)}>Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'documents' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Gestão de Documentos</h3>
                  <p className="text-muted small mb-0">Listagem de relatórios, evidências e inventários de ativos do sistema</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddDocDialog(true)}>Registar Documento</button>
              </div>
              
              {docsLoading ? <p className="text-muted text-center py-4">A carregar documentos...</p> : documents.length === 0 ? (
                <p className="text-muted text-center py-4">Sem documentos registados.</p>
              ) : (
                <div className="d-grid gap-3">
                  {documents.map((doc) => (
                    <div className="admin-list-row" key={doc.id_documento}>
                      <div className="list-avatar bg-info"><i className="bi bi-file-earmark-text text-white"></i></div>
                      <div className="flex-grow-1">
                        <div className="fw-medium">{doc.nome}</div>
                        <div className="small text-muted">
                          Tipo: <span className="text-capitalize">{doc.tipo === 'pentest' ? 'Pen Test' : doc.tipo === 'ativo' ? 'Inventário Ativos' : doc.tipo === 'evidencia' ? 'Evidência' : 'Documentação'}</span>
                          {doc.empresa ? ` • Cliente: ${doc.empresa.nome}` : ''}
                          {doc.uploader ? ` • Por: ${doc.uploader.nome}` : ''}
                        </div>
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-sm btn-outline-primary" onClick={() => setViewingDoc(doc)}>Abrir</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteDocument(doc.id_documento)}>Eliminar</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {activeMenu === 'alerts' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-1">Todos os Alertas</h3>
              <p className="text-muted small mb-4">Histórico completo de alertas de segurança</p>
              <div className="d-grid gap-3">
                {alerts.map((alert) => (
                  <div className="alert-row" key={alert.id}>
                    <span className={`alert-dot ${alert.type === 'Crítico' ? 'critical' : alert.type === 'Aviso' ? 'warning' : 'info'}`} />
                    <div className="flex-grow-1">
                      <div>{alert.message}</div>
                      <div className="small text-muted mt-1">{alert.source} • {alert.time}</div>
                    </div>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(alert)}>Investigar</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'logs' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h5 mb-0">Logs de Autenticação e Registo</h3>
                <div className="d-flex gap-2">
                  {[
                    { value: 'todos', label: 'Todos' },
                    { value: 'login', label: 'Login' },
                    { value: 'user', label: 'Registo' },
                    { value: 'manager', label: 'Gestores' },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      className={`btn btn-sm ${logsFilter === value ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => setLogsFilter(value)}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setLogsFilter(logsFilter)}
                    title="Atualizar"
                  >
                    &#x21bb;
                  </button>
                </div>
              </div>
              {logsLoading ? (
                <div className="text-center py-4 text-muted">A carregar logs...</div>
              ) : logs.length === 0 ? (
                <div className="text-center py-4 text-muted">Sem logs para este filtro.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Data/Hora</th>
                        <th>Origem</th>
                        <th>Utilizador</th>
                        <th>Evento</th>
                        <th>Nível</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => {
                        const nivelBadge = log.nivel === 'Info'
                          ? 'text-bg-success'
                          : log.nivel === 'Aviso'
                          ? 'text-bg-warning'
                          : 'text-bg-danger';
                        const dt = new Date(log.created_at);
                        const dateStr = dt.toLocaleDateString('pt-PT');
                        const timeStr = dt.toLocaleTimeString('pt-PT');
                        return (
                          <tr key={log.id_log}>
                            <td className="text-nowrap small">
                              <div>{dateStr}</div>
                              <div className="text-muted">{timeStr}</div>
                            </td>
                            <td><span className="badge text-bg-secondary">{log.origem}</span></td>
                            <td className="small">{log.actor_username || '—'}</td>
                            <td>{log.evento}</td>
                            <td><span className={`badge ${nivelBadge}`}>{log.nivel}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {activeMenu === 'reports' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Relatórios</h3>
                  <p className="text-muted small mb-0">Exportação de dados operacionais em CSV e relatório executivo imprimível</p>
                </div>
              </div>
              <div className="d-grid gap-3">
                {[
                  {
                    tipo: 'executivo',
                    nome: 'Relatório Executivo',
                    descricao: 'Sumário consolidado de utilizadores, tickets e autenticação',
                    badge: 'HTML',
                    badgeColor: 'text-bg-primary',
                    btnLabel: 'Abrir',
                  },
                  {
                    tipo: 'utilizadores',
                    nome: 'Utilizadores',
                    descricao: 'Lista completa de utilizadores com estado e tickets',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                  {
                    tipo: 'gestores',
                    nome: 'Gestores',
                    descricao: 'Lista de gestores com departamento e dimensão de equipa',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                  {
                    tipo: 'tickets',
                    nome: 'Tickets de Suporte',
                    descricao: 'Histórico de tickets com prioridade, estado e responsável',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                  {
                    tipo: 'logs',
                    nome: 'Logs de Autenticação',
                    descricao: 'Histórico de logins e registos (últimos 500 eventos)',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                ].map(({ tipo, nome, descricao, badge, badgeColor, btnLabel }) => (
                  <div className="settings-row" key={tipo}>
                    <div>
                      <div className="fw-medium">{nome}</div>
                      <div className="small text-muted">{descricao}</div>
                    </div>
                    <div className="d-flex gap-2 align-items-center">
                      <span className={`badge ${badgeColor}`}>{badge}</span>
                      <button
                        className="btn btn-outline-primary btn-sm"
                        disabled={reportLoading === tipo}
                        onClick={() => handleExportReport(tipo)}
                      >
                        {reportLoading === tipo ? 'A gerar...' : btnLabel}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'chat' ? <AdminChatSection user={user} managers={managers} /> : null}

        {activeMenu === 'settings' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-4">Configurações Globais</h3>
              <div className="d-grid gap-3">
                {[
                  { title: 'Autenticação Multi-Fator (2FA)', desc: 'Forçar 2FA e configurar canal de envio de tokens', action: () => setShow2FADialog(true) },
                  { title: 'Requisitos de Palavra-Passe', desc: 'Comprimento mínimo, caracteres especiais e expiração', action: () => setShowPasswordDialog(true) },
                  { title: 'Backup do Sistema', desc: 'Frequência de salvaguarda, hora e tempo de retenção de dados', action: () => setShowBackupDialog(true) },
                  { title: 'Notificações de Alertas', desc: 'Gerir alertas via email, SMS e push notifications', action: () => setShowNotificationsDialog(true) },
                ].map(({ title, desc, action }) => (
                  <div className="settings-row" key={title}>
                    <div>
                      <div className="fw-medium">{title}</div>
                      <div className="small text-muted">{desc}</div>
                    </div>
                    <button className="btn btn-sm btn-outline-primary" onClick={action}>Configurar</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'homepage' ? (
          <div className="card shadow-sm border-0 bg-white text-dark">
            <div className="card-body">
              <h4 className="fw-bold text-primary mb-1">Edição Dinâmica da Página Principal</h4>
              <p className="text-muted small mb-4">Atualize as secções institucionais da HomePage de forma simples, estruturada e sem introduzir código manual.</p>
              
              <div className="d-grid gap-4">
                {/* Secção Hero */}
                <div className="p-3 border rounded bg-light">
                  <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">Secção Principal (Hero Banner)</h6>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">Título Principal (Hero Title)</label>
                    <input className="form-control bg-white text-dark border-secondary" value={homepageData.hero_title} onChange={(e) => setHomepageData({ ...homepageData, hero_title: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold text-dark">Descrição Principal (Hero Description)</label>
                    <textarea rows="3" className="form-control bg-white text-dark border-secondary" value={homepageData.hero_desc} onChange={(e) => setHomepageData({ ...homepageData, hero_desc: e.target.value })}></textarea>
                  </div>
                </div>

                {/* Secção Apresentação */}
                <div className="p-3 border rounded bg-light">
                  <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">Apresentação da Empresa</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">Missão</label>
                      <textarea rows="4" className="form-control bg-white text-dark border-secondary" value={homepageData.missao} onChange={(e) => setHomepageData({ ...homepageData, missao: e.target.value })}></textarea>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">Visão</label>
                      <textarea rows="4" className="form-control bg-white text-dark border-secondary" value={homepageData.visao} onChange={(e) => setHomepageData({ ...homepageData, visao: e.target.value })}></textarea>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">Valores</label>
                      <textarea rows="4" className="form-control bg-white text-dark border-secondary" value={homepageData.valores} onChange={(e) => setHomepageData({ ...homepageData, valores: e.target.value })}></textarea>
                    </div>
                  </div>
                </div>

                {/* Secção Serviços */}
                <div className="p-3 border rounded bg-light">
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark m-0">Serviços Disponibilizados</h6>
                    <button className="btn btn-sm btn-outline-primary fw-semibold" onClick={handleAddService}>+ Adicionar Serviço</button>
                  </div>
                  
                  {servicesList.length === 0 ? (
                    <p className="text-muted small my-2">Nenhum serviço configurado de momento.</p>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {servicesList.map((svc, idx) => (
                        <div key={idx} className="p-3 border rounded bg-white">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <span className="badge bg-primary px-3 py-2">Serviço #{idx + 1}</span>
                            <button className="btn btn-sm btn-outline-danger py-1 px-3" style={{ fontSize: '0.8rem' }} onClick={() => handleRemoveService(idx)}>Remover Serviço</button>
                          </div>
                          
                          <div className="row g-3 mb-3">
                            <div className="col-md-4">
                              <label className="form-label small fw-semibold text-dark">Ícone do Bootstrap (class)</label>
                              <input className="form-control form-control-sm border-secondary text-dark bg-white" value={svc.icon || ''} onChange={(e) => handleUpdateService(idx, 'icon', e.target.value)} placeholder="e.g. bi-shield-check" />
                            </div>
                            <div className="col-md-8">
                              <label className="form-label small fw-semibold text-dark">Título do Serviço</label>
                              <input className="form-control form-control-sm border-secondary text-dark bg-white" value={svc.title || ''} onChange={(e) => handleUpdateService(idx, 'title', e.target.value)} />
                            </div>
                          </div>

                          <div className="mb-3">
                            <label className="form-label small fw-semibold text-dark">Descrição</label>
                            <textarea rows="2" className="form-control form-control-sm border-secondary text-dark bg-white" value={svc.description || ''} onChange={(e) => handleUpdateService(idx, 'description', e.target.value)}></textarea>
                          </div>

                          <div>
                            <label className="form-label small fw-semibold text-dark">Tópicos e Benefícios (separados por vírgula)</label>
                            <input className="form-control form-control-sm border-secondary text-dark bg-white" value={svc.items ? svc.items.join(', ') : ''} onChange={(e) => handleUpdateService(idx, 'items', e.target.value.split(',').map(x => x.trim()).filter(Boolean))} placeholder="e.g. Análise NIS2, Governação de Risco, Controlo Técnico" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="d-flex align-items-center gap-3 border-top pt-3">
                  <button className="btn btn-primary px-4" onClick={saveAllHomepageData}>Guardar Conteúdos</button>
                  {hpSaved && <span className="text-success small fw-semibold">✓ Guardado na Base de Dados e atualizado com sucesso!</span>}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </DashboardLayout>
    </>
  );
}
