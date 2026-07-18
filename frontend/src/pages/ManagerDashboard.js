import { useEffect, useState, useMemo } from 'react';
import { api, DashboardLayout, SimpleDialog, DetailModal, exportCSV, ManagerChatSection } from '../components/SharedComponents';

export default function ManagerDashboard({ user, onLogout }) {
  const [activeMenu, setActiveMenu] = useState(() => {
    return localStorage.getItem('managerActiveMenu') || 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('managerActiveMenu', activeMenu);
  }, [activeMenu]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [apiMessage, setApiMessage] = useState('');
  
  const [showAddUserDialog, setShowAddUserDialog] = useState(false);
  const [showNewIncidentDialog, setShowNewIncidentDialog] = useState(false);
  const [showManageUserDialog, setShowManageUserDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  const [newUserData, setNewUserData] = useState({ name: '', username: '', password: '', email: '', phone: '', department: '' });
  const [newIncidentData, setNewIncidentData] = useState({ title: '', severity: 'Média', assignee: '' });
  const [manageData, setManageData] = useState({ status: 'Online', department: '', role: 'Utilizador' });

  // Selected client dossier states
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientTab, setClientTab] = useState('ativos');
  const [clientAssets, setClientAssets] = useState([]);
  const [clientTickets, setClientTickets] = useState([]);
  const [clientDocs, setClientDocs] = useState([]);
  const [showAddAssetDialog, setShowAddAssetDialog] = useState(false);
  const [newAssetData, setNewAssetData] = useState({ nome: '', criticidade: 'Média' });
  const [newDocData, setNewDocData] = useState({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' });
  const [showAddDocDialog, setShowAddDocDialog] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [viewingDoc, setViewingDoc] = useState(null);

  const [alerts, setAlerts] = useState([]);

  const [usersList, setUsersList] = useState([]);
  const [incidentsList, setIncidentsList] = useState([]);
  const [managerReportLoading, setManagerReportLoading] = useState(null);
  const [currentPermissions, setCurrentPermissions] = useState(user.permissions);

  const filteredMenuItems = useMemo(() => {
    const items = [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'team', label: 'Minha Equipa' },
      { id: 'users', label: 'Clientes' },
      { id: 'documents', label: 'Documentos' },
      { id: 'incidents', label: 'Incidentes' },
      { id: 'alerts', label: 'Alertas' },
      { id: 'reports', label: 'Relatórios' },
      { id: 'chat', label: 'Chat' },
    ];
    if (!currentPermissions) return items;
    const allowed = currentPermissions.split(',');
    if (allowed.includes('users') && !allowed.includes('documents')) {
      allowed.push('documents');
    }
    return items.filter((item) => allowed.includes(item.id));
  }, [currentPermissions]);

  useEffect(() => {
    if (filteredMenuItems.length > 0 && !filteredMenuItems.some((item) => item.id === activeMenu)) {
      setActiveMenu(filteredMenuItems[0].id);
    }
  }, [filteredMenuItems, activeMenu]);

  const loadManagerData = async () => {
    try {
      const [usersResponse, ticketsResponse, userRes, monitoringResponse] = await Promise.all([
        api.get(`/users?managerId=${user.id}`),
        api.get('/tickets'),
        api.get(`/users/${user.id}`),
        api.get('/monitoring/status')
      ]);
      if (userRes.data.data.permissao_revogada) {
        alert('As suas permissões foram revogadas pelo administrador.');
        onLogout();
        return;
      }
      setUsersList(usersResponse.data.data || []);
      setIncidentsList(ticketsResponse.data.data || []);
      setCurrentPermissions(userRes.data.data.permissions);

      if (monitoringResponse.data?.data?.ultimosEventos) {
        const mapped = monitoringResponse.data.data.ultimosEventos.map((log) => {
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
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadManagerData();
  }, [user.id]);

  const loadClientDossier = async (client) => {
    try {
      setSelectedClient(client);
      const [assetsRes, ticketsRes, docsRes] = await Promise.all([
        api.get(`/ativos?id_empresa=${client.id}`),
        api.get(`/tickets?perfil=user&userId=${client.id}`),
        api.get(`/documentos?id_empresa=${client.id}`)
      ]);
      setClientAssets(assetsRes.data.data || []);
      setClientTickets(ticketsRes.data.data || []);
      setClientDocs(docsRes.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar dossiê do cliente:', error);
    }
  };

  const addUser = async () => {
    if (!newUserData.name.trim() || !newUserData.username.trim() || !newUserData.password.trim()) return;
    try {
      const response = await api.post('/users', {
        nome: newUserData.name.trim(),
        username: newUserData.username.trim(),
        password: newUserData.password.trim(),
        email: newUserData.email.trim(),
        telefone: newUserData.phone.trim(),
        departamento: newUserData.department.trim(),
        managerId: user.id,
        createdBy: user.username
      });

      setUsersList((current) => [response.data.data, ...current]);
      setNewUserData({ name: '', username: '', password: '', email: '', phone: '', department: '' });
      setShowAddUserDialog(false);
      setApiMessage('Utilizador criado com sucesso.');
    } catch (error) {
      console.error(error);
    }
  };

  const addIncident = async () => {
    if (!newIncidentData.title.trim()) return;
    try {
      await api.post('/tickets', {
        titulo: newIncidentData.title.trim(),
        descricao: `Criado pelo Gestor para acompanhamento. Severidade: ${newIncidentData.severity}`,
        prioridade: newIncidentData.severity === 'Crítico' ? 'Crítica' : newIncidentData.severity,
        createdBy: user.id
      });
      setNewIncidentData({ title: '', severity: 'Média', assignee: '' });
      setShowNewIncidentDialog(false);
      await loadManagerData();
      setApiMessage('Incidente criado com sucesso.');
    } catch (e) {
      console.error(e);
    }
  };

  const updateIncidentState = async (id, estado) => {
    try {
      await api.put(`/tickets/${id}/status`, { estado });
      await loadManagerData();
      if (selectedClient) {
        const ticketsRes = await api.get(`/tickets?perfil=user&userId=${selectedClient.id}`);
        setClientTickets(ticketsRes.data.data || []);
      }
      setApiMessage(`Estado do incidente atualizado para "${estado}".`);
    } catch (e) {
      console.error(e);
    }
  };

  const addClientAsset = async () => {
    if (!newAssetData.nome.trim() || !selectedClient) return;
    try {
      await api.post('/ativos', {
        nome: newAssetData.nome.trim(),
        criticidade: newAssetData.criticidade,
        id_empresa: selectedClient.id
      });
      setNewAssetData({ nome: '', criticidade: 'Média' });
      setShowAddAssetDialog(false);
      // reload client assets
      const assetsRes = await api.get(`/ativos?id_empresa=${selectedClient.id}`);
      setClientAssets(assetsRes.data.data || []);
      setApiMessage('Ativo tecnológico registado com sucesso.');
    } catch (error) {
      console.error(error);
    }
  };

  const deleteClientAsset = async (assetId) => {
    if (!window.confirm('Tem a certeza que pretende eliminar este ativo?')) return;
    try {
      await api.delete(`/ativos/${assetId}`);
      const assetsRes = await api.get(`/ativos?id_empresa=${selectedClient.id}`);
      setClientAssets(assetsRes.data.data || []);
      setApiMessage('Ativo tecnológico removido.');
    } catch (error) {
      console.error(error);
    }
  };

  const deleteClientDoc = async (docId) => {
    if (!window.confirm('Tem a certeza que pretende eliminar este ficheiro?')) return;
    try {
      await api.delete(`/documentos/${docId}`);
      const docsRes = await api.get(`/documentos?id_empresa=${selectedClient.id}`);
      setClientDocs(docsRes.data.data || []);
      setApiMessage('Ficheiro removido do dossiê.');
    } catch (error) {
      console.error(error);
    }
  };

  const addClientDoc = async () => {
    if (!newDocData.nome.trim() || !newDocData.caminho.trim() || !selectedClient) return;
    try {
      await api.post('/documentos', {
        nome: newDocData.nome.trim(),
        caminho: newDocData.caminho.trim(),
        tipo: newDocData.tipo,
        id_empresa: Number(selectedClient.id),
        uploaded_by: user.id
      });
      setNewDocData({ nome: '', caminho: '', tipo: 'documentacao' });
      setShowAddDocDialog(false);
      const docsRes = await api.get(`/documentos?id_empresa=${selectedClient.id}`);
      setClientDocs(docsRes.data.data || []);
      setApiMessage('Documento adicionado com sucesso ao dossiê.');
    } catch (error) {
      console.error(error);
      setApiMessage('Erro ao registar o documento no dossiê.');
    }
  };
  const loadDocuments = async () => {
    setDocsLoading(true);
    try {
      const res = await api.get('/documentos');
      setDocuments(res.data.data || []);
    } catch (e) {
      console.error('Erro ao obter documentos:', e);
    } finally {
      setDocsLoading(false);
    }
  };

  const deleteDocument = async (docId) => {
    if (!window.confirm('Deseja eliminar este documento permanentemente?')) return;
    try {
      await api.delete(`/documentos/${docId}`);
      setApiMessage('Documento eliminado com sucesso.');
      await loadDocuments();
    } catch (error) {
      setApiMessage(error.response?.data?.message || 'Erro ao eliminar documento.');
    }
  };

  const registerGlobalDocument = async () => {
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
      console.error(error);
      setApiMessage('Erro ao registar documento.');
    }
  };

  useEffect(() => {
    if (activeMenu === 'documents') {
      loadDocuments();
    }
  }, [activeMenu]);
  const handleManagerReport = (tipo) => {
    setManagerReportLoading(tipo);
    try {
      const teamIds = new Set(usersList.map((u) => u.id));
      const teamTickets = incidentsList.filter((t) => teamIds.has(t.requesterId));
      const now = new Date();
      const thisMonth = now.getMonth();
      const thisYear = now.getFullYear();

      if (tipo === 'mensal') {
        const ticketsThisMonth = teamTickets.filter((t) => {
          const d = new Date(t.created);
          return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
        });
        const resolved = teamTickets.filter((t) => t.status === 'Fechado' || t.status === 'Resolvido');
        const open = teamTickets.filter((t) => t.status === 'Aberto');

        const rows = usersList.map((u) => {
          const userTickets = teamTickets.filter((t) => t.requesterId === u.id);
          return `<tr><td>${u.name}</td><td>${u.email || '—'}</td><td>${u.department || '—'}</td><td>${userTickets.length}</td></tr>`;
        }).join('');

        const html = `<!DOCTYPE html><html lang="pt"><head><meta charset="UTF-8"/>
<title>Relatório Mensal — ${user.nome}</title>
<style>
  body{font-family:Arial,sans-serif;margin:40px;color:#1a1a2e}
  h1{color:#1b3f9a;border-bottom:3px solid #1b3f9a;padding-bottom:8px}
  h2{color:#1b3f9a;margin-top:28px;font-size:1rem;text-transform:uppercase;letter-spacing:.05em}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th{background:#1b3f9a;color:#fff;padding:8px 12px;text-align:left}
  td{padding:8px 12px;border-bottom:1px solid #e2e8f0}
  tr:nth-child(even) td{background:#f8fafc}
  .kpi{display:inline-block;background:#f1f5f9;border-left:4px solid #1b3f9a;padding:12px 20px;margin:6px;min-width:130px}
  .kpi-value{font-size:1.8rem;font-weight:700;color:#1b3f9a}
  .kpi-label{font-size:.8rem;color:#64748b;text-transform:uppercase}
  .footer{margin-top:48px;font-size:.8rem;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px}
  @media print{.no-print{display:none}}
</style></head><body>
<div class="no-print" style="margin-bottom:20px">
  <button onclick="window.print()" style="background:#1b3f9a;color:#fff;border:none;padding:10px 24px;border-radius:4px;cursor:pointer">Imprimir / Guardar PDF</button>
</div>
<h1>Relatório Mensal — ${now.toLocaleString('pt-PT', { month: 'long', year: 'numeric' })}</h1>
<p style="color:#64748b">Gestor: <strong>${user.nome}</strong> &nbsp;|&nbsp; Gerado: <strong>${now.toLocaleString('pt-PT')}</strong></p>
<h2>Resumo</h2>
<div>
  <div class="kpi"><div class="kpi-value">${usersList.length}</div><div class="kpi-label">Membros da Equipa</div></div>
  <div class="kpi"><div class="kpi-value">${ticketsThisMonth.length}</div><div class="kpi-label">Tickets este mês</div></div>
  <div class="kpi"><div class="kpi-value">${resolved.length}</div><div class="kpi-label">Resolvidos</div></div>
  <div class="kpi"><div class="kpi-value">${open.length}</div><div class="kpi-label">Em Aberto</div></div>
</div>
<h2>Membros da Equipa</h2>
<table><thead><tr><th>Nome</th><th>Email</th><th>Departamento</th><th>Total Tickets</th></tr></thead>
<tbody>${rows || '<tr><td colspan="4" style="text-align:center;color:#94a3b8">Sem membros</td></tr>'}</tbody></table>
<div class="footer">CyberShield — Relatório gerado automaticamente para uso interno.</div>
</body></html>`;
        const w = window.open('', '_blank');
        if (w) { w.document.write(html); w.document.close(); }
        return;
      }

      if (tipo === 'equipa') {
        const rows = usersList.map((u) => [u.id, u.name, u.username, u.email || '', u.department || '', u.ticketsOpen, u.status]);
        exportCSV(['ID', 'Nome', 'Username', 'Email', 'Departamento', 'Tickets Abertos', 'Estado'], rows, 'performance_equipa.csv');
        return;
      }

      if (tipo === 'vulnerabilidades') {
        const highPrio = teamTickets.filter((t) => t.priority === 'Alta' || t.priority === 'Crítica');
        const rows = highPrio.map((t) => [t.id, t.title, t.priority, t.status, t.requester || '—', t.created]);
        exportCSV(['ID', 'Título', 'Prioridade', 'Estado', 'Requerente', 'Data'], rows, 'vulnerabilidades.csv');
        return;
      }

      if (tipo === 'resolvidos') {
        const done = teamTickets.filter((t) => t.status === 'Fechado' || t.status === 'Resolvido');
        const rows = done.map((t) => [t.id, t.title, t.priority, t.status, t.requester || '—', t.created, t.updated]);
        exportCSV(['ID', 'Título', 'Prioridade', 'Estado', 'Requerente', 'Criado', 'Resolvido'], rows, 'incidentes_resolvidos.csv');
        return;
      }
    } finally {
      setManagerReportLoading(null);
    }
  };

  return (
    <>
      <DetailModal item={selectedItem} title="Detalhes" onClose={() => setSelectedItem(null)} />
      
      <SimpleDialog show={showAddAssetDialog} title="Adicionar Ativo" description="Registar novo ativo tecnológico para este cliente" onClose={() => setShowAddAssetDialog(false)}>
        <div className="d-grid gap-3">
          <input className="form-control" placeholder="Nome do Ativo (Ex: Servidor de BD principal)" value={newAssetData.nome} onChange={(e) => setNewAssetData({ ...newAssetData, nome: e.target.value })} />
          <select className="form-select" value={newAssetData.criticidade} onChange={(e) => setNewAssetData({ ...newAssetData, criticidade: e.target.value })}>
            <option>Baixa</option>
            <option>Média</option>
            <option>Alta</option>
            <option>Crítica</option>
          </select>
          <div className="d-flex gap-2 justify-content-end">
            <button className="btn btn-outline-secondary" onClick={() => setShowAddAssetDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={addClientAsset}>Adicionar</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showAddDocDialog} title="Adicionar Ficheiro ao Dossiê" description="Selecione o ficheiro para adicionar ao sistema" onClose={() => { setShowAddDocDialog(false); setNewDocData({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' }); }}>
        <div className="d-grid gap-3 text-dark">
          <div>
            <label className="form-label mb-1 small fw-semibold">Selecionar Ficheiro</label>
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
            <label className="form-label mb-1 small fw-semibold">Nome do Ficheiro</label>
            <input className="form-control" value={newDocData.nome} onChange={(e) => setNewDocData({ ...newDocData, nome: e.target.value })} />
          </div>

          {!selectedClient && (
            <>
              <div>
                <label className="form-label mb-1 small fw-semibold">Associar a Cliente (Opcional)</label>
                <select className="form-select" value={newDocData.id_empresa || ''} onChange={(e) => setNewDocData({ ...newDocData, id_empresa: e.target.value })}>
                  <option value="">-- Sem Cliente --</option>
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label mb-1 small fw-semibold">Tipo de Ficheiro</label>
                <select className="form-select" value={newDocData.tipo} onChange={(e) => setNewDocData({ ...newDocData, tipo: e.target.value })}>
                  <option value="documentacao">Documentação</option>
                  <option value="pentest">Pen Test</option>
                  <option value="ativo">Inventário Ativos</option>
                  <option value="evidencia">Evidência</option>
                </select>
              </div>
            </>
          )}

          <div className="d-flex gap-2 justify-content-end mt-3 border-top pt-2">
            <button className="btn btn-outline-secondary" onClick={() => { setShowAddDocDialog(false); setNewDocData({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' }); }}>Cancelar</button>
            <button className="btn btn-primary" onClick={selectedClient ? addClientDoc : registerGlobalDocument}>Guardar Ficheiro</button>
          </div>
        </div>
      </SimpleDialog>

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
                  <div><strong>Carregado por:</strong> {viewingDoc.uploader?.nome || 'Gestor'}</div>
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

      <SimpleDialog show={showNewIncidentDialog} title="Novo Incidente" description="Registe um novo incidente de segurança" onClose={() => setShowNewIncidentDialog(false)}>
        <div className="d-grid gap-3">
          <input className="form-control" placeholder="Título" value={newIncidentData.title} onChange={(e) => setNewIncidentData({ ...newIncidentData, title: e.target.value })} />
          <select className="form-select" value={newIncidentData.severity} onChange={(e) => setNewIncidentData({ ...newIncidentData, severity: e.target.value })}>
            <option>Baixa</option>
            <option>Média</option>
            <option>Alta</option>
            <option>Crítica</option>
          </select>
          <div className="d-flex gap-2 justify-content-end">
            <button className="btn btn-outline-secondary" onClick={() => setShowNewIncidentDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={addIncident}>Criar Incidente</button>
          </div>
        </div>
      </SimpleDialog>

      <DashboardLayout
        user={user}
        title="Dashboard do Gestor"
        subtitle={`Bem-vindo de volta, ${user.nome}!`}
        menuItems={filteredMenuItems}
        activeMenu={activeMenu}
        onSelectMenu={(menu) => { setActiveMenu(menu); setSelectedClient(null); }}
        onLogout={onLogout}
        alertCount={alerts.length}
        avatarClass="list-avatar manager"
      >
        {apiMessage ? <div className="alert alert-info py-2">{apiMessage}</div> : null}

        {activeMenu === 'dashboard' ? (
          <>
            <div className="row g-4 mb-4">
              {[
                ['Clientes sob Gestão', String(usersList.length)],
                ['Incidentes Resolvidos', String(incidentsList.filter((item) => item.status === 'Resolvido').length)],
                ['Incidentes Pendentes', String(incidentsList.filter((item) => item.status !== 'Resolvido').length)],
                ['Taxa de Resolução', '95%'],
              ].map(([title, value]) => (
                <div className="col-md-6 col-xl-3" key={title}>
                  <div className="card shadow-sm border-0 h-100">
                    <div className="card-body">
                      <div className="text-muted small mb-2">{title}</div>
                      <div className="fs-3 fw-semibold">{value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="row g-3">
              <div className="col-lg-6">
                <div className="card shadow-sm border-0 h-100">
                  <div className="card-body">
                    <h3 className="h5 mb-1">Incidentes Recentes</h3>
                    <p className="text-muted small mb-4">Últimos incidentes comunicados na plataforma</p>
                    {incidentsList.length === 0 ? (
                      <p className="text-muted small mb-0">Sem incidentes comunicados até ao momento.</p>
                    ) : (
                      <div className="d-grid gap-3">
                        {incidentsList.slice(0, 4).map((incident) => (
                          <div className="admin-list-row" key={incident.id}>
                            <div className="flex-grow-1">
                              <div className="fw-medium text-dark">{incident.title}</div>
                              <div className="small text-muted">{incident.requester || 'Cliente'} • {incident.created}</div>
                            </div>
                            <span className="badge text-bg-secondary">{incident.status}</span>
                            <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(incident)}>Ver Detalhes</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card shadow-sm border-0 h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                      <h3 className="h5 mb-1">Alertas Recentes</h3>
                      <p className="text-muted small mb-4">Atividade de segurança em tempo real</p>
                      {alerts.length === 0 ? (
                        <p className="text-muted small mb-0">Sem alertas de segurança registados.</p>
                      ) : (
                        <div className="d-grid gap-3">
                          {alerts.slice(0, 4).map((alert) => (
                            <div className="alert-row" key={alert.id}>
                              <span className={`alert-dot ${alert.type === 'Crítico' ? 'critical' : alert.type === 'Aviso' ? 'warning' : 'info'}`} />
                              <div className="flex-grow-1">
                                <div className="fw-medium text-dark" style={{ fontSize: '0.9rem' }}>{alert.message}</div>
                                <div className="small text-muted mt-1">{alert.source} • {alert.time}</div>
                              </div>
                              <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(alert)}>Investigar</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-center mt-3 pt-2 border-top">
                      <button className="btn btn-sm btn-link text-primary text-decoration-none fw-semibold" onClick={() => setActiveMenu('alerts')}>
                        Ver mais <i className="bi bi-arrow-right ms-1"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {activeMenu === 'team' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-3">Membros da Minha Equipa</h3>
              <div className="d-grid gap-3">
                {usersList.map((member) => (
                  <div className="admin-list-row" key={member.id}>
                    <div className="list-avatar manager">{member.name.charAt(0)}</div>
                    <div className="flex-grow-1">
                      <div className="fw-medium">{member.name}</div>
                      <div className="small text-muted">{member.email}</div>
                    </div>
                    <div className="text-center small"><div className="text-muted">Tickets Abertos</div><div className="fw-semibold">{member.ticketsOpen}</div></div>
                    <div className="text-center small"><div className="text-muted">Estado</div><div className="fw-semibold">{member.status}</div></div>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(member)}>Ver Perfil</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'users' ? (
          !selectedClient ? (
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h3 className="h5 mb-1">Dossiê e Gestão de Clientes</h3>
                <p className="text-muted small mb-4">Aceda ao dossiê de segurança completo de cada cliente sob a sua gestão</p>
                
                <div className="d-grid gap-3">
                  {usersList.map((item) => (
                    <div className="admin-list-row" key={item.id}>
                      <div className="list-avatar user">{item.name.charAt(0)}</div>
                      <div className="flex-grow-1">
                        <div className="fw-medium">{item.name}</div>
                        <div className="small text-muted">{item.email}</div>
                        <div className="small text-muted">Utilizador: {item.username}</div>
                      </div>
                      <div className="text-center small"><div className="text-muted">Tickets Abertos</div><div className="fw-semibold">{item.ticketsOpen}</div></div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-sm btn-primary" onClick={() => loadClientDossier(item)}>Gerir Dossiê</button>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(item)}>Contactos</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="d-grid gap-4">
              <div className="d-flex align-items-center justify-content-between">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedClient(null)}>&larr; Voltar para Lista de Clientes</button>
              </div>

              {/* general and risk summary */}
              {/* general and risk summary */}
              <div className="row g-3">
                <div className="col-lg-12">
                  <div className="card shadow-sm border-0">
                    <div className="card-body">
                      <h6 className="fw-bold text-primary mb-3">Dados Gerais e Contactos</h6>
                      <div className="small d-grid gap-2 text-muted">
                        <div><strong>Nome do Cliente:</strong> {selectedClient.name}</div>
                        <div><strong>Username de Acesso:</strong> {selectedClient.username}</div>
                        <div><strong>Email Principal:</strong> {selectedClient.email}</div>
                        <div><strong>Telefone Geral:</strong> {selectedClient.phone || 'N/A'}</div>
                        <hr className="my-1 border-secondary" />
                        <div><strong>Responsável de Segurança:</strong> {selectedClient.resp_seguranca_nome || '—'} ({selectedClient.resp_seguranca_email || '—'} / {selectedClient.resp_seguranca_telefone || '—'})</div>
                        <div><strong>Contacto Permanente (24/7):</strong> {selectedClient.contacto_perm_nome || '—'} ({selectedClient.contacto_perm_email || '—'} / {selectedClient.contacto_perm_telefone || '—'})</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* dossier tabs */}
              <div className="card shadow-sm border-0">
                <div className="card-header bg-dark border-bottom border-secondary p-2">
                  <div className="d-flex flex-wrap gap-2">
                    {[
                      { id: 'ativos', label: 'Ativos Tecnológicos' },
                      { id: 'incidentes', label: 'Incidentes / Pedidos' },
                      { id: 'documentacao', label: 'Documentação Interna' },
                      { id: 'pentests', label: 'Pen Tests' },
                      { id: 'outros', label: 'Outras Evidências' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        className={`btn btn-sm ${clientTab === tab.id ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setClientTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="card-body">
                  {clientTab === 'ativos' && (
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <h6 className="fw-bold text-dark mb-0">Inventário de Ativos Tecnológicos</h6>
                        <button className="btn btn-sm btn-primary" onClick={() => setShowAddAssetDialog(true)}>Adicionar Ativo</button>
                      </div>
                      {clientAssets.length === 0 ? (
                        <p className="text-muted small">Sem ativos registados para este cliente.</p>
                      ) : (
                        <div className="table-responsive">
                          <table className="table table-dark table-hover table-sm">
                            <thead>
                              <tr>
                                <th>Nome do Ativo</th>
                                <th>Criticidade</th>
                                <th>Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {clientAssets.map((asset) => (
                                <tr key={asset.id_ativo}>
                                  <td>{asset.nome}</td>
                                  <td>
                                    <span className={`badge ${asset.criticidade === 'Crítica' || asset.criticidade === 'Alta' ? 'bg-danger' : asset.criticidade === 'Média' ? 'bg-warning text-dark' : 'bg-success'}`}>
                                      {asset.criticidade}
                                    </span>
                                  </td>
                                  <td>
                                    <button className="btn btn-xs btn-outline-danger py-0 px-1" onClick={() => deleteClientAsset(asset.id_ativo)}>Eliminar</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {clientTab === 'incidentes' && (
                    <div>
                      <h6 className="fw-bold text-dark mb-3">Incidentes e Pedidos do Cliente</h6>
                      {clientTickets.length === 0 ? (
                        <p className="text-muted small">Sem incidentes comunicados.</p>
                      ) : (
                        <div className="d-grid gap-2">
                          {clientTickets.map((t) => (
                            <div key={t.id} className="p-3 border border-secondary rounded bg-dark d-flex justify-content-between align-items-center">
                              <div>
                                <div className="fw-bold text-white">{t.title}</div>
                                <div className="small text-muted mt-1">Prioridade: {t.priority} • Criado em: {t.created}</div>
                                {t.sistemas_afetados && <div className="small text-warning mt-1">Sistemas afetados: {t.sistemas_afetados} (Impacto: {t.impacto})</div>}
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <span className="badge bg-secondary">{t.status}</span>
                                {t.status !== 'Resolvido' && (
                                  <select className="form-select form-select-sm bg-dark text-white" style={{ width: 140 }} value={t.status} onChange={(e) => updateIncidentState(t.id, e.target.value)}>
                                    <option value="Aberto">Aberto</option>
                                    <option value="Em Curso">Em Curso</option>
                                    <option value="Resolvido">Resolvido</option>
                                  </select>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {['documentacao', 'pentests', 'outros'].map((t) => {
                    const docType = t === 'documentacao' ? 'documentacao' : t === 'pentests' ? 'pentest' : 'evidencia';
                    const filteredDocs = clientDocs.filter(d => d.tipo === docType);
                    return clientTab === t ? (
                      <div key={t}>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <h6 className="fw-bold text-dark mb-0 text-capitalize">{t === 'pentests' ? 'Relatórios de Pen Tests' : t === 'documentacao' ? 'Documentação Interna' : 'Evidências Adicionais'}</h6>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => {
                              setNewDocData({ nome: '', caminho: '', tipo: docType });
                              setShowAddDocDialog(true);
                            }}
                          >
                            Adicionar Ficheiro
                          </button>
                        </div>
                        {filteredDocs.length === 0 ? (
                          <p className="text-muted small">Nenhum ficheiro registado nesta categoria.</p>
                        ) : (
                          <div className="d-grid gap-2">
                            {filteredDocs.map((doc) => (
                              <div key={doc.id_documento} className="p-2 border border-secondary rounded bg-dark d-flex justify-content-between align-items-center">
                                <div className="small text-white"><i className="bi bi-file-earmark-text me-2 text-info"></i>{doc.nome}</div>
                                <div className="d-flex gap-2">
                                  <a href={doc.caminho} target="_blank" rel="noreferrer" className="btn btn-xs btn-outline-primary py-0 px-2">Download</a>
                                  <button className="btn btn-xs btn-outline-danger py-0 px-2" onClick={() => deleteClientDoc(doc.id_documento)}>Eliminar</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            </div>
          )
        ) : null}

        {activeMenu === 'documents' ? (
          <div className="card shadow-sm border-0 bg-white text-dark">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h4 className="fw-bold text-primary mb-1">Gestão de Documentos</h4>
                  <p className="text-muted small mb-0">Listagem de relatórios, evidências e inventários de ativos do sistema</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setSelectedClient(null); setNewDocData({ nome: '', caminho: '', tipo: 'documentacao', id_empresa: '' }); setShowAddDocDialog(true); }}>Registar Documento</button>
              </div>
              
              {docsLoading ? <p className="text-muted text-center py-4">A carregar documentos...</p> : documents.length === 0 ? (
                <p className="text-muted text-center py-4">Sem documentos registados.</p>
              ) : (
                <div className="d-grid gap-3">
                  {documents.map((doc) => (
                    <div className="admin-list-row" key={doc.id_documento}>
                      <div className="list-avatar bg-info"><i className="bi bi-file-earmark-text text-white"></i></div>
                      <div className="flex-grow-1">
                        <div className="fw-medium text-dark">{doc.nome}</div>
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

        {activeMenu === 'incidents' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Gestão Global de Incidentes</h3>
                  <p className="text-muted small mb-0">Gerir e alterar estados de incidentes reportados</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowNewIncidentDialog(true)}>Criar Incidente</button>
              </div>
              <div className="d-grid gap-3">
                {incidentsList.map((item) => (
                  <div className="admin-list-row" key={item.id}>
                    <div className="flex-grow-1">
                      <div className="fw-medium">{item.title}</div>
                      <div className="small text-muted">Cliente: {item.requester} • Prioridade: {item.priority} • Data: {item.created}</div>
                    </div>
                    <span className="badge text-bg-secondary me-2">{item.status}</span>
                    <div className="d-flex gap-2 align-items-center">
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(item)}>Ver Detalhes</button>
                      <select className="form-select form-select-sm" style={{ width: 130 }} value={item.status} onChange={(e) => updateIncidentState(item.id, e.target.value)}>
                        <option value="Aberto">Aberto</option>
                        <option value="Em Curso">Em Curso</option>
                        <option value="Resolvido">Resolvido</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'alerts' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-3">Alertas Recentes</h3>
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

        {activeMenu === 'reports' ? (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 className="h5 mb-1">Relatórios da Equipa</h3>
                  <p className="text-muted small mb-0">Exportação de dados da sua equipa e incidentes</p>
                </div>
              </div>
              <div className="d-grid gap-3">
                {[
                  {
                    tipo: 'mensal',
                    nome: 'Relatório Mensal',
                    descricao: `Resumo do mês — equipa, tickets criados e estado de resolução`,
                    badge: 'HTML',
                    badgeColor: 'text-bg-primary',
                    btnLabel: 'Abrir',
                  },
                  {
                    tipo: 'equipa',
                    nome: 'Performance da Equipa',
                    descricao: 'Lista de membros com emails, departamentos e contagem de tickets',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                  {
                    tipo: 'vulnerabilidades',
                    nome: 'Análise de Vulnerabilidades',
                    descricao: 'Tickets de prioridade Alta e Crítica da equipa',
                    badge: 'CSV',
                    badgeColor: 'text-bg-success',
                    btnLabel: 'Exportar',
                  },
                  {
                    tipo: 'resolvidos',
                    nome: 'Incidentes Resolvidos',
                    descricao: 'Histórico completo de tickets fechados pela equipa',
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
                        disabled={managerReportLoading === tipo}
                        onClick={() => handleManagerReport(tipo)}
                      >
                        {managerReportLoading === tipo ? 'A gerar...' : btnLabel}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeMenu === 'chat' ? <ManagerChatSection user={user} /> : null}
      </DashboardLayout>
    </>
  );
}
