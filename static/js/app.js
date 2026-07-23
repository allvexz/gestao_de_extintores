/* ===================================================================
   CL31 SST 4.0 — Safety Analytics | JAVASCRIPT PRINCIPAL
   =================================================================== */
const API_BASE = '';

/* ---------------------------- helpers ---------------------------- */
function toast(msg, isError=false){
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=> el.remove(), 4000);
}
async function api(path, options={}){
  const res = await fetch(API_BASE + path, {
    headers: {'Content-Type':'application/json'},
    ...options
  });
  let data = null;
  try{ data = await res.json(); }catch(e){}
  if(!res.ok){
    throw new Error((data && (data.erro || data.mensagem)) || 'Erro na requisição');
  }
  return data;
}
function fmtDate(d){
  if(!d) return '—';
  const dt = new Date(d);
  if(isNaN(dt)) return d;
  return dt.toLocaleDateString('pt-BR');
}
function initials(name){
  return (name||'?').split(' ').filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase();
}
function situacao(dataVencimento, statusFlag){
  if(!dataVencimento) return {label:'—', cls:'badge-gray'};
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const venc = new Date(dataVencimento);
  const em30 = new Date(hoje); em30.setDate(em30.getDate()+30);
  if(statusFlag === 'Vencido' || venc < hoje) return {label:'Vencido', cls:'badge-red'};
  if(venc <= em30) return {label:'Vencendo', cls:'badge-amber'};
  return {label:'Em dia', cls:'badge-green'};
}
function openModal(id){ document.getElementById(id).classList.add('open'); }
function closeModal(id){ document.getElementById(id).classList.remove('open'); }

/* ---------------------------- navigation ---------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
      btn.classList.add('active');
      const page = btn.dataset.page;
      document.getElementById('page-'+page).classList.add('active');
      if(page==='dashboard') loadDashboard();
      if(page==='funcionarios') loadFuncionarios();
      if(page==='treinamentos') loadTreinamentos();
      if(page==='registros') loadRegistros();
      if(page==='notificacoes') loadNotificacoes();
      if(page==='extintores') loadExtintores();
    });
  });
  loadDashboard();
  loadTreinamentos(true);
});

/* ===================================================================
   FUNCIONARIOS
   =================================================================== */
let funcSearchTimer;
function debounceSearchFunc(){
  clearTimeout(funcSearchTimer);
  funcSearchTimer = setTimeout(loadFuncionarios, 300);
}
let funcionariosCache = [];

async function loadFuncionarios(){
  const nome = document.getElementById('func-search').value.trim();
  const body = document.getElementById('func-body');
  try{
    const qs = nome ? ('?nome=' + encodeURIComponent(nome)) : '';
    const data = await api('/api/funcionario/buscar' + qs);
    funcionariosCache = data;
    document.getElementById('func-count').textContent = `Mostrando ${data.length} funcionario(s)`;
    if(!data.length){
      body.innerHTML = `<tr><td colspan="6"><div class="empty-state">Nenhum funcionario encontrado.</div></td></tr>`;
      return;
    }
    body.innerHTML = data.map(f => `
      <tr>
        <td style="display:flex;align-items:center;gap:10px;">
          <div class="avatar" style="width:30px;height:30px;font-size:11px;background:var(--blue);">${initials(f.nome)}</div>
          <span class="cell-strong">${f.nome}</span>
        </td>
        <td>${f.cpf || '—'}</td>
        <td>${f.cargo || '—'}</td>
        <td>${f.setor || '—'}</td>
        <td><div>${f.telefone || '—'}</div><div class="cell-sub">${f.email || ''}</div></td>
        <td class="row-actions">
          <button class="btn-ghost" onclick="editFuncionario(${f.id_funcionario})" title="Editar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-danger-ghost" onclick="deleteFuncionario(${f.id_funcionario})" title="Excluir">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/></svg>
          </button>
        </td>
      </tr>
    `).join('');
  }catch(e){
    body.innerHTML = `<tr><td colspan="6"><div class="empty-state">Nao foi possivel carregar os funcionarios. ${e.message}</div></td></tr>`;
  }
}

