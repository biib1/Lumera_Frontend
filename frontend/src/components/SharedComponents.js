import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import logo from '../assets/logo-cyberbox.png';
import api from '../api';

export { api };

export const roleLabels = {
  admin: 'Administrador',
  manager: 'Gestor',
  user: 'Utilizador',
};

export function SimpleDialog({ show, title, description, onClose, children, size = 'modal-dialog' }) {
  if (!show) return null;

  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className={`${size} modal-dialog-scrollable`}>
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header">
            <div>
              <h5 className="modal-title">{title}</h5>
              {description ? <div className="small text-muted mt-1">{description}</div> : null}
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function DetailModal({ item, title, onClose }) {
  if (!item) return null;

  const entries = Object.entries(item).filter(
    ([key]) =>
      key !== 'password' &&
      key !== 'permissions' &&
      key !== 'permissao_revogada' &&
      key !== 'managerId' &&
      key !== 'id_empresa' &&
      key !== 'caminho'
  );

  return (
    <SimpleDialog show={Boolean(item)} title={title} description={item.title || item.name || ''} onClose={onClose}>
      <div className="d-grid gap-3 text-dark">
        <div className="border-bottom border-light-subtle pb-2">
          <h6 className="fw-bold mb-3 text-primary">Informações Detalhadas</h6>
          <div className="row g-3">
            {entries.map(([key, value]) => {
              let formattedLabel = key.replace(/_/g, ' ');
              formattedLabel = formattedLabel.charAt(0).toUpperCase() + formattedLabel.slice(1);

              if (key === 'title' || key === 'nome') formattedLabel = 'Título / Nome';
              if (key === 'description' || key === 'descricao') formattedLabel = 'Descrição';
              if (key === 'priority' || key === 'prioridade') formattedLabel = 'Prioridade';
              if (key === 'status') formattedLabel = 'Estado';
              if (key === 'created' || key === 'created_at') formattedLabel = 'Data de Criação';
              if (key === 'assignee') formattedLabel = 'Responsável';
              if (key === 'requester') formattedLabel = 'Requerente / Cliente';
              if (key === 'impacto') formattedLabel = 'Impacto Estimado';
              if (key === 'sistemas_afetados') formattedLabel = 'Sistemas Afetados';

              const isLongText =
                String(value).length > 40 ||
                key === 'description' ||
                key === 'descricao' ||
                key === 'sistemas_afetados' ||
                key === 'impacto' ||
                key === 'medidas_mitigacao';

              return (
                <div className={isLongText ? 'col-12' : 'col-6'} key={key}>
                  <div className="small text-muted fw-semibold mb-1">{formattedLabel}</div>
                  <div className="p-2 border rounded bg-light small" style={{ minHeight: '38px', wordBreak: 'break-word' }}>
                    {value ? String(value) : <em className="text-muted">Não definido</em>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="d-flex justify-content-end mt-2">
          <button className="btn btn-sm btn-outline-secondary px-3" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </SimpleDialog>
  );
}

export function ChatSection({ user }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatError, setChatError] = useState('');

  useEffect(() => {
    const loadMessages = async () => {
      try {
        const response = await api.get('/chat?room=global');
        setMessages(response.data.data || []);
        setChatError('');
      } catch (error) {
        setChatError(error.response?.data?.message || 'Nao foi possivel carregar o chat.');
      }
    };

    loadMessages();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const response = await api.post('/chat', {
        senderId: user.id,
        senderName: user.nome,
        senderRole: user.perfil,
        room: 'global',
        message: message.trim(),
      });
      setMessages((current) => [...current, response.data.data]);
      setMessage('');
      setChatError('');
    } catch (error) {
      setChatError(error.response?.data?.message || 'Nao foi possivel enviar a mensagem.');
    }
  };

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body">
        <h3 className="h5 mb-3">Chat Operacional</h3>
        {chatError ? <div className="alert alert-danger py-2">{chatError}</div> : null}
        <div className="chat-box mb-3">
          {messages.map((item) => (
            <div className="chat-bubble" key={item.id}>
              <div className="small text-muted mb-1">{item.author}</div>
              <div>{item.text}</div>
            </div>
          ))}
        </div>
        <form className="d-flex gap-2" onSubmit={submit}>
          <input className="form-control" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Escreva uma mensagem" />
          <button className="btn btn-primary" type="submit">Enviar</button>
        </form>
      </div>
    </div>
  );
}

export function PrivateChatBox({ user, room, partnerName }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const chatContainerRef = useRef(null);

  const loadMessages = useCallback(async () => {
    try {
      const response = await api.get(`/chat?room=${encodeURIComponent(room)}`);
      setMessages(response.data.data || []);
      setError('');
    } catch {
      setError('Não foi possível carregar as mensagens.');
    }
  }, [room]);

  useEffect(() => {
    setMessages([]);
    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const response = await api.post('/chat', {
        senderId: user.id,
        senderName: user.nome,
        senderRole: user.perfil,
        room,
        message: message.trim(),
      });
      setMessages((prev) => [...prev, response.data.data]);
      setMessage('');
    } catch {
      setError('Não foi possível enviar a mensagem.');
    }
  };

  return (
    <div className="card shadow-sm border-0">
      <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
        <div className="list-avatar manager" style={{ width: 32, height: 32, fontSize: '0.85rem', flexShrink: 0 }}>
          {partnerName.charAt(0).toUpperCase()}
        </div>
        <strong>{partnerName}</strong>
      </div>
      <div className="card-body p-0 d-flex flex-column" style={{ height: 420 }}>
        {error ? <div className="alert alert-danger m-2 py-1 small">{error}</div> : null}
        <div ref={chatContainerRef} className="flex-grow-1 overflow-auto p-3 d-flex flex-column gap-2">
          {messages.length === 0 ? (
            <div className="text-center text-muted small mt-4">Sem mensagens ainda. Inicie a conversa!</div>
          ) : null}
          {messages.map((msg) => {
            const isOwn = msg.author === user.nome;
            return (
              <div key={msg.id} className={`d-flex ${isOwn ? 'justify-content-end' : 'justify-content-start'}`}>
                <div style={{
                  maxWidth: '70%',
                  padding: '8px 12px',
                  borderRadius: isOwn ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  background: isOwn ? '#1b3f9a' : '#f1f5f9',
                  color: isOwn ? '#fff' : '#1a1a2e',
                }}>
                  {!isOwn && <div style={{ fontSize: '0.72rem', opacity: 0.65, marginBottom: 2 }}>{msg.author}</div>}
                  <div style={{ fontSize: '0.9rem' }}>{msg.text}</div>
                  <div style={{ fontSize: '0.68rem', opacity: 0.55, marginTop: 3, textAlign: 'right' }}>
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-top p-2">
          <form className="d-flex gap-2" onSubmit={send}>
            <input
              className="form-control form-control-sm"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escreva uma mensagem..."
            />
            <button className="btn btn-primary btn-sm px-3" type="submit">Enviar</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function UserChatSection({ user }) {
  if (!user.managerId) {
    return (
      <div className="card shadow-sm border-0">
        <div className="card-body text-center py-5 text-muted">
          <p className="mb-1 fw-medium">Sem gestor atribuído</p>
          <p className="small mb-0">Contacte o administrador para ser associado a um gestor.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="h5 mb-3">Chat com o Gestor</h3>
      <PrivateChatBox
        user={user}
        room={`user_${user.id}_manager_${user.managerId}`}
        partnerName="Gestor"
      />
    </div>
  );
}

export function ManagerChatSection({ user }) {
  const [clients, setClients] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/users?managerId=${user.id}`);
        setClients(res.data.data || []);
      } catch {
        // silently fail
      }
    };
    load();
  }, [user.id]);

  const conversations = [
    { room: `admin_manager_${user.id}`, name: 'Administrador', avatar: 'admin-avatar' },
    ...clients.map((c) => ({ room: `user_${c.id}_manager_${user.id}`, name: c.name, avatar: 'list-avatar user' })),
  ];

  if (selectedConv) {
    return (
      <div>
        <button className="btn btn-outline-secondary btn-sm mb-3" onClick={() => setSelectedConv(null)}>
          ← Voltar às conversas
        </button>
        <PrivateChatBox user={user} room={selectedConv.room} partnerName={selectedConv.name} />
      </div>
    );
  }

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body">
        <h5 className="fw-bold text-dark mb-3">Minhas Conversas</h5>
        {conversations.length === 0 ? (
          <p className="text-muted small">Sem conversas disponíveis.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {conversations.map((conv) => (
              <div
                key={conv.room}
                className="d-flex align-items-center justify-content-between p-3 border rounded cursor-pointer transition"
                style={{
                  borderColor: '#e2e8f0',
                  borderRadius: '12px',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  backgroundColor: '#ffffff'
                }}
                onClick={() => setSelectedConv(conv)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#1b3f9a';
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="position-relative">
                    <div className={conv.avatar} style={{ width: 40, height: 40, fontSize: '0.95rem', flexShrink: 0, fontWeight: 'bold' }}>
                      {conv.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="position-absolute border border-white rounded-circle bg-success" style={{ width: 10, height: 10, right: 0, bottom: 0 }} />
                  </div>
                  <div>
                    <div className="fw-bold text-dark mb-0" style={{ fontSize: '0.95rem' }}>{conv.name}</div>
                    <div className="small text-muted" style={{ fontSize: '0.8rem' }}>Clique para abrir a conversa</div>
                  </div>
                </div>
                <div className="text-primary pe-2">
                  <i className="bi bi-chat-text-fill" style={{ fontSize: '1.2rem' }}></i>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminChatSection({ user, managers }) {
  const [selectedManager, setSelectedManager] = useState(null);

  if (selectedManager) {
    return (
      <div>
        <button className="btn btn-outline-secondary btn-sm mb-3" onClick={() => setSelectedManager(null)}>
          ← Voltar às conversas
        </button>
        <PrivateChatBox
          user={user}
          room={`admin_manager_${selectedManager.id}`}
          partnerName={selectedManager.name}
        />
      </div>
    );
  }

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body">
        <h5 className="fw-bold text-dark mb-3">Chat com Gestores</h5>
        {managers.length === 0 ? (
          <p className="text-muted small">Sem gestores registados. Adicione um gestor para iniciar uma conversa.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {managers.map((mgr) => (
              <div
                key={mgr.id}
                className="d-flex align-items-center justify-content-between p-3 border rounded cursor-pointer transition"
                style={{
                  borderColor: '#e2e8f0',
                  borderRadius: '12px',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  backgroundColor: '#ffffff'
                }}
                onClick={() => setSelectedManager(mgr)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#1b3f9a';
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="position-relative">
                    <div className="list-avatar manager" style={{ width: 40, height: 40, fontSize: '0.95rem', flexShrink: 0, fontWeight: 'bold' }}>
                      {mgr.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="position-absolute border border-white rounded-circle bg-success" style={{ width: 10, height: 10, right: 0, bottom: 0 }} />
                  </div>
                  <div>
                    <div className="fw-bold text-dark mb-0" style={{ fontSize: '0.95rem' }}>{mgr.name}</div>
                    <div className="small text-muted" style={{ fontSize: '0.8rem' }}>
                      {mgr.department ? `Departamento ${mgr.department}` : (mgr.email || 'Gestor de Segurança')}
                    </div>
                  </div>
                </div>
                <div className="text-primary pe-2">
                  <i className="bi bi-chat-text-fill" style={{ fontSize: '1.2rem' }}></i>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AppSidebar({ title, user, items, activeMenu, onSelect, onLogout, alertCount = 0, avatarClass = 'admin-avatar' }) {
  return (
    <aside className="admin-sidebar text-white p-4">
      <div className="d-flex align-items-center gap-2 mb-4 pb-3 border-bottom" style={{ borderColor: '#1e2f42' }}>
        <img src={logo} alt="CyberBox" width="34" height="34" />
        <span className="cb-brand" style={{ fontSize: '1.2rem' }}>
          {title === 'CyberBoxSecurity' ? (
            <>CyberBox<span style={{ color: '#00a3ff' }}>Security</span></>
          ) : title}
        </span>
      </div>

      <div className="admin-profile mb-4">
        <div className={avatarClass}>{user.nome.charAt(0).toUpperCase()}</div>
        <div>
          <div>{user.nome}</div>
          <div className="small text-white-50">{roleLabels[user.perfil]}</div>
        </div>
      </div>

      <div className="admin-menu">
        {items.map((item) => (
          <button key={item.id} className={`btn admin-menu-btn ${activeMenu === item.id ? 'active' : ''}`} onClick={() => onSelect(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      <button className="btn btn-outline-light w-100 mt-4" onClick={onLogout}>Sair</button>
    </aside>
  );
}

export function DashboardLayout({ user, title, subtitle, menuItems, activeMenu, onSelectMenu, onLogout, children, alertCount = 0, avatarClass }) {
  return (
    <div className="admin-shell">
      <AppSidebar
        title="CyberBoxSecurity"
        user={user}
        items={menuItems}
        activeMenu={activeMenu}
        onSelect={onSelectMenu}
        onLogout={onLogout}
        alertCount={alertCount}
        avatarClass={avatarClass}
      />

      <div className="admin-main">
        <header className="admin-header px-4 px-md-5 py-4">
          <div>
            <h2 className="mb-1">{title}</h2>
            <p className="text-muted mb-0">{subtitle}</p>
          </div>
        </header>
        <main className="p-4 p-md-5">{children}</main>
      </div>
    </div>
  );
}

export function exportCSV(headers, rows, filename) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function openExecutiveReport(summary, generatedAt) {
  const fmt = (n) => String(n ?? 0);
  const date = new Date(generatedAt).toLocaleString('pt-PT');
  const html = `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="UTF-8"/>
<title>Relatório Executivo — CyberBoxSecurity</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {
    --primary: #0f172a;
    --primary-light: #1e293b;
    --accent: #1b3f9a;
    --accent-hover: #142e70;
    --bg: #f8fafc;
    --card-bg: #ffffff;
    --text: #334155;
    --text-dark: #0f172a;
    --border: #e2e8f0;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Outfit', sans-serif;
    background-color: var(--bg);
    color: var(--text);
    margin: 0;
    padding: 40px;
    line-height: 1.5;
  }
  .container {
    max-width: 1000px;
    margin: 0 auto;
    background: var(--card-bg);
    padding: 40px;
    border-radius: 16px;
    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.05);
    border: 1px solid var(--border);
  }
  .header-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--border);
    padding-bottom: 20px;
    margin-bottom: 30px;
  }
  .brand-title {
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--text-dark);
    margin: 0;
  }
  .brand-title span {
    color: var(--accent);
  }
  .meta-info {
    text-align: right;
    font-size: 0.85rem;
    color: #64748b;
  }
  h2 {
    color: var(--text-dark);
    font-size: 1.15rem;
    font-weight: 600;
    margin-top: 30px;
    margin-bottom: 15px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h2::after {
    content: '';
    flex-grow: 1;
    height: 1px;
    background: var(--border);
    margin-left: 10px;
  }
  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 20px;
  }
  .grid-5 {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 16px;
    margin-bottom: 20px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    margin-bottom: 20px;
  }
  .kpi-card {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px;
    text-align: left;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    position: relative;
    overflow: hidden;
  }
  .kpi-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 4px;
    height: 100%;
    background-color: var(--accent);
  }
  .kpi-card.green::before { background-color: #10b981; }
  .kpi-card.orange::before { background-color: #f59e0b; }
  .kpi-card.red::before { background-color: #ef4444; }
  
  .kpi-value {
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--text-dark);
    margin-bottom: 4px;
    line-height: 1.2;
  }
  .kpi-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 15px;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--border);
  }
  th {
    background: #f8fafc;
    color: var(--text-dark);
    font-weight: 600;
    font-size: 0.85rem;
    padding: 12px 16px;
    text-align: left;
    border-bottom: 2px solid var(--border);
  }
  td {
    padding: 12px 16px;
    font-size: 0.9rem;
    border-bottom: 1px solid var(--border);
  }
  tr:last-child td {
    border-bottom: none;
  }
  .badge {
    display: inline-block;
    padding: 4px 8px;
    font-size: 0.75rem;
    font-weight: 600;
    border-radius: 6px;
  }
  .badge-high { background: #fef3c7; color: #d97706; }
  .badge-critical { background: #fee2e2; color: #dc2626; }
  
  .footer {
    margin-top: 50px;
    font-size: 0.8rem;
    color: #94a3b8;
    border-top: 1px solid var(--border);
    padding-top: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .btn-print {
    background: var(--accent);
    color: #fff;
    border: none;
    padding: 12px 24px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.9rem;
    font-weight: 600;
    transition: background 0.2s;
    font-family: 'Outfit', sans-serif;
    box-shadow: 0 4px 6px -1px rgba(27, 63, 154, 0.2);
  }
  .btn-print:hover {
    background: var(--accent-hover);
  }
  @media (max-width: 768px) {
    .grid-4, .grid-5, .grid-3 { grid-template-columns: 1fr 1fr; }
  }
  @media print {
    body { background-color: #fff; padding: 0; }
    .container { border: none; box-shadow: none; padding: 0; }
    .no-print { display: none; }
    .kpi-card { border: 1px solid #cbd5e1 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div class="no-print" style="max-width: 1000px; margin: 0 auto 20px auto; display: flex; justify-content: flex-end;">
  <button class="btn-print" onclick="window.print()">🖨️ Imprimir / Guardar como PDF</button>
</div>
<div class="container">
  <div class="header-banner">
    <h1 class="brand-title">Relatório Executivo — <span>CyberBoxSecurity</span></h1>
    <div class="meta-info">
      <div>Data de Emissão</div>
      <div style="font-weight: 600; color: var(--text-dark);">${date}</div>
    </div>
  </div>
  
  <h2>Utilizadores e Organizações</h2>
  <div class="grid-4">
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.utilizadores.total)}</div><div class="kpi-label">Utilizadores</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.utilizadores.gestores)}</div><div class="kpi-label">Gestores</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.utilizadores.admins)}</div><div class="kpi-label">Administradores</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.empresas.total)}</div><div class="kpi-label">Empresas</div></div>
  </div>

  <h2>Tickets de Suporte</h2>
  <div class="grid-5">
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.tickets.total)}</div><div class="kpi-label">Total</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.tickets.abertos)}</div><div class="kpi-label">Abertos</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.tickets.emCurso)}</div><div class="kpi-label">Em Curso</div></div>
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.tickets.fechados)}</div><div class="kpi-label">Fechados</div></div>
    <div class="kpi-card green"><div class="kpi-value">${fmt(summary.tickets.taxaResolucao)}%</div><div class="kpi-label">Taxa Resolução</div></div>
  </div>
  
  <div style="max-width: 400px; margin-bottom: 20px;">
    <table>
      <thead>
        <tr><th>Prioridade</th><th>Volume de Tickets</th></tr>
      </thead>
      <tbody>
        <tr><td><span class="badge badge-high">Alta</span></td><td><strong>${fmt(summary.tickets.prioridadeAlta)}</strong></td></tr>
        <tr><td><span class="badge badge-critical">Crítica</span></td><td><strong>${fmt(summary.tickets.prioridadeCritica)}</strong></td></tr>
      </tbody>
    </table>
  </div>

  <h2>Atividade de Autenticação (Hoje)</h2>
  <div class="grid-3">
    <div class="kpi-card"><div class="kpi-value">${fmt(summary.logs.totalHoje)}</div><div class="kpi-label">Eventos</div></div>
    <div class="kpi-card red"><div class="kpi-value">${fmt(summary.logs.loginsFalhadosHoje)}</div><div class="kpi-label">Logins Falhados</div></div>
    <div class="kpi-card green"><div class="kpi-value">${fmt(summary.logs.registosHoje)}</div><div class="kpi-label">Novos Registos</div></div>
  </div>

  </div>
</body>
</html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}
