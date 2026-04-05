
const firebaseConfig = {
  apiKey: "AIzaSyCEq8AFWDsJTlJgyGxDP0lKHlpwk-kgjqM",
  authDomain: "gestaopendencias-5a5cc.firebaseapp.com",
  projectId: "gestaopendencias-5a5cc",
  storageBucket: "gestaopendencias-5a5cc.firebasestorage.app",
  messagingSenderId: "657893063824",
  appId: "1:657893063824:web:9c5d960c3cd51011ab6c15"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const state = {
  user: null,
  profile: null,
  currentModule: "dashboard",
  tasks: [],
  materiais: [],
  users: [],
  metrics: {
    dashboard: { main: "0", a: "0", b: "0", c: "0", label: "Pendências abertas" },
    pendencias: { main: "0", a: "0", b: "0", c: "0", label: "Pendências cadastradas" },
    materiais: { main: "0", a: "0", b: "0", c: "0", label: "Materiais cadastrados" },
    programacao: { main: "0", a: "0", b: "0", c: "0", label: "Atividades do dia" },
    gestor: { main: "0", a: "0", b: "0", c: "0", label: "Equipe ativa" }
  }
};

const modules = [
  { id:"dashboard", tag:"VISÃO GERAL", chip:"ativo", title:"Dashboard operacional", desc:"Indicadores reais de pendências, criticidade, materiais e setor atual.", cta:"Abrir módulo" },
  { id:"pendencias", tag:"GESTÃO DE PENDÊNCIAS", chip:"operando", title:"Pendências e execução", desc:"Cadastro, leitura, atualização de status e controle do fluxo operacional.", cta:"Abrir módulo" },
  { id:"materiais", tag:"BASE TÉCNICA", chip:"estável", title:"Materiais e estoque base", desc:"Cadastro técnico, leitura e suporte ao planejamento de manutenção.", cta:"Abrir módulo" },
  { id:"programacao", tag:"PROGRAMAÇÃO INDUSTRIAL", chip:"engine real", title:"Programação do dia", desc:"Priorização por criticidade, tipo, material e distribuição por técnico.", cta:"Abrir módulo" },
  { id:"gestor", tag:"PAINEL DE GESTÃO", chip:"estratégico", title:"Aprovação e controle", desc:"Aprovação de usuários e visão operacional da equipe.", cta:"Abrir módulo" }
];

function qs(id){ return document.getElementById(id); }
function esc(v){ return String(v ?? "").replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s])); }
function isGestor(){ return !!state.profile && ["gestor_global","gestor_setor"].includes(state.profile.role); }
function isManutentor(){ return !!state.profile && state.profile.role === "manutentor"; }

function statusBadge(value){
  const s = String(value || '').toLowerCase();
  let cls = 'low';
  if (s === 'alta' || s === 'parada' || s === 'gestor_global') cls = 'high';
  else if (s === 'media' || s === 'média' || s.includes('aguardando') || s === 'gestor_setor') cls = 'medium';
  return `<span class="badge ${cls}">${esc(value || '-')}</span>`;
}

function roleLabel(role){
  if (role === 'gestor_global') return 'gestor_global';
  if (role === 'gestor_setor') return 'gestor_setor';
  if (role === 'manutentor') return 'manutentor';
  return role || '-';
}