function openFuncModal(){
  document.getElementById('func-modal-title').textContent = 'Novo Funcionario';
  ['func-id','func-nome','func-cpf','func-cargo','func-setor','func-email','func-telefone','func-whatsapp']
    .forEach(id => document.getElementById(id).value = '');
  openModal('overlay-func');
}
function editFuncionario(id){
  const f = funcionariosCache.find(x => x.id_funcionario === id);
  if(!f) return;
  document.getElementById('func-modal-title').textContent = 'Editar Funcionario';
  document.getElementById('func-id').value = f.id_funcionario;
  document.getElementById('func-nome').value = f.nome || '';
  document.getElementById('func-cpf').value = f.cpf || '';
  document.getElementById('func-cargo').value = f.cargo || '';
  document.getElementById('func-setor').value = f.setor || '';
  document.getElementById('func-email').value = f.email || '';
  document.getElementById('func-telefone').value = f.telefone || '';
  document.getElementById('func-whatsapp').value = f.whatsapp || '';
  openModal('overlay-func');
}
async function saveFuncionario(){
  const id = document.getElementById('func-id').value;
  const payload = {
    nome: document.getElementById('func-nome').value.trim(),
    cpf: document.getElementById('func-cpf').value.trim(),
    cargo: document.getElementById('func-cargo').value.trim(),
    setor: document.getElementById('func-setor').value.trim(),
    email: document.getElementById('func-email').value.trim(),
    telefone: document.getElementById('func-telefone').value.trim(),
    whatsapp: document.getElementById('func-whatsapp').value.trim(),
  };
  if(!payload.nome || !payload.cpf || !payload.cargo || !payload.setor || !payload.email || !payload.telefone){
    toast('Preencha todos os campos obrigatorios.', true); return;
  }
  try{
    if(id){
      await api('/api/funcionario/'+id, {method:'PUT', body:JSON.stringify(payload)});
      toast('Funcionario atualizado com sucesso!');
    }else{
      await api('/api/funcionario', {method:'POST', body:JSON.stringify(payload)});
      toast('Funcionario cadastrado com sucesso!');
    }
    closeModal('overlay-func');
    loadFuncionarios();
  }catch(e){ toast(e.message, true); }
}
async function deleteFuncionario(id){
  if(!confirm('Excluir este funcionario? Essa acao nao pode ser desfeita.')) return;
  try{
    await api('/api/funcionario/'+id, {method:'DELETE'});
    toast('Funcionario excluido.');
    loadFuncionarios();
  }catch(e){ toast(e.message, true); }
}

/* ===================================================================
   TREINAMENTOS
   =================================================================== */
let treinoSearchTimer;
function debounceSearchTreino(){
  clearTimeout(treinoSearchTimer);
  treinoSearchTimer = setTimeout(loadTreinamentos, 300);
}
let treinamentosCache = [];

async function loadTreinamentos(fillSelectsOnly=false){
  try{
    const nome = document.getElementById('treino-search') ? document.getElementById('treino-search').value.trim() : '';
    const path = nome ? '/api/treinamento/buscar?nome=' + encodeURIComponent(nome) : '/api/treinamento';
    const data = await api(path);
    treinamentosCache = data;
    fillTreinamentoSelects(data);
    if(fillSelectsOnly) return;

    const body = document.getElementById('treino-body');
    document.getElementById('treino-count').textContent = `Mostrando ${data.length} treinamento(s)`;
    if(!data.length){
      body.innerHTML = `<tr><td colspan="3"><div class="empty-state">Nenhum treinamento cadastrado.</div></td></tr>`;
      return;
    }
    body.innerHTML = data.map(t => `
      <tr>
        <td class="cell-strong">${t.nome_treinamento}</td>
        <td><span class="badge badge-blue">${t.validade_meses} meses</span></td>
        <td class="row-actions">
          <button class="btn-ghost" onclick="editTreinamento(${t.id_treinamento})" title="Editar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-danger-ghost" onclick="deleteTreinamento(${t.id_treinamento})" title="Excluir">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/></svg>
          </button>
        </td>
      </tr>
    `).join('');
  }catch(e){
    if(!fillSelectsOnly){
      document.getElementById('treino-body').innerHTML = `<tr><td colspan="3"><div class="empty-state">Nao foi possivel carregar os treinamentos. ${e.message}</div></td></tr>`;
    }
  }
}
function fillTreinamentoSelects(data){
  const filterSelect = document.getElementById('f-treinamento');
  const modalSelect = document.getElementById('registro-treinamento');
  if(filterSelect){
    const current = filterSelect.value;
    filterSelect.innerHTML = '<option value="">Todos</option>' + data.map(t=>`<option value="${t.id_treinamento}">${t.nome_treinamento}</option>`).join('');
    filterSelect.value = current;
  }
  if(modalSelect){
    modalSelect.innerHTML = data.map(t=>`<option value="${t.id_treinamento}">${t.nome_treinamento} (${t.validade_meses}m)</option>`).join('');
  }
}

