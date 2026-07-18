import { useCallback, useEffect, useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { api, DashboardLayout, SimpleDialog, DetailModal, UserChatSection } from '../components/SharedComponents';

export default function UserDashboard({ user, onLogout }) {
  const [activeMenu, setActiveMenu] = useState(() => {
    return localStorage.getItem('clientActiveMenu') || 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('clientActiveMenu', activeMenu);
  }, [activeMenu]);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // States for tickets/incidents
  const [ticketsList, setTicketsList] = useState([]);
  const [showNewTicketDialog, setShowNewTicketDialog] = useState(false);
  const [showNewIncidentDialog, setShowNewIncidentDialog] = useState(false);
  
  // CNCS incident form
  const [incidentForm, setIncidentForm] = useState({
    titulo: '',
    descricao: '',
    sistemas_afetados: '',
    impacto: 'Médio',
    incident_date: '',
    contacto_nome: user.nome || '',
    contacto_email: user.email || '',
    utilizadores_afetados: '',
    medidas_mitigacao: '',
    tempo_recuperacao: '',
    outras_autoridades: 'Não'
  });

  // Support ticket form
  const [ticketForm, setTicketForm] = useState({
    titulo: '',
    descricao: '',
    prioridade: 'Baixa'
  });

  // States for assets (ativos)
  const [assetsList, setAssetsList] = useState([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [showAddAssetDialog, setShowAddAssetDialog] = useState(false);
  const [newAsset, setNewAsset] = useState({ nome: '', criticidade: 'Média' });
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvError, setCsvError] = useState('');

  // States for documents
  const [documentsList, setDocumentsList] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [showUploadDocDialog, setShowUploadDocDialog] = useState(false);
  const [newDoc, setNewDoc] = useState({ nome: '', tipo: 'documentacao' });
  const [currentPermissions, setCurrentPermissions] = useState(user.permissions);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [showRiskReport, setShowRiskReport] = useState(false);

  // Load dashboard data
  const loadDashboardData = useCallback(async () => {
    try {
      const idEmpresa = user.id_empresa || user.id;
      const [ticketsRes, assetsRes, docsRes, userRes] = await Promise.all([
        api.get(`/tickets?perfil=user&userId=${user.id}`),
        api.get(`/ativos?id_empresa=${idEmpresa}`),
        api.get(`/documentos?id_empresa=${idEmpresa}`),
        api.get(`/users/${user.id}`)
      ]);
      if (userRes.data.data.permissao_revogada) {
        alert('As suas permissões foram revogadas pelo administrador.');
        onLogout();
        return;
      }
      setTicketsList(ticketsRes.data.data || []);
      setAssetsList(assetsRes.data.data || []);
      setDocumentsList(docsRes.data.data || []);
      setCurrentPermissions(userRes.data.data.permissions);
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
    }
  }, [user.id, onLogout]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Handle standard support ticket creation
  const handleCreateTicket = async () => {
    if (!ticketForm.titulo.trim()) return;
    try {
      const response = await api.post('/tickets', {
        titulo: ticketForm.titulo.trim(),
        descricao: ticketForm.descricao.trim(),
        prioridade: ticketForm.prioridade,
        createdBy: user.id,
      });
      setTicketsList((current) => [response.data.data, ...current]);
      setTicketForm({ titulo: '', descricao: '', prioridade: 'Baixa' });
      setShowNewTicketDialog(false);
    } catch (error) {
      alert('Erro ao criar ticket: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle CNCS incident creation
  const handleCreateIncident = async () => {
    if (!incidentForm.titulo.trim()) return;
    try {
      const response = await api.post('/tickets', {
        titulo: `[INCIDENTE CNCS] ${incidentForm.titulo.trim()}`,
        descricao: incidentForm.descricao.trim(),
        prioridade: incidentForm.impacto === 'Crítico' || incidentForm.impacto === 'Alto' ? 'Alta' : 'Média',
        createdBy: user.id,
        incident_date: incidentForm.incident_date,
        sistemas_afetados: incidentForm.sistemas_afetados,
        impacto: incidentForm.impacto,
        contacto_nome: incidentForm.contacto_nome,
        contacto_email: incidentForm.contacto_email,
        utilizadores_afetados: incidentForm.utilizadores_afetados,
        medidas_mitigacao: incidentForm.medidas_mitigacao,
        tempo_recuperacao: incidentForm.tempo_recuperacao,
        outras_autoridades: incidentForm.outras_autoridades
      });
      setTicketsList((current) => [response.data.data, ...current]);
      setIncidentForm({
        titulo: '',
        descricao: '',
        sistemas_afetados: '',
        impacto: 'Médio',
        incident_date: '',
        contacto_nome: user.nome || '',
        contacto_email: user.email || '',
        utilizadores_afetados: '',
        medidas_mitigacao: '',
        tempo_recuperacao: '',
        outras_autoridades: 'Não'
      });
      setShowNewIncidentDialog(false);
      alert('Incidente CNCS submetido e registado com sucesso!');
    } catch (error) {
      alert('Erro ao registar incidente: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle CSV parsing
  // Handle CSV/Excel parsing
  const handleAssetFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCsvError('');
    setCsvPreview([]);

    const fileExt = file.name.split('.').pop().toLowerCase();
    const reader = new FileReader();

    if (fileExt === 'xlsx' || fileExt === 'xls' || fileExt === 'csv') {
      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          
          if (jsonData.length <= 1) {
            setCsvError('O ficheiro selecionado está vazio ou não contém dados suficientes.');
            return;
          }

          const headers = jsonData[0].map(h => String(h || '').trim().toLowerCase());
          const nomeIdx = headers.indexOf('nome');
          const critIdx = headers.indexOf('criticidade');

          const parsed = [];
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.length === 0) continue;

            let nome = '';
            let criticidade = 'Média';

            if (nomeIdx !== -1) {
              nome = row[nomeIdx] ? String(row[nomeIdx]).trim() : '';
              criticidade = row[critIdx] ? String(row[critIdx]).trim() : 'Média';
            } else {
              nome = row[0] ? String(row[0]).trim() : '';
              criticidade = row[1] ? String(row[1]).trim() : 'Média';
            }

            if (!nome) continue;

            if (!['Baixa', 'Média', 'Alta', 'Crítica'].includes(criticidade)) {
              criticidade = 'Média';
            }

            parsed.push({ nome, criticidade });
          }

          if (parsed.length === 0) {
            setCsvError('Não foi possível extrair nenhum ativo válido do ficheiro.');
          } else {
            setCsvPreview(parsed);
          }
        } catch (err) {
          console.error(err);
          setCsvError('Erro ao processar o ficheiro. Certifique-se de que é um ficheiro Excel ou CSV válido.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setCsvError('Formato de ficheiro não suportado. Por favor submeta um ficheiro Excel (.xlsx, .xls) ou CSV.');
    }
  };

  // Import parsed assets in bulk
  const handleImportAssets = async () => {
    if (csvPreview.length === 0) return;
    try {
      setAssetsLoading(true);
      const idEmpresa = user.id_empresa || user.id;
      const res = await api.post('/ativos/bulk', {
        id_empresa: idEmpresa,
        ativos: csvPreview
      });
      setAssetsList((current) => [...res.data.data, ...current]);
      setCsvPreview([]);
      setCsvError('');
      alert('Ativos importados com sucesso!');
    } catch (err) {
      alert('Erro ao importar ativos: ' + (err.response?.data?.message || err.message));
    } finally {
      setAssetsLoading(false);
    }
  };

  // Add a single asset manually
  const handleAddAssetManual = async () => {
    if (!newAsset.nome.trim()) return;
    try {
      setAssetsLoading(true);
      const idEmpresa = user.id_empresa || user.id;
      const res = await api.post('/ativos', {
        nome: newAsset.nome.trim(),
        criticidade: newAsset.criticidade,
        id_empresa: idEmpresa
      });
      setAssetsList((current) => [res.data.data, ...current]);
      setNewAsset({ nome: '', criticidade: 'Média' });
      setShowAddAssetDialog(false);
    } catch (err) {
      alert('Erro ao adicionar ativo: ' + (err.response?.data?.message || err.message));
    } finally {
      setAssetsLoading(false);
    }
  };

  // Delete an asset
  const handleDeleteAsset = async (id) => {
    if (!window.confirm('Tem a certeza que deseja eliminar este ativo?')) return;
    try {
      await api.delete(`/ativos/${id}`);
      setAssetsList((current) => current.filter(a => a.id_ativo !== id));
    } catch (err) {
      alert('Erro ao eliminar ativo.');
    }
  };

  // Handle document upload simulation
  const handleUploadDoc = async () => {
    if (!newDoc.nome.trim()) return;
    try {
      setDocsLoading(true);
      const idEmpresa = user.id_empresa || user.id;
      const caminhoFicheiro = newDoc.caminho || `/uploads/${newDoc.nome.trim().replace(/\s+/g, '_')}_${Date.now()}.pdf`;
      const res = await api.post('/documentos', {
        nome: newDoc.nome.trim(),
        caminho: caminhoFicheiro,
        tipo: newDoc.tipo,
        id_empresa: idEmpresa,
        uploaded_by: user.id
      });
      setDocumentsList((current) => [res.data.data, ...current]);
      setNewDoc({ nome: '', tipo: 'documentacao' });
      setShowUploadDocDialog(false);
      alert('Documento registado com sucesso!');
    } catch (err) {
      alert('Erro ao enviar documento: ' + (err.response?.data?.message || err.message));
    } finally {
      setDocsLoading(false);
    }
  };

  // Delete document
  const handleDeleteDoc = async (id) => {
    if (!window.confirm('Tem a certeza que deseja eliminar este documento?')) return;
    try {
      await api.delete(`/documentos/${id}`);
      setDocumentsList((current) => current.filter(d => d.id_documento !== id));
    } catch (err) {
      alert('Erro ao eliminar documento.');
    }
  };

  const filteredMenuItems = useMemo(() => {
    const items = [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'ativos', label: 'Ativos Tecnológicos' },
      { id: 'incidentes', label: 'Incidentes & Pedidos' },
      { id: 'ficheiros', label: 'Documentos' },
      { id: 'chat', label: 'Chat Operacional' },
      { id: 'help', label: 'Centro de Ajuda' },
    ];
    if (!currentPermissions) return items;
    const allowed = currentPermissions.split(',');
    return items.filter((item) => allowed.includes(item.id));
  }, [currentPermissions]);

  useEffect(() => {
    if (filteredMenuItems.length > 0 && !filteredMenuItems.some((item) => item.id === activeMenu)) {
      setActiveMenu(filteredMenuItems[0].id);
    }
  }, [filteredMenuItems, activeMenu]);

  return (
    <>
      <DetailModal item={selectedItem} title="Detalhes" onClose={() => setSelectedItem(null)} />

      {viewingDoc && (
        <SimpleDialog show={Boolean(viewingDoc)} title={`Visualizar: ${viewingDoc.nome}`} description={`Ficheiro: ${viewingDoc.nome}`} onClose={() => setViewingDoc(null)}>
          <div className="mb-3">
            {(() => {
              if (!viewingDoc.caminho) return <p className="text-muted">Nenhum ficheiro associado.</p>;
              
              if (viewingDoc.caminho.startsWith('data:image/')) {
                return (
                  <div className="text-center p-2 bg-light rounded border border-light-subtle">
                    <img src={viewingDoc.caminho} alt={viewingDoc.nome} style={{ maxWidth: '100%', maxHeight: '350px', objectFit: 'contain' }} />
                  </div>
                );
              }

              if (viewingDoc.caminho.startsWith('data:application/pdf')) {
                return (
                  <div className="bg-light rounded border border-light-subtle" style={{ height: '400px' }}>
                    <iframe src={viewingDoc.caminho} title={viewingDoc.nome} width="100%" height="100%" style={{ border: 'none' }} />
                  </div>
                );
              }

              if (viewingDoc.caminho.startsWith('data:text/') || viewingDoc.caminho.startsWith('data:application/json')) {
                try {
                  const base64Content = viewingDoc.caminho.split(',')[1];
                  const decodedText = atob(base64Content);
                  return (
                    <pre className="p-3 bg-light text-dark border rounded overflow-auto font-monospace" style={{ maxHeight: '350px', fontSize: '0.85rem', borderColor: '#e2e8f0' }}>
                      {decodedText}
                    </pre>
                  );
                } catch (e) {
                  return <p className="text-muted font-monospace">Erro ao ler ficheiro de texto.</p>;
                }
              }

              return (
                <div className="card bg-light text-dark p-3 mb-3 font-monospace" style={{ fontSize: '0.85rem', minHeight: 180, borderColor: '#e2e8f0' }}>
                  <div className="border-bottom border-secondary pb-2 mb-3 d-flex justify-content-between align-items-center">
                    <span className="text-warning fw-bold">🛡️ LUMERA SECURE PROTOCOL</span>
                    <span className="badge bg-secondary text-capitalize">{viewingDoc.tipo}</span>
                  </div>
                  <div><strong>Documento:</strong> {viewingDoc.nome}</div>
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

      {/* Support Ticket Dialog */}
      <SimpleDialog show={showNewTicketDialog} title="Criar Novo Ticket" description="Submeta um pedido de suporte genérico" onClose={() => setShowNewTicketDialog(false)}>
        <div className="d-grid gap-3 text-dark">
          <label className="form-label mb-0 small text-dark">Assunto do Pedido</label>
          <input className="form-control" placeholder="Ex: Dificuldade em aceder à VPN" value={ticketForm.titulo} onChange={(e) => setTicketForm({ ...ticketForm, titulo: e.target.value })} />
          <label className="form-label mb-0 small text-dark">Descrição Detalhada</label>
          <textarea className="form-control" rows="4" placeholder="Descreva aqui o problem ou dúvida..." value={ticketForm.descricao} onChange={(e) => setTicketForm({ ...ticketForm, descricao: e.target.value })}></textarea>
          <label className="form-label mb-0 small text-dark">Prioridade Estimada</label>
          <select className="form-select" value={ticketForm.prioridade} onChange={(e) => setTicketForm({ ...ticketForm, prioridade: e.target.value })}>
            <option>Baixa</option>
            <option>Média</option>
            <option>Alta</option>
          </select>
          <div className="d-flex gap-2 justify-content-end mt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowNewTicketDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleCreateTicket}>Submeter Ticket</button>
          </div>
        </div>
      </SimpleDialog>

      {/* CNCS Incident Dialog */}
      <SimpleDialog show={showNewIncidentDialog} title="Reportar Incidente (Formulário CNCS)" description="Registo baseado nos requisitos oficiais do Centro Nacional de Cibersegurança (CNCS)" onClose={() => setShowNewIncidentDialog(false)}>
        <div className="d-grid gap-3 overflow-auto p-1 text-dark" style={{ maxHeight: '75vh' }}>
          <div>
            <label className="form-label mb-1 small text-dark">Título do Incidente *</label>
            <input className="form-control" placeholder="Ex: Suspeita de infeção por Ransomware" value={incidentForm.titulo} onChange={(e) => setIncidentForm({ ...incidentForm, titulo: e.target.value })} required />
          </div>
          <div>
            <label className="form-label mb-1 small text-dark">Sistemas e Serviços Afetados *</label>
            <input className="form-control" placeholder="Ex: Servidor de base de dados ERP, computadores de secretária" value={incidentForm.sistemas_afetados} onChange={(e) => setIncidentForm({ ...incidentForm, sistemas_afetados: e.target.value })} required />
          </div>
          
          <div className="row g-2">
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">Grau de Impacto Estipulado *</label>
              <select className="form-select" value={incidentForm.impacto} onChange={(e) => setIncidentForm({ ...incidentForm, impacto: e.target.value })}>
                <option value="Baixo">Baixo (Sem perturbação de serviços essenciais)</option>
                <option value="Médio">Médio (Perturbação temporária ou contida)</option>
                <option value="Alto">Alto (Interrupção parcial de serviços críticos)</option>
                <option value="Crítico">Crítico (Indisponibilidade total de infraestrutura)</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">Data e Hora de Início *</label>
              <input type="datetime-local" className="form-control" value={incidentForm.incident_date} onChange={(e) => setIncidentForm({ ...incidentForm, incident_date: e.target.value })} required />
            </div>
          </div>

          <div className="row g-2">
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">N.º Estimado de Utilizadores Afetados</label>
              <input className="form-control" placeholder="Ex: 50 colaboradores / todos" value={incidentForm.utilizadores_afetados} onChange={(e) => setIncidentForm({ ...incidentForm, utilizadores_afetados: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">Tempo Estimado de Recuperação</label>
              <input className="form-control" placeholder="Ex: 4 horas, 2 dias" value={incidentForm.tempo_recuperacao} onChange={(e) => setIncidentForm({ ...incidentForm, tempo_recuperacao: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="form-label mb-1 small text-dark">Descrição dos Acontecimentos / Vetor de Ataque</label>
            <textarea className="form-control" rows="3" placeholder="Descreva detalhadamente o comportamento anómalo observado e como foi detetado..." value={incidentForm.descricao} onChange={(e) => setIncidentForm({ ...incidentForm, descricao: e.target.value })}></textarea>
          </div>

          <div>
            <label className="form-label mb-1 small text-dark">Medidas de Mitigação Adotadas de Imediato</label>
            <textarea className="form-control" rows="2" placeholder="Ex: Isolamento da rede, restauro de backups, bloqueio de portas..." value={incidentForm.medidas_mitigacao} onChange={(e) => setIncidentForm({ ...incidentForm, medidas_mitigacao: e.target.value })}></textarea>
          </div>

          <div>
            <label className="form-label mb-1 small text-dark">Reportado a Outras Autoridades (Polícia Judiciária, CNPD, etc.)?</label>
            <select className="form-select" value={incidentForm.outras_autoridades} onChange={(e) => setIncidentForm({ ...incidentForm, outras_autoridades: e.target.value })}>
              <option value="Não">Não</option>
              <option value="Sim - Polícia Judiciária">Sim - Polícia Judiciária (PJ)</option>
              <option value="Sim - CNPD">Sim - Comissão Nacional de Proteção de Dados (CNPD)</option>
              <option value="Sim - Ambas">Sim - Ambas as entidades</option>
              <option value="Sim - Outras">Sim - Outras entidades competentes</option>
            </select>
          </div>

          <hr className="my-1 border-secondary" />
          
          <div className="row g-2">
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">Nome do Ponto de Contacto Permanente</label>
              <input className="form-control" value={incidentForm.contacto_nome} onChange={(e) => setIncidentForm({ ...incidentForm, contacto_nome: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label mb-1 small text-dark">Email do Ponto de Contacto</label>
              <input type="email" className="form-control" value={incidentForm.contacto_email} onChange={(e) => setIncidentForm({ ...incidentForm, contacto_email: e.target.value })} />
            </div>
          </div>
          
          <div className="d-flex gap-2 justify-content-end mt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowNewIncidentDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleCreateIncident}>Submeter Incidente</button>
          </div>
        </div>
      </SimpleDialog>

      {/* Manual Asset Dialog */}
      <SimpleDialog show={showAddAssetDialog} title="Adicionar Ativo Manualmente" description="Registe um novo ativo tecnológico no inventário" onClose={() => setShowAddAssetDialog(false)}>
        <div className="d-grid gap-3 text-dark">
          <div>
            <label className="form-label mb-1 small text-dark">Nome do Ativo</label>
            <input className="form-control" placeholder="Ex: Servidor Produção AWS" value={newAsset.nome} onChange={(e) => setNewAsset({ ...newAsset, nome: e.target.value })} />
          </div>
          <div>
            <label className="form-label mb-1 small text-dark">Criticidade</label>
            <select className="form-select" value={newAsset.criticidade} onChange={(e) => setNewAsset({ ...newAsset, criticidade: e.target.value })}>
              <option value="Baixa">Baixa</option>
              <option value="Média">Média</option>
              <option value="Alta">Alta</option>
              <option value="Crítica">Crítica</option>
            </select>
          </div>
          <div className="d-flex gap-2 justify-content-end mt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowAddAssetDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleAddAssetManual}>Adicionar Ativo</button>
          </div>
        </div>
      </SimpleDialog>

      {/* Upload Document Dialog */}
      <SimpleDialog show={showUploadDocDialog} title="Registrar Documento / Evidência" description="Carregue relatórios de auditoria, pen tests ou documentação interna" onClose={() => setShowUploadDocDialog(false)}>
        <div className="d-grid gap-3 text-dark">
          <div>
            <label className="form-label mb-1 small text-dark">Selecionar Ficheiro</label>
            <input
              type="file"
              className="form-control"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    setNewDoc({
                      ...newDoc,
                      nome: file.name,
                      caminho: event.target.result
                    });
                  };
                  reader.readAsDataURL(file);
                }
              }}
            />
          </div>
          <div>
            <label className="form-label mb-1 small text-dark">Nome do Ficheiro / Identificação</label>
            <input className="form-control" placeholder="Ex: Relatório de Pen Test Q2" value={newDoc.nome} onChange={(e) => setNewDoc({ ...newDoc, nome: e.target.value })} />
          </div>
          <div>
            <label className="form-label mb-1 small text-dark">Tipo de Ficheiro</label>
            <select className="form-select" value={newDoc.tipo} onChange={(e) => setNewDoc({ ...newDoc, tipo: e.target.value })}>
              <option value="documentacao">Documentação Interna</option>
              <option value="pentest">Relatório de Pen Test</option>
              <option value="evidencia">Outra Evidência</option>
            </select>
          </div>
          <div className="d-flex gap-2 justify-content-end mt-2">
            <button className="btn btn-outline-secondary" onClick={() => setShowUploadDocDialog(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleUploadDoc}>Registrar Ficheiro</button>
          </div>
        </div>
      </SimpleDialog>

      <SimpleDialog show={showRiskReport} title="Relatório de Avaliação de Risco & Conformidade NIS2" description="Análise detalhada de conformidade regulamentar" onClose={() => setShowRiskReport(false)} size="modal-dialog modal-lg">
        <div className="d-grid gap-4 text-dark p-1">
          {/* Executive summary */}
          <div className="p-3 border rounded bg-light">
            <h6 className="fw-bold text-primary mb-2">Resumo Executivo</h6>
            <div className="d-flex align-items-center gap-3">
              <div className="progress-circle border border-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 64, height: 64, flexShrink: 0, backgroundColor: '#e8f0ff' }}>
                <span className="fw-bold text-primary" style={{ fontSize: '1.1rem' }}>82%</span>
              </div>
              <p className="small text-muted mb-0" style={{ lineHeight: '1.6' }}>
                A maturidade estimada da sua infraestrutura crítica é de <strong>82%</strong>. A conformidade regulamentar com a Diretiva Europeia NIS2 em Portugal exige uma classificação mínima de <strong>85%</strong> (Entidades Importantes) ou <strong>90%</strong> (Entidades Essenciais).
              </p>
            </div>
          </div>

          {/* Compliance Checklist */}
          <div>
            <h6 className="fw-bold text-dark mb-3">Checklist de Controlos Críticos</h6>
            <div className="d-flex flex-column gap-2 small text-muted">
              <div className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                <span>1. Controlo de Acessos Lógicos & Autenticação Forte (MFA)</span>
                <span className="badge bg-success">Conforme</span>
              </div>
              <div className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                <span>2. Políticas de Segurança da Informação & Auditoria Anual</span>
                <span className="badge bg-success">Conforme</span>
              </div>
              <div className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                <span>3. Gestão de Inventário de Ativos Tecnológicos</span>
                <span className="badge bg-warning text-dark">Em Progresso ({assetsList.length} ativos)</span>
              </div>
              <div className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                <span>4. Plano de Resiliência & Continuidade de Negócio</span>
                <span className="badge bg-success">Conforme</span>
              </div>
              <div className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                <span>5. Notificação de Incidentes & Ponto de Contacto Permanente</span>
                <span className="badge bg-danger">Vulnerabilidade Exposta</span>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div>
            <h6 className="fw-bold text-dark mb-2">Recomendações e Próximos Passos</h6>
            <ul className="small text-muted ps-3 mb-0" style={{ lineHeight: '1.8' }}>
              <li><strong>Inventário Técnico:</strong> Certifique-se de que todos os ativos críticos e servidores estão registados. Pode importar o inventário completo a partir do menu <em>"Ativos Tecnológicos"</em>.</li>
              <li><strong>Segurança 24/7:</strong> Designe ou configure o Ponto de Contacto Permanente (Nome, Email e Telefone) nas informações gerais para a devida notificação ao CERT.PT em caso de incidente de cibersegurança relevante.</li>
              <li><strong>Testes de Penetração:</strong> Recomenda-se a realização de uma gap-analysis e novos Pen Tests em cada trimestre para auditar a resiliência dos sistemas.</li>
            </ul>
          </div>

          <div className="d-flex justify-content-end mt-2 pt-2 border-top">
            <button className="btn btn-outline-secondary" onClick={() => setShowRiskReport(false)}>Fechar Relatório</button>
          </div>
        </div>
      </SimpleDialog>

      <DashboardLayout
        user={user}
        title="Painel de Segurança do Cliente"
        subtitle={`Bem-vindo ao Lumera Security, ${user.nome}!`}
        menuItems={filteredMenuItems}
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        onLogout={onLogout}
        avatarClass="list-avatar user"
      >
        {activeMenu === 'dashboard' && (
          <div className="d-grid gap-4">
            {/* Stats row (similar to manager's dashboard) */}
            <div className="row g-4">
              {[
                ['Ativos Registados', String(assetsList.length)],
                ['Tickets Abertos', String(ticketsList.filter(t => t.status === 'Aberto').length)],
                ['Tickets Resolvidos', String(ticketsList.filter(t => t.status === 'Resolvido').length)],
                ['Ficheiros Submetidos', String(documentsList.length)],
              ].map(([title, value]) => (
                <div className="col-md-6 col-xl-3" key={title}>
                  <div className="card shadow-sm border-0 h-100">
                    <div className="card-body">
                      <div className="text-muted small mb-2">{title}</div>
                      <div className="fs-3 fw-semibold text-dark">{value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Risk Assessment & Quick Actions side by side */}
            <div className="row g-3">
              <div className="col-lg-6">
                <div className="card shadow-sm border-0 h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h4 className="h5 fw-bold text-primary mb-0">Avaliação de Risco & Conformidade NIS2</h4>
                      <button className="btn btn-sm btn-outline-primary py-1 px-2" onClick={() => setShowRiskReport(true)}>
                        Ver Report
                      </button>
                    </div>
                    <p className="small text-muted mb-4">Maturidade geral estimada face aos controlos técnicos obrigatórios da Diretiva NIS2 em Portugal.</p>
                    <div className="d-flex align-items-center gap-4">
                      <div className="progress-circle border border-primary rounded-circle d-flex align-items-center justify-content-center shadow-lg" style={{ width: 90, height: 90, backgroundColor: '#e8f0ff' }}>
                        <span className="fs-3 fw-bold text-primary">82%</span>
                      </div>
                      <div className="small text-muted">
                        <div className="mb-1"><span className="badge bg-success me-2">■ Conforme</span> 12 controlos técnicos</div>
                        <div className="mb-1"><span className="badge bg-warning text-dark me-2">■ Em Curso</span> 3 controlos em progresso</div>
                        <div><span className="badge bg-danger me-2">■ Crítico</span> 1 vulnerabilidade exposta</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card shadow-sm border-0 h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                      <h5 className="h6 fw-bold text-dark mb-3">Ações Rápidas</h5>
                      <p className="small text-muted mb-4">Aceda rapidamente aos principais recursos de segurança e reporte.</p>
                    </div>
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <button className="btn btn-sm btn-danger animate-pulse" onClick={() => setShowNewIncidentDialog(true)}>
                        <i className="bi bi-shield-exclamation me-1"></i>Reportar Incidente (CNCS)
                      </button>
                      <button className="btn btn-sm btn-primary" onClick={() => setShowNewTicketDialog(true)}>
                        <i className="bi bi-chat-left-dots me-1"></i>Novo Ticket
                      </button>
                      <button className="btn btn-sm btn-outline-primary" onClick={() => setActiveMenu('ativos')}>
                        <i className="bi bi-file-earmark-excel me-1"></i>Importar Inventário
                      </button>
                      <button className="btn btn-sm btn-outline-info" onClick={() => setShowUploadDocDialog(true)}>
                        <i className="bi bi-upload me-1"></i>Submeter Documentos
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent tickets list */}
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h5 className="h6 fw-bold text-dark mb-3">Pedidos e Incidentes Recentes</h5>
                {ticketsList.length === 0 ? (
                  <p className="text-muted small mb-0">Não foram encontrados registos de incidentes ou tickets.</p>
                ) : (
                  <div className="d-grid gap-2">
                    {ticketsList.slice(0, 3).map(ticket => (
                      <div className="admin-list-row" key={ticket.id}>
                        <div className="flex-grow-1">
                          <div className="fw-medium text-dark">{ticket.title}</div>
                          <div className="small text-muted">Submetido a: {ticket.created} • Assinalado a: {ticket.assignee}</div>
                        </div>
                        <span className={`badge ${ticket.status === 'Resolvido' ? 'bg-success' : ticket.status === 'Em Curso' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                          {ticket.status}
                        </span>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(ticket)}>Ver</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeMenu === 'ativos' && (
          <div className="d-grid gap-4">
            {/* Excel / CSV Import */}
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h5 className="h6 fw-bold text-dark mb-2">Importar Inventário de Ativos Tecnológicos</h5>
                <p className="small text-muted mb-4">Carregue um ficheiro Excel (.xlsx, .xls) ou CSV contendo a lista dos seus servidores, infraestruturas ou equipamentos.</p>
                
                <div className="detail-box mb-4 text-dark" style={{ backgroundColor: '#e8f0ff', borderColor: '#b3d1ff' }}>
                  <span className="fw-bold text-dark d-block mb-1">Formato de Ficheiro esperado:</span>
                  <code className="text-info d-block small mb-2">Duas colunas: "Nome" e "Criticidade" (na primeira linha / cabeçalho)</code>
                  <span className="small text-muted d-block">Exemplo de ativos:</span>
                  <code className="text-muted d-block small">Servidor Web Principal (Criticidade: Alta)</code>
                  <code className="text-muted d-block small">Base de Dados ERP (Criticidade: Crítica)</code>
                </div>

                <div className="row g-3 align-items-center">
                  <div className="col-md-6">
                    <input type="file" accept=".xlsx,.xls,.csv" className="form-control" onChange={handleAssetFileChange} />
                  </div>
                  <div className="col-md-6 d-flex gap-2">
                    <button className="btn btn-primary" onClick={handleImportAssets} disabled={csvPreview.length === 0 || assetsLoading}>
                      {assetsLoading ? 'A importar...' : `Importar ${csvPreview.length} Ativos`}
                    </button>
                    <button className="btn btn-outline-primary" onClick={() => setShowAddAssetDialog(true)}>
                      Criar Ativo Manual
                    </button>
                  </div>
                </div>

                {csvError && <div className="alert alert-danger py-2 mt-3 small">{csvError}</div>}

                {csvPreview.length > 0 && (
                  <div className="mt-4">
                    <h6 className="fw-bold text-dark mb-2">Pré-visualização da Importação</h6>
                    <div className="table-responsive" style={{ maxHeight: 200 }}>
                      <table className="table table-dark table-striped table-sm">
                        <thead>
                          <tr>
                            <th>Nome do Ativo</th>
                            <th>Criticidade</th>
                          </tr>
                        </thead>
                        <tbody>
                          {csvPreview.map((item, idx) => (
                            <tr key={idx}>
                              <td>{item.nome}</td>
                              <td>{item.criticidade}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Assets list */}
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h5 className="h6 fw-bold text-dark mb-3">Ativos Tecnológicos Registados</h5>
                {assetsList.length === 0 ? (
                  <p className="text-muted small mb-0">Não foram registados ativos no seu inventário técnico. Utilize o formulário acima para importar ativos.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-dark table-hover">
                      <thead>
                        <tr>
                          <th>Nome do Ativo</th>
                          <th>Criticidade</th>
                          <th>Data de Registo</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assetsList.map((asset) => (
                          <tr key={asset.id_ativo}>
                            <td className="text-white">{asset.nome}</td>
                            <td>
                              <span className={`badge ${asset.criticidade === 'Crítica' || asset.criticidade === 'Alta' ? 'bg-danger' : asset.criticidade === 'Média' ? 'bg-warning text-dark' : 'bg-success'}`}>
                                {asset.criticidade}
                              </span>
                            </td>
                            <td className="text-muted small">Disponível</td>
                            <td>
                              <button className="btn btn-sm btn-outline-danger py-0 px-2" onClick={() => handleDeleteAsset(asset.id_ativo)}>Eliminar</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeMenu === 'incidentes' && (
          <div className="d-grid gap-4">
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <h5 className="h6 fw-bold text-dark mb-1">Pedidos de Suporte e Incidentes de Segurança</h5>
                    <p className="small text-muted mb-0">Comunique incidentes e submeta pedidos de intervenção ou gap-analysis NIS2.</p>
                  </div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-danger" onClick={() => setShowNewIncidentDialog(true)}>
                      <i className="bi bi-shield-exclamation me-2"></i>Reportar Incidente CNCS
                    </button>
                    <button className="btn btn-primary" onClick={() => setShowNewTicketDialog(true)}>
                      Novo Ticket
                    </button>
                  </div>
                </div>

                {ticketsList.length === 0 ? (
                  <p className="text-muted small mb-0">Sem incidentes ou tickets comunicados até ao momento.</p>
                ) : (
                  <div className="d-grid gap-3">
                    {ticketsList.map((ticket) => (
                      <div className="admin-list-row" key={ticket.id}>
                        <div className="flex-grow-1">
                          <div className="fw-medium text-dark">{ticket.title}</div>
                          <div className="small text-muted">
                            Prioridade: {ticket.priority} • Submetido em: {ticket.created} • Assigned to: {ticket.assignee}
                          </div>
                          {ticket.sistemas_afetados && (
                            <div className="small text-warning mt-2">
                              Sistemas afetados: {ticket.sistemas_afetados} (Impacto CNCS: {ticket.impacto})
                            </div>
                          )}
                        </div>
                        <span className={`badge ${ticket.status === 'Resolvido' ? 'bg-success' : ticket.status === 'Em Curso' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                          {ticket.status}
                        </span>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedItem(ticket)}>Ver Detalhes</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeMenu === 'ficheiros' && (
          <div className="d-grid gap-4">
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <h5 className="h6 fw-bold text-dark mb-1">Repositório de Ficheiros e Documentação</h5>
                    <p className="small text-muted mb-0">Partilhe e descarregue documentos técnicos, relatórios de Pen Tests e evidências NIS2.</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setShowUploadDocDialog(true)}>
                    Registrar Ficheiro
                  </button>
                </div>

                <div className="row g-4">
                  {[
                    { id: 'documentacao', label: 'Documentação Interna', desc: 'Manuais, diagramas e políticas corporativas.' },
                    { id: 'pentest', label: 'Relatórios de Pen Tests', desc: 'Resultados de testes de penetração e auditorias de cibersegurança.' },
                    { id: 'evidencia', label: 'Outras Evidências', desc: 'Evidências adicionais de conformidade NIS2.' },
                  ].map((cat) => {
                    const filtered = documentsList.filter(d => d.tipo === cat.id);
                    return (
                      <div className="col-md-4" key={cat.id}>
                        <div className="card shadow-sm border-0 h-100" style={{ backgroundColor: '#f8fafc' }}>
                          <div className="card-body d-flex flex-column justify-content-between">
                            <div>
                              <h6 className="fw-bold text-dark mb-1">{cat.label}</h6>
                              <p className="small text-muted mb-3">{cat.desc}</p>
                              
                              {filtered.length === 0 ? (
                                <p className="text-muted small">Sem ficheiros registados nesta categoria.</p>
                              ) : (
                                <div className="d-grid gap-2 mb-3">
                                  {filtered.map(doc => (
                                    <div key={doc.id_documento} className="p-2 border rounded bg-white d-flex justify-content-between align-items-center" style={{ borderColor: '#e2e8f0' }}>
                                      <span className="small text-truncate text-muted me-2" style={{ maxWidth: 140 }} title={doc.nome}>
                                        {doc.nome}
                                      </span>
                                      <div className="d-flex gap-1">
                                        <button className="btn btn-xs btn-outline-primary py-0 px-2" onClick={() => setViewingDoc(doc)}>Ver</button>
                                        <button className="btn btn-xs btn-outline-danger py-0 px-2" onClick={() => handleDeleteDoc(doc.id_documento)}>X</button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeMenu === 'chat' && <UserChatSection user={user} />}

        {activeMenu === 'help' && (
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="h5 mb-3 text-dark">Centro de Ajuda</h3>
              <div className="d-grid gap-3">
                {[
                  ['Como reportar um incidente de segurança oficial?', 'Aceda ao menu "Incidentes & Pedidos" e clique no botão "Reportar Incidente CNCS". Preencha os detalhes como sistemas afetados, impacto e contacto permanente.'],
                  ['Como devo formatar o ficheiro CSV para importar ativos?', 'O ficheiro CSV deve conter um cabeçalho "Nome,Criticidade" na primeira linha, seguido das definições dos ativos nas linhas subsequentes.'],
                  ['Onde posso ver o relatório de avaliação de risco da minha empresa?', 'A avaliação de risco geral e maturidade regulamentar é apresentada no painel principal ("Painel Geral") no canto superior esquerdo.'],
                ].map(([question, answer]) => (
                  <details className="detail-box text-dark animate-pulse" style={{ backgroundColor: '#e8f0ff', borderColor: '#b3d1ff' }} key={question}>
                    <summary className="text-dark fw-medium cursor-pointer" style={{ outline: 'none' }}>{question}</summary>
                    <p className="small text-muted mt-3 mb-0">{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </>
  );
}