function renderLogin(msg=''){
  qs('appShell').classList.add('hidden');
  const root = qs('loginRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="auth-panel">
      <div class="auth-card auth-brand">
        <div>
          <div class="eyebrow">SISTEMA OPERACIONAL INDUSTRIAL</div>
          <h1>Manutenção Prometeon</h1>
          <p>Base oficial de trabalho com visual premium, estrutura por módulos e integração real com o Firebase atual.</p>
          <div class="feature-list">
            <div>Dashboard operacional com indicadores do setor</div>
            <div>Fluxo de pendências, materiais e programação</div>
            <div>Gestão de usuários por aprovação e perfil</div>
          </div>
        </div>
        <div class="small-note">Login por Email/Senha do Firebase Authentication.</div>
      </div>

      <div class="auth-card stack">
        <div>
          <h2>Entrar</h2>
          <p>Acesse com o usuário já aprovado no sistema.</p>
        </div>
        ${msg ? `<div class="empty">${esc(msg)}</div>` : ''}
        <div class="form-grid">
          <input id="loginEmail" placeholder="Email">
          <input id="loginSenha" type="password" placeholder="Senha">
          <button class="primary-btn" onclick="login()">Entrar</button>
        </div>

        <div style="height:1px;background:#e7edf5;margin:6px 0"></div>

        <div>
          <h2>Cadastro</h2>
          <p>Novos usuários entram como pendentes e precisam de aprovação do gestor.</p>
        </div>
        <div class="form-grid">
          <input id="cadNome" placeholder="Nome">
          <div class="form-row">
            <input id="cadSetor" placeholder="Setor (ex: UPGR)">
            <input id="cadEspecialidade" placeholder="Especialidade">
          </div>
          <input id="cadEmail" placeholder="Email">
          <input id="cadSenha" type="password" placeholder="Senha">
          <button class="secondary-btn" onclick="register()">Cadastrar para aprovação</button>
        </div>
      </div>
    </div>
  `;
}

async function login(){
  try{
    await auth.signInWithEmailAndPassword(qs('loginEmail').value.trim(), qs('loginSenha').value);
  }catch(e){
    alert('Falha no login: ' + e.message);
  }
}

async function register(){
  try{
    const nome = qs('cadNome').value.trim();
    const setor = qs('cadSetor').value.trim().toUpperCase();
    const especialidade = qs('cadEspecialidade').value.trim();
    const email = qs('cadEmail').value.trim();
    const senha = qs('cadSenha').value;
    if(!nome || !setor || !email || !senha){
      alert('Preencha todos os campos obrigatórios.');
      return;
    }
    const cred = await auth.createUserWithEmailAndPassword(email, senha);
    await db.collection('users').doc(cred.user.uid).set({
      nome,
      email,
      role: 'pendente',
      status: 'pendente',
      setorId: setor,
      setorPrincipalId: setor,
      areaPadrinhoId: '',
      especialidade: especialidade || ''
    });
    await auth.signOut();
    alert('Cadastro enviado para aprovação.');
  }catch(e){
    alert('Falha no cadastro: ' + e.message);
  }
}

function showAppShell(){
  qs('loginRoot').classList.add('hidden');
  qs('appShell').classList.remove('hidden');
}

function bindTopActions(){
  qs('logoutBtn').onclick = () => auth.signOut();
  qs('carouselPrev').onclick = () => qs('carouselTrack').scrollBy({left:-340, behavior:'smooth'});
  qs('carouselNext').onclick = () => qs('carouselTrack').scrollBy({left:340, behavior:'smooth'});
}

function computeMetrics(){
  const tasks = state.tasks;
  const materiais = state.materiais;
  const abertas = tasks.filter(t => String(t.status||'').toLowerCase() === 'aberta').length;
  const concluidas = tasks.filter(t => String(t.status||'').toLowerCase() === 'concluida').length;
  const altas = tasks.filter(t => String(t.criticidade||'').toLowerCase() === 'alta').length;
  const matPend = tasks.filter(t => ['aguardando_material','faltando'].includes(String(t.materialStatus || t.material || '').toLowerCase())).length;
  const equipeAtiva = state.users.filter(u => ['manutentor','gestor_setor','gestor_global'].includes(u.role) && u.status === 'ativo').length;
  const engine = gerarProgramacao();

  state.metrics.dashboard = { main: abertas, a: concluidas, b: altas, c: matPend, label: 'Pendências abertas' };
  state.metrics.pendencias = { main: tasks.length, a: abertas, b: concluidas, c: altas, label: 'Pendências cadastradas' };
  state.metrics.materiais = { main: materiais.length, a: tasks.filter(t => (t.materiais||[]).length > 0).length, b: matPend, c: 0, label: 'Materiais cadastrados' };
  state.metrics.programacao = { main: Object.values(engine.agenda).flat().length, a: engine.naoProgramadas.length, b: engine.equipe.length, c: 0, label: 'Atividades do dia' };
  state.metrics.gestor = { main: equipeAtiva, a: state.users.filter(u => u.status === 'pendente').length, b: abertas, c: state.tasks.filter(t => String(t.status||'').toLowerCase() === 'em_atendimento').length, label: 'Equipe ativa' };
}

function renderCarousel(){
  computeMetrics();
  const track = qs('carouselTrack');
  track.innerHTML = modules.map(m => {
    const x = state.metrics[m.id];
    return `
      <article class="module-card ${state.currentModule === m.id ? 'active' : ''}" data-module="${m.id}">
        <div class="module-top">
          <div class="module-tag">${m.tag}</div>
          <div class="module-chip">${m.chip}</div>
        </div>
        <div class="module-visual">
          <div>
            <div class="module-number">${esc(x.main)}</div>
            <div class="module-subtitle">${esc(x.label)}</div>
          </div>
          <div class="module-metrics">
            <div class="metric-box"><strong>${esc(x.a)}</strong><span>ITEM A</span></div>
            <div class="metric-box"><strong>${esc(x.b)}</strong><span>ITEM B</span></div>
          </div>
        </div>
        <p class="module-desc">${m.desc}</p>
        <button class="module-open">${m.cta}</button>
      </article>
    `;
  }).join('');

  track.querySelectorAll('.module-card').forEach(card => {
    card.onclick = () => {
      state.currentModule = card.dataset.module;
      renderCarousel();
      renderCurrentModule();
    };
  });
}

function critWeight(v){
  const s = String(v || '').toLowerCase();
  if (s === 'alta') return 3;
  if (s === 'media' || s === 'média') return 2;
  return 1;
}

function getRegras(){
  return {
    prioridades: ['corretiva','preventiva','qualidade'],
    priorizarCriticidadeAlta: true,
    ignorarSemMaterial: true,
    priorizarParadas: true
  };
}

function calcScore(task, regras){
  let score = 0;
  const tipo = String(task.tipo || '').toLowerCase();
  const status = String(task.status || '').toLowerCase();
  const material = String(task.materialStatus || task.material || 'ok').toLowerCase();

  if (regras.prioridades.includes('corretiva') && tipo.includes('corretiva')) score += 45;
  if (regras.prioridades.includes('preventiva') && tipo.includes('preventiva')) score += 25;
  if (regras.prioridades.includes('qualidade') && tipo.includes('qualidade')) score += 18;
  if (regras.priorizarCriticidadeAlta) score += critWeight(task.criticidade) * 20;
  if (regras.priorizarParadas && status === 'parada') score += 60;
  if (regras.ignorarSemMaterial && ['aguardando_material','faltando'].includes(material)) score -= 100;
  return score;
}

function manutentoresAtivos(){
  return state.users.filter(u => u.status === 'ativo' && u.role === 'manutentor');
}

function gerarProgramacao(){
  const regras = getRegras();
  const equipe = manutentoresAtivos();
  const agenda = {};
  const carga = {};
  equipe.forEach(u => { agenda[u.id] = []; carga[u.id] = 0; });

  const backlog = state.tasks
    .filter(t => String(t.status||'').toLowerCase() !== 'concluida')
    .map(t => ({...t, score: calcScore(t, regras)}))
    .filter(t => !(regras.ignorarSemMaterial && ['aguardando_material','faltando'].includes(String(t.materialStatus || t.material || '').toLowerCase())))
    .sort((a,b) => (b.score - a.score) || (critWeight(b.criticidade) - critWeight(a.criticidade)));

  if (!equipe.length) return {agenda, carga, equipe, backlog, naoProgramadas: backlog};

  backlog.forEach(task => {
    const horas = Number(task.tempo || task.tempoExecucao || 1);
    let escolhido = null;
    let menorCarga = Infinity;
    equipe.forEach(u => {
      if ((carga[u.id] + horas) <= 8 && carga[u.id] < menorCarga){
        escolhido = u;
        menorCarga = carga[u.id];
      }
    });
    if (escolhido){
      agenda[escolhido.id].push(task);
      carga[escolhido.id] += horas;
    }
  });

  const ids = new Set(Object.values(agenda).flat().map(t => t.id));
  const naoProgramadas = backlog.filter(t => !ids.has(t.id));
  return {agenda, carga, equipe, backlog, naoProgramadas};
}

function renderDashboard(){
  const abertas = state.tasks.filter(t => String(t.status||'').toLowerCase() === 'aberta').length;
  const concluidas = state.tasks.filter(t => String(t.status||'').toLowerCase() === 'concluida').length;
  const altas = state.tasks.filter(t => String(t.criticidade||'').toLowerCase() === 'alta').length;
  const aguardando = state.tasks.filter(t => ['aguardando_material','faltando'].includes(String(t.materialStatus || t.material || '').toLowerCase())).length;

  return `
    <section class="panel">
      <div class="panel-title">
        <div>
          <h2>Dashboard operacional</h2>
          <p>Resumo real do setor atual integrado ao Firebase.</p>
        </div>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="label">Pendências abertas</div><div class="value">${abertas}</div></div>
        <div class="kpi-card"><div class="label">Concluídas</div><div class="value">${concluidas}</div></div>
        <div class="kpi-card"><div class="label">Alta criticidade</div><div class="value">${altas}</div></div>
        <div class="kpi-card"><div class="label">Aguardando material</div><div class="value">${aguardando}</div></div>
        <div class="kpi-card setor"><div class="label">Setor atual</div><div class="value">${esc(state.profile.setorId || '-')}</div></div>
      </div>
    </section>
  `;
}

function renderPendencias(){
  const lista = isGestor() ? state.tasks : state.tasks.filter(t => !t.responsavelId || t.responsavelId === state.user.uid);
  return `
    <section class="panel">
      <div class="grid-2">
        <div class="card">
          <h3>Nova pendência</h3>
          <input id="taskTitle" placeholder="Título da pendência">
          <div class="form-row">
            <select id="taskCriticidade">
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </select>
            <select id="taskTipo">
              <option value="corretiva">Corretiva</option>
              <option value="preventiva">Preventiva</option>
              <option value="melhoria qualidade">Melhoria qualidade</option>
            </select>
          </div>
          <div class="form-row">
            <input id="taskTempo" type="number" step="0.5" min="0.5" placeholder="Tempo (h)">
            <select id="taskMatStatus">
              <option value="ok">Material OK</option>
              <option value="aguardando_material">Aguardando material</option>
            </select>
          </div>
          <textarea id="taskDesc" placeholder="Descrição operacional"></textarea>
          <button class="primary-btn" onclick="addTask()">Salvar pendência</button>
        </div>
        <div class="card">
          <h3>Lista de pendências</h3>
          ${lista.map(t => `
            <div class="list-item">
              <strong>${esc(t.title || 'Sem título')}</strong>
              <div class="badges">
                ${statusBadge(t.criticidade)}
                ${statusBadge(t.status || 'aberta')}
                ${statusBadge(t.tipo || '-')}
              </div>
              <div class="muted">${esc(String(t.tempo || 1))}h • ${esc(t.descricao || '')}</div>
              <div class="inline-actions">
                <button class="ghost-btn" onclick="changeTaskStatus('${t.id}','aberta')">Aberta</button>
                <button class="ghost-btn" onclick="changeTaskStatus('${t.id}','em_atendimento')">Atendimento</button>
                <button class="ghost-btn" onclick="changeTaskStatus('${t.id}','parada')">Parada</button>
                <button class="secondary-btn" onclick="changeTaskStatus('${t.id}','concluida')">Concluir</button>
              </div>
            </div>
          `).join('') || '<div class="empty">Nenhuma pendência encontrada.</div>'}
        </div>
      </div>
    </section>
  `;
}

function renderMateriais(){
  return `
    <section class="panel">
      <div class="grid-2">
        <div class="card">
          <h3>Novo material</h3>
          ${isGestor() ? `
            <input id="matNome" placeholder="Nome do material">
            <input id="matCategoria" placeholder="Categoria">
            <textarea id="matDesc" placeholder="Descrição técnica"></textarea>
            <button class="primary-btn" onclick="addMaterial()">Salvar material</button>
          ` : '<div class="empty">Somente gestor cadastra materiais.</div>'}
        </div>
        <div class="card">
          <h3>Base técnica de materiais</h3>
          ${state.materiais.map(m => `
            <div class="list-item">
              <strong>${esc(m.nome || '-')}</strong><br>
              <span class="muted">${esc(m.categoria || 'Sem categoria')}</span>
              ${m.descricao ? `<div class="helper">${esc(m.descricao)}</div>` : ''}
            </div>
          `).join('') || '<div class="empty">Nenhum material cadastrado.</div>'}
        </div>
      </div>
    </section>
  `;
}

function renderProgramacao(){
  const {agenda, carga, equipe, naoProgramadas} = gerarProgramacao();
  const vis = isGestor() ? agenda : {[state.user.uid]: agenda[state.user.uid] || []};
  return `
    <section class="panel">
      <div class="panel-title">
        <div>
          <h2>Programação do dia</h2>
          <p>Engine atual com priorização por criticidade, tipo, material e balanceamento até 8h por técnico.</p>
        </div>
      </div>
      <div class="grid-2">
        ${Object.keys(vis).map(uid => {
          const u = equipe.find(x => x.id === uid) || {nome: 'Sem nome'};
          return `
            <div class="card">
              <h3>${esc(u.nome)}</h3>
              <div class="muted">Carga do dia: ${esc(String(carga[uid] || 0))}h / 8h</div>
              ${(vis[uid] || []).map(t => `
                <div class="list-item">
                  <strong>${esc(t.title)}</strong>
                  <div class="badges">
                    ${statusBadge(t.criticidade)}
                    ${statusBadge(t.status || 'aberta')}
                  </div>
                  <div class="helper">${esc(String(t.tempo || 1))}h • score ${esc(String(t.score || 0))}</div>
                </div>
              `).join('') || '<div class="empty">Nenhuma atividade para este técnico.</div>'}
            </div>
          `;
        }).join('')}
        ${isGestor() ? `
          <div class="card">
            <h3>Backlog fora do dia</h3>
            ${naoProgramadas.map(t => `
              <div class="list-item">
                <strong>${esc(t.title)}</strong>
                <div class="badges">${statusBadge(t.criticidade)}</div>
                <div class="helper">${esc(String(t.tempo || 1))}h</div>
              </div>
            `).join('') || '<div class="empty">Nenhuma pendência ficou fora do dia.</div>'}
          </div>
        ` : ''}
      </div>
    </section>
  `;
}

function renderGestor(){
  if (!isGestor()) return '<section class="panel"><div class="empty">Acesso restrito.</div></section>';
  const pendentes = state.users.filter(u => u.status === 'pendente');
  const manut = state.users.filter(u => u.status === 'ativo' && u.role === 'manutentor');
  return `
    <section class="panel">
      <div class="grid-2">
        <div class="card">
          <h3>Painel do gestor</h3>
          <div class="list-item">Equipe ativa: <strong>${manut.length}</strong></div>
          <div class="list-item">Cadastros pendentes: <strong>${pendentes.length}</strong></div>
          <div class="list-item">Pendências abertas: <strong>${state.tasks.filter(t => String(t.status||'').toLowerCase() === 'aberta').length}</strong></div>
          <div class="list-item">Em atendimento: <strong>${state.tasks.filter(t => String(t.status||'').toLowerCase() === 'em_atendimento').length}</strong></div>
        </div>
        <div class="card">
          <h3>Aprovações</h3>
          ${pendentes.map(u => `
            <div class="list-item">
              <strong>${esc(u.nome || u.email || u.id)}</strong><br>
              <span class="muted">${esc(u.setorId || '-')}</span>
              <div class="inline-actions">
                <button class="primary-btn" onclick="approveUser('${u.id}','manutentor')">Aprovar manutentor</button>
                <button class="secondary-btn" onclick="approveUser('${u.id}','gestor_setor')">Aprovar gestor</button>
              </div>
            </div>
          `).join('') || '<div class="empty">Nenhum cadastro pendente.</div>'}
        </div>
      </div>
    </section>
  `;
}

function renderCurrentModule(){
  const host = qs('moduleHost');
  if (state.currentModule === 'dashboard') host.innerHTML = renderDashboard();
  if (state.currentModule === 'pendencias') host.innerHTML = renderPendencias();
  if (state.currentModule === 'materiais') host.innerHTML = renderMateriais();
  if (state.currentModule === 'programacao') host.innerHTML = renderProgramacao();
  if (state.currentModule === 'gestor') host.innerHTML = renderGestor();
}

async function addTask(){
  try{
    const title = qs('taskTitle').value.trim();
    const criticidade = qs('taskCriticidade').value;
    const tipo = qs('taskTipo').value;
    const tempo = Number(qs('taskTempo').value || 1);
    const materialStatus = qs('taskMatStatus').value;
    const descricao = qs('taskDesc').value.trim();
    if(!title){ alert('Informe o título.'); return; }
    await db.collection('tasks').add({
      title, criticidade, tipo, tempo, materialStatus, descricao,
      status: 'aberta',
      setorId: state.profile.setorId,
      responsavelId: isManutentor() ? state.user.uid : '',
      createdAt: new Date()
    });
  }catch(e){ alert('Falha ao salvar pendência: ' + e.message); }
}

async function changeTaskStatus(id, status){
  try{ await db.collection('tasks').doc(id).update({status}); }
  catch(e){ alert('Falha ao alterar status: ' + e.message); }
}

async function addMaterial(){
  try{
    if(!isGestor()) return;
    const nome = qs('matNome').value.trim();
    const categoria = qs('matCategoria').value.trim();
    const descricao = qs('matDesc').value.trim();
    if(!nome){ alert('Informe o nome do material.'); return; }
    await db.collection('materiais').add({nome, categoria, descricao});
  }catch(e){ alert('Falha ao salvar material: ' + e.message); }
}

async function approveUser(uid, role){
  try{ await db.collection('users').doc(uid).update({role, status:'ativo'}); }
  catch(e){ alert('Falha ao aprovar usuário: ' + e.message); }
}

function renderApp(){
  showAppShell();
  qs('profileName').textContent = state.profile.nome || '-';
  qs('profileRole').textContent = roleLabel(state.profile.role);
  qs('profileSetor').textContent = state.profile.setorId || '-';
  renderCarousel();
  renderCurrentModule();
}

auth.onAuthStateChanged(async (user) => {
  if(!user){ renderLogin(); return; }
  try{
    const doc = await db.collection('users').doc(user.uid).get();
    if(!doc.exists || doc.data().status !== 'ativo'){
      await auth.signOut();
      renderLogin('Usuário sem aprovação ativa.');
      return;
    }
    state.user = user;
    state.profile = doc.data();
    bindTopActions();
    const setor = state.profile.setorId || '';

    db.collection('tasks').where('setorId','==',setor).onSnapshot(snap => {
      state.tasks = snap.docs.map(d => ({id:d.id, ...d.data()}));
      renderApp();
    });
    db.collection('materiais').onSnapshot(snap => {
      state.materiais = snap.docs.map(d => ({id:d.id, ...d.data()}));
      renderApp();
    });
    db.collection('users').where('setorId','==',setor).onSnapshot(snap => {
      state.users = snap.docs.map(d => ({id:d.id, ...d.data()}));
      renderApp();
    });
  }catch(e){
    renderLogin('Falha ao iniciar: ' + e.message);
  }
});