function openTreinoModal(){
  document.getElementById('treino-modal-title').textContent = 'Novo Treinamento';
  document.getElementById('treino-id').value = '';
  document.getElementById('treino-nome').value = '';
  document.getElementById('treino-validade').value = '';
  openModal('overlay-treino');
}
function editTreinamento(id){
  const t = treinamentosCache.find(x => x.id_treinamento === id);
  if(!t) return;
  document.getElementById('treino-modal-title').textContent = 'Editar Treinamento';
  document.getElementById('treino-id').value = t.id_treinamento;
  document.getElementById('treino-nome').value = t.nome_treinamento;
  document.getElementById('treino-validade').value = t.validade_meses;
  openModal('overlay-treino');
}
async function saveTreinamento(){
  const id = document.getElementById('treino-id').value;
  const payload = {
    nome_treinamento: document.getElementById('treino-nome').value.trim(),
    validade_meses: parseInt(document.getElementById('treino-validade').value, 10)
  };
  if(!payload.nome_treinamento || !payload.validade_meses){
    toast('Preencha nome e validade do treinamento.', true); return;
  }
  try{
    if(id){
      await api('/api/treinamento/'+id, {method:'PUT', body:JSON.stringify(payload)});
      toast('Treinamento atualizado!');
    }else{
      await api('/api/treinamento', {method:'POST', body:JSON.stringify(payload)});
      toast('Treinamento cadastrado!');
    }
    closeModal('overlay-treino');
    loadTreinamentos();
  }catch(e){ toast(e.message, true); }
}
async function deleteTreinamento(id){
  if(!confirm('Excluir este treinamento do catalogo?')) return;
  try{
    await api('/api/treinamento/'+id, {method:'DELETE'});
    toast('Treinamento excluido.');
    loadTreinamentos();
  }catch(e){ toast(e.message, true); }
}

/* ===================================================================
   REGISTROS
   =================================================================== */
let registrosCache = [];

function buildRegistrosQuery(){
  const params = new URLSearchParams();
  const map = {
    'f-data-inicio':'data_inicio', 'f-data-fim':'data_fim',
    'f-treinamento':'id_treinamento', 'f-status':'status_risco', 'f-nome':'nome'
  };
  Object.entries(map).forEach(([elId,key])=>{
    const el = document.getElementById(elId);
    if(el && el.value) params.set(key, el.value);
  });
  return params.toString();
}
function clearFiltersRegistros(){
  ['f-data-inicio','f-data-fim','f-treinamento','f-status','f-nome'].forEach(id=>document.getElementById(id).value='');
  loadRegistros();
}

async function loadRegistros(){
  const body = document.getElementById('registros-body');
  try{
    const qs = buildRegistrosQuery();
    const data = await api('/api/registros' + (qs ? '?'+qs : ''));
    registrosCache = data;
    document.getElementById('registros-count').textContent = `Mostrando ${data.length} registro(s)`;
    if(!data.length){
      body.innerHTML = `<tr><td colspan="6"><div class="empty-state">Nenhum registro encontrado para os filtros selecionados.</div></td></tr>`;
      return;
    }
    body.innerHTML = data.map(r => {
      const s = situacao(r.data_vencimento, r.status);
      return `
      <tr>
        <td class="cell-strong">${r.funcionario}</td>
        <td>${r.nome_treinamento}</td>
        <td>${fmtDate(r.data_realizacao)}</td>
        <td>${fmtDate(r.data_vencimento)}</td>
        <td><span class="badge ${s.cls}">${s.label}</span></td>
        <td class="row-actions">
          <button class="btn-ghost" onclick="editRegistro(${r.id_registro})" title="Editar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-danger-ghost" onclick="deleteRegistro(${r.id_registro})" title="Excluir">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/></svg>
          </button>
        </td>
      </tr>`;
    }).join('');
  }catch(e){
    body.innerHTML = `<tr><td colspan="6"><div class="empty-state">Nao foi possivel carregar os registros. ${e.message}</div></td></tr>`;
  }
}

async function openRegistroModal(){
  document.getElementById('registro-id').value = '';
  document.getElementById('registro-data').value = '';
  if(!funcionariosCache.length) await loadFuncionarios();
  if(!treinamentosCache.length) await loadTreinamentos(true);
  const fs = document.getElementById('registro-funcionario');
  fs.innerHTML = funcionariosCache.map(f=>`<option value="${f.id_funcionario}">${f.nome}</option>`).join('');
  openModal('overlay-registro');
}
function editRegistro(id){
  const r = registrosCache.find(x => x.id_registro === id);
  if(!r) return;
  document.getElementById('registro-id').value = r.id_registro;
  const fs = document.getElementById('registro-funcionario');
  fs.innerHTML = funcionariosCache.map(f=>`<option value="${f.id_funcionario}" ${f.id_funcionario===r.id_funcionario?'selected':''}>${f.nome}</option>`).join('');
  document.getElementById('registro-treinamento').value = r.id_treinamento;
  document.getElementById('registro-data').value = (r.data_realizacao || '').substring(0,10);
  openModal('overlay-registro');
}
async function saveRegistro(){
  const id = document.getElementById('registro-id').value;
  const payload = {
    id_funcionario: parseInt(document.getElementById('registro-funcionario').value, 10),
    id_treinamento: parseInt(document.getElementById('registro-treinamento').value, 10),
    data_realizacao: document.getElementById('registro-data').value
  };
  if(!payload.id_funcionario || !payload.id_treinamento || !payload.data_realizacao){
    toast('Selecione funcionario, treinamento e a data de realizacao.', true); return;
  }
  try{
    if(id){
      await api('/api/registros/'+id, {method:'PUT', body:JSON.stringify(payload)});
      toast('Registro atualizado, vencimento recalculado!');
    }else{
      await api('/api/registros', {method:'POST', body:JSON.stringify(payload)});
      toast('Registro criado com vencimento calculado!');
    }
    closeModal('overlay-registro');
    loadRegistros();
  }catch(e){ toast(e.message, true); }
}
async function deleteRegistro(id){
  if(!confirm('Excluir este registro de capacitacao?')) return;
  try{
    await api('/api/registros/'+id, {method:'DELETE'});
    toast('Registro removido.');
    loadRegistros();
  }catch(e){ toast(e.message, true); }
}
function exportRegistros(formato){
  const qs = buildRegistrosQuery();
  const url = API_BASE + '/api/registros/exportar?formato=' + formato + (qs ? '&'+qs : '');
  window.open(url, '_blank');
}

/* ===================================================================
   NOTIFICACOES
   =================================================================== */
async function loadNotificacoes(){
  try{
    const data = await api('/api/registros?status_risco=Alerta');
    document.getElementById('notif-count').textContent = data.length;
    const body = document.getElementById('notif-body');
    if(!data.length){
      body.innerHTML = `<tr><td colspan="4"><div class="empty-state">Nenhum treinamento vencendo nos proximos 30 dias.</div></td></tr>`;
      return;
    }
    body.innerHTML = data.map(r => `
      <tr>
        <td class="cell-strong">${r.funcionario}</td>
        <td>${r.telefone || '—'}</td>
        <td>${r.nome_treinamento}</td>
        <td><span class="badge badge-amber">${fmtDate(r.data_vencimento)}</span></td>
      </tr>
    `).join('');
  }catch(e){
    document.getElementById('notif-body').innerHTML = `<tr><td colspan="4"><div class="empty-state">Nao foi possivel carregar os dados. ${e.message}</div></td></tr>`;
  }
}
async function dispararNotificacoes(){
  const btn = document.getElementById('btn-notificar');
  btn.disabled = true;
  btn.textContent = 'Enviando...';
  try{
    const res = await api('/api/notificar-vencimentos', {method:'POST'});
    toast(res.mensagem || 'Notificacoes enviadas!');
    document.getElementById('notif-last').textContent = new Date().toLocaleString('pt-BR');
    loadNotificacoes();
  }catch(e){
    toast(e.message, true);
  }finally{
    btn.disabled = false;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg> Notificar vencimentos agora';
  }
}

/* ===================================================================
   DASHBOARD
   =================================================================== */
let chartStatusRef, chartDonutRef;
async function loadDashboard(){
  try{
    const [funcs, regs] = await Promise.all([
      api('/api/funcionario/buscar'),
      api('/api/registros')
    ]);

    document.getElementById('kpi-funcionarios').textContent = funcs.length;

    let emdia=0, alerta=0, vencido=0;
    regs.forEach(r=>{
      const s = situacao(r.data_vencimento, r.status).label;
      if(s==='Em dia') emdia++;
      else if(s==='Vencendo') alerta++;
      else if(s==='Vencido') vencido++;
    });
    const total = regs.length || 1;
    document.getElementById('kpi-emdia').textContent = emdia;
    document.getElementById('kpi-emdia-sub').textContent = `${Math.round(emdia/total*100)}% do total de registros`;
    document.getElementById('kpi-alerta').textContent = alerta;
    document.getElementById('kpi-vencido').textContent = vencido;

    const recent = [...regs].sort((a,b)=> new Date(b.data_realizacao) - new Date(a.data_realizacao)).slice(0,6);
    const rbody = document.getElementById('dash-recent-body');
    rbody.innerHTML = recent.length ? recent.map(r=>{
      const s = situacao(r.data_vencimento, r.status);
      return `<tr>
        <td class="cell-strong">${r.funcionario}</td>
        <td>${r.nome_treinamento}</td>
        <td>${fmtDate(r.data_realizacao)}</td>
        <td>${fmtDate(r.data_vencimento)}</td>
        <td><span class="badge ${s.cls}">${s.label}</span></td>
      </tr>`;
    }).join('') : `<tr><td colspan="5"><div class="empty-state">Nenhum registro cadastrado ainda.</div></td></tr>`;

    renderCharts(regs, {emdia, alerta, vencido});
  }catch(e){
    toast('Erro ao carregar dashboard: ' + e.message, true);
  }
}

function renderCharts(regs, {emdia, alerta, vencido}){
  const buckets = {};
  regs.forEach(r=>{
    if(!r.data_realizacao) return;
    const d = new Date(r.data_realizacao);
    const key = d.toLocaleDateString('pt-BR', {month:'short', year:'2-digit'});
    buckets[key] = (buckets[key]||0)+1;
  });
  const labels = Object.keys(buckets);
  const values = Object.values(buckets);

  const ctx1 = document.getElementById('chartStatus');
  if(chartStatusRef) chartStatusRef.destroy();
  chartStatusRef = new Chart(ctx1, {
    type:'bar',
    data:{ labels: labels.length?labels:['Sem dados'], datasets:[{
      label:'Registros', data: values.length?values:[0],
      backgroundColor:'#DC2626', borderRadius:6, maxBarThickness:34
    }]},
    options:{ plugins:{legend:{display:false}}, scales:{ y:{beginAtZero:true, ticks:{precision:0}}, x:{grid:{display:false}} } }
  });

  const ctx2 = document.getElementById('chartDonut');
  if(chartDonutRef) chartDonutRef.destroy();
  chartDonutRef = new Chart(ctx2, {
    type:'doughnut',
    data:{
      labels:['Em dia','Vencendo','Vencido'],
      datasets:[{ data:[emdia,alerta,vencido], backgroundColor:['#10B981','#F59E0B','#DC2626'], borderWidth:0 }]
    },
    options:{ cutout:'70%', plugins:{legend:{position:'bottom', labels:{boxWidth:10, font:{size:11}}}} }
  });
}

/* ===================================================================
   EXTINTORES (PGR) — Pyrosync
   =================================================================== */
let chartExtintoresRef = null;

async function loadExtintores() {
  const body = document.getElementById('extintores-body');
  try {
    const [analitico] = await Promise.all([
      api('/api/analitico-sst')
    ]);

    // Calcular totais
    let ativo = 0, vencido = 0, total = 0;
    const labels = [];
    const values = [];
    analitico.forEach(item => {
      labels.push(item.status_pgr);
      values.push(item.total);
      total += item.total;
      if (item.status_pgr === 'Ativo') ativo = item.total;
      else vencido += item.total;
    });

    document.getElementById('kpi-ext-ativo').textContent = ativo;
    document.getElementById('kpi-ext-vencido').textContent = vencido;
    document.getElementById('kpi-ext-total').textContent = total;

    // Renderizar grafico de rosca
    const ctx = document.getElementById('graficoRoscaExtintores');
    if (chartExtintoresRef) chartExtintoresRef.destroy();
    chartExtintoresRef = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Sem dados'],
        datasets: [{
          data: values.length ? values : [1],
          backgroundColor: ['#2ecc71', '#e74c3c', '#f1c40f'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }
        }
      }
    });

    // Buscar dados completos para tabela
    const extintoresRes = await fetch(API_BASE + '/api/exportar-extintores');
    // Para preencher a tabela, vamos usar um endpoint que retorna JSON
    // Como nao temos, vamos tentar parsear o CSV — ou mostrar vazio.
    body.innerHTML = `<tr><td colspan="5"><div class="empty-state">Clique em "Baixar Relatorio CSV" para obter os dados completos dos extintores.</div></td></tr>`;

  } catch (e) {
    body.innerHTML = `<tr><td colspan="5"><div class="empty-state">Erro ao carregar dados: ${e.message}</div></td></tr>`;
  }
}

function exportarExtintores() {
  window.open(API_BASE + '/api/exportar-extintores', '_blank');
  toast('Download do relatorio de extintores iniciado!');
}

