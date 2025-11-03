// =================================================================
// 1. CONFIGURAÇÃO E INICIALIZAÇÃO DO FIREBASE
// =================================================================

// *** SUBSTITUA ESTE OBJETO PELA SUA CONFIGURAÇÃO REAL DO FIREBASE ***
const firebaseConfig = {
    apiKey: "AIzaSyB565n7VYwyQfOOePqH4Hc02VE5u8NhHZg",
    authDomain: "controlqa-b59fb.firebaseapp.com",
    projectId: "controlqa-b59fb",
    storageBucket: "controlqa-b59fb.firebasestorage.app",
    messagingSenderId: "700814975009",
    appId: "1:700814975009:web:cba2363018515e0c8d8360",
    measurementId: "G-131TRD08BY"
};
// ******************************************************************

// Importa os módulos do Firebase (precisa do type="module" no script tag)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore, 
    collection, 
    onSnapshot, 
    query, 
    addDoc, 
    doc, 
    updateDoc, 
    deleteDoc,
    getDoc,
    setDoc,
    enableNetwork,
    where,
    Timestamp,
    disableNetwork
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
    getAuth,
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const SPRINT_COLLECTION = 'sprints'; // Nome da coleção principal no Firestore
const USERS_COLLECTION = 'users';
const TEAMS_COLLECTION = 'teams';
const LOGS_COLLECTION = 'logs'; // Logs de exclusões
const DOCUMENTS_COLLECTION = 'documents'; // Documentos independentes e de bibliotecas
const BIBLIOTECAS_COLLECTION = 'bibliotecas'; // Bibliotecas de documentos

// =================================================================
// 2. GERENCIAMENTO DE ESTADO LOCAL E UTILS
// =================================================================

// Sistema de geração de IDs mais organizado
let idCounters = { T: 0, CT: 0 }; // Contadores locais por tipo
let lastDateStr = ''; // Para resetar contadores quando mudar o dia

const gerarId = (prefixo = 'ID') => {
    const hoje = new Date();
    const dataStr = hoje.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const horaMin = hoje.toTimeString().slice(0, 5).replace(':', ''); // HHMM
    
    // Reseta contadores se mudou o dia
    if (dataStr !== lastDateStr) {
        idCounters = { T: 0, CT: 0 };
        lastDateStr = dataStr;
    }
    
    // Incrementa contador para o prefixo
    if (!idCounters[prefixo]) idCounters[prefixo] = 0;
    idCounters[prefixo]++;
    
    // Formato: PREFIXO-YYYYMMDD-XXX (onde XXX é sequencial do dia)
    const sequencial = String(idCounters[prefixo]).padStart(3, '0');
    return `${prefixo}-${dataStr}-${sequencial}`;
};

// Função helper para sanitizar nomes de arquivo
const escapeHtml = (text) => {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
};

const sanitizeFileName = (texto) => {
    if (!texto) return '';
    return texto
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^a-z0-9\s-]/gi, '') // Remove caracteres especiais
        .replace(/\s+/g, '-') // Substitui espaços por hífens
        .replace(/-+/g, '-') // Remove hífens duplicados
        .replace(/^-|-$/g, '') // Remove hífens no início/fim
        .toLowerCase();
};

const STATUS_MAP = {
    'Pendente': { label: 'Pendente', color: 'bg-gray-400', text: 'text-gray-800', border: 'border-gray-500' },
    'Aprovado': { label: 'Aprovado', color: 'bg-green-500', text: 'text-green-800', border: 'border-green-500' },
    'Falhou':   { label: 'Falhou',   color: 'bg-red-500',   text: 'text-red-800',   border: 'border-red-500' },
};

let estado = []; // Array de Sprints sincronizado com o Firestore
let sprintSelecionadaId = null;
let tarefaSelecionadaId = null;
let currentUser = null;
let currentUserProfile = null; // { uid, displayName, email, teamId, roles[] }
let chartStatus = null;
let cenarioFormInitialState = null; // Estado inicial do formulário de cenário para detectar mudanças
let chartSprints = null;
let releaseEditor = null; // Instância do Toast UI Editor

const getSprint = (id) => estado.find(s => s.id === id);
const getTarefa = (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    return sprint ? sprint.tarefas.find(t => t.id === tarefaId) : null;
};
const getCenario = (sprintId, tarefaId, cenarioId) => {
    const tarefa = getTarefa(sprintId, tarefaId);
    return tarefa ? tarefa.cenarios.find(c => c.id === cenarioId) : null;
};

// =================================================================
// 3. FUNÇÕES DE SINCRONIZAÇÃO COM O FIRESTORE
// =================================================================

/**
 * @function subscribeToSprints
 * Configura um listener em tempo real para sincronizar a coleção 'sprints'.
 */
let unsubscribeSprints = null; // Guarda a função de unsubscribe

const subscribeToSprints = () => {
    // Remove listener anterior se existir
    if (unsubscribeSprints) {
        unsubscribeSprints();
    }
    
    const q = query(collection(db, SPRINT_COLLECTION));
    
    // onSnapshot: sempre que o banco de dados mudar, esta função é executada
    unsubscribeSprints = onSnapshot(q, (snapshot) => {
        const sprintsData = snapshot.docs.map(doc => ({
            id: doc.id, // O ID do documento Firestore é usado como ID da Sprint
            ...doc.data()
        }));

        // 1. Filtra sprints excluídas (soft delete)
        let sprintsAtivas = sprintsData.filter(s => !s.excluida);

        // 2. Filtro por time (apenas se o perfil estiver carregado)
        if (currentUserProfile && currentUserProfile.teamId) {
            estado = sprintsAtivas.filter(s => s.teamId === currentUserProfile.teamId);
        } else if (currentUserProfile !== null) {
            // Perfil carregado mas sem teamId - mostra todas as sprints ativas do usuário sem time
            estado = sprintsAtivas.filter(s => !s.teamId);
        } else {
            // Perfil ainda não carregado - aguarda
            estado = [];
            return;
        }
        
        // 3. Garante que a Sprint/Tarefa selecionada ainda exista
        if (sprintSelecionadaId && !getSprint(sprintSelecionadaId)) {
            sprintSelecionadaId = null;
            tarefaSelecionadaId = null;
        }
        if (sprintSelecionadaId && tarefaSelecionadaId && !getTarefa(sprintSelecionadaId, tarefaSelecionadaId)) {
            tarefaSelecionadaId = null;
        }

        // 4. Re-renderiza a UI
        renderizarUI();
        if (!document.getElementById('view-dashboard').classList.contains('hidden')) {
            renderizarDashboard();
        }
    }, (error) => {
        console.error("Erro ao sincronizar com Firestore:", error);
        alert("Erro ao conectar com o banco de dados. Verifique a console.");
    });
};


/**
 * @function adicionarSprint
 * Adiciona uma nova Sprint ao Firestore.
 */
const adicionarSprint = async (nome, askUser = true) => {
    let nomeSprint = nome;
    if (askUser) {
        // Modal passa askUser=false; mantido apenas por compatibilidade
    }
    
    if (nomeSprint && nomeSprint.trim()) {
        try {
            await addDoc(collection(db, SPRINT_COLLECTION), {
                nome: nomeSprint.trim(),
                tarefas: [], // As tarefas são armazenadas como um array dentro do documento da Sprint
                teamId: currentUserProfile ? currentUserProfile.teamId || null : null
            });
            // onSnapshot cuidará da atualização do estado local e da UI
        } catch (e) {
            console.error("Erro ao adicionar Sprint:", e);
            alert("Não foi possível adicionar a Sprint. Verifique a console.");
        }
    }
};

/**
 * @function excluirSprint
 * Exclui uma Sprint usando soft delete e cria log da exclusão.
 */
const excluirSprint = async (sprintId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return;

    if (confirm(`Tem certeza que deseja EXCLUIR a Sprint "${sprint.nome}" e todas as suas Tarefas/Cenários? A Sprint será marcada como excluída e não aparecerá mais no dashboard.`)) {
        try {
            // Soft delete: marca como excluída ao invés de deletar
            await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                excluida: true,
                excluidaEm: new Date().toISOString(),
                excluidaPor: currentUser ? currentUser.uid : null
            });

            // Cria log da exclusão
            try {
                await addDoc(collection(db, LOGS_COLLECTION), {
                    tipo: 'sprint_excluida',
                    sprintId: sprintId,
                    sprintNome: sprint.nome,
                    usuarioId: currentUser ? currentUser.uid : null,
                    usuarioEmail: currentUser ? currentUser.email : null,
                    timestamp: new Date().toISOString(),
                    dados: {
                        totalTarefas: sprint.tarefas ? sprint.tarefas.length : 0,
                        totalCenarios: sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios ? t.cenarios.length : 0), 0) : 0
                    }
                });
            } catch (logError) {
                console.error("Erro ao criar log de exclusão:", logError);
                // Não bloqueia a exclusão se o log falhar
            }

            sprintSelecionadaId = null; 
            tarefaSelecionadaId = null; 
            // onSnapshot cuidará da atualização da UI
        } catch (e) {
            console.error("Erro ao excluir Sprint:", e);
            alert("Não foi possível excluir a Sprint. Verifique a console.");
        }
    }
};

/**
 * @function atualizarTarefasDaSprint
 * Função genérica para modificar o array de tarefas de uma Sprint e salvar no Firestore.
 */
const atualizarTarefasDaSprint = async (sprintId, tarefasAtualizadas) => {
    try {
        await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
            tarefas: tarefasAtualizadas
        });
        // onSnapshot cuidará da atualização da UI
    } catch (e) {
        console.error("Erro ao atualizar Tarefas da Sprint:", e);
        alert("Não foi possível salvar as alterações. Verifique a console.");
    }
};


/**
 * @function adicionarTarefa
 * Adiciona uma nova Tarefa (objeto) ao array de tarefas da Sprint.
 */
const adicionarTarefa = (sprintId, titulo) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return;

    const novaTarefa = { 
        id: gerarId('T'), 
        titulo: titulo.trim(), 
        cenarios: [] 
    };

    const tarefasAtualizadas = [...sprint.tarefas, novaTarefa];
    atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
};

/**
 * @function excluirTarefa
 * Remove uma Tarefa do array de tarefas da Sprint.
 */
const excluirTarefa = (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return;
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) return;

    if (confirm(`Tem certeza que deseja EXCLUIR a Tarefa "${tarefa.titulo}" e seus ${tarefa.cenarios.length} Cenários?`)) {
        const tarefasAtualizadas = sprint.tarefas.filter(t => t.id !== tarefaId);
        tarefaSelecionadaId = null; // Desseleciona a tarefa excluída
        atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
    }
};

/**
 * @function salvarCenario
 * Salva ou edita um Cenário dentro da Tarefa da Sprint.
 */
const salvarCenario = async (sprintId, tarefaId, dadosCenario) => {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        console.error('Sprint não encontrada:', sprintId);
        alert('Erro: Sprint não encontrada.');
        throw new Error('Sprint não encontrada');
    }

    if (!tarefaId) {
        console.error('Tarefa ID não informado');
        alert('Erro: Tarefa não selecionada.');
        throw new Error('Tarefa não selecionada');
    }

    try {
        const tarefasAtualizadas = sprint.tarefas.map(tarefa => {
            if (tarefa.id !== tarefaId) return tarefa; // Retorna tarefa inalterada se não for a selecionada

            let cenariosAtualizados;
            
            // Verifica se é edição (id existe e não é null/undefined)
            if (dadosCenario.id) {
                // Edição: Mapeia e substitui o cenário existente
                cenariosAtualizados = tarefa.cenarios.map(cenario => 
                    cenario.id === dadosCenario.id ? dadosCenario : cenario
                );
            } else {
                // Novo Cenário: Adiciona no final do array
                const novoCenario = { ...dadosCenario, id: gerarId('CT') };
                cenariosAtualizados = [...(tarefa.cenarios || []), novoCenario];
            }
            
            return { ...tarefa, cenarios: cenariosAtualizados };
        });

        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
    } catch (e) {
        console.error('Erro ao salvar cenário:', e);
        alert('Não foi possível salvar o cenário. Verifique a console para mais detalhes.');
        throw e; // Re-lança o erro para que o .catch() no evento possa tratá-lo
    }
};

/**
 * @function excluirCenario
 * Exclui um Cenário da Tarefa.
 */
const excluirCenario = (cenarioId) => {
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    if (!cenario) return;

    if (confirm(`Tem certeza que deseja EXCLUIR o Cenário: ${cenario.id} - ${cenario.titulo}?`)) {
        const sprint = getSprint(sprintSelecionadaId);
        
        const tarefasAtualizadas = sprint.tarefas.map(tarefa => {
            if (tarefa.id !== tarefaSelecionadaId) return tarefa;
            
            return { 
                ...tarefa, 
                cenarios: tarefa.cenarios.filter(c => c.id !== cenarioId)
            };
        });

        atualizarTarefasDaSprint(sprintSelecionadaId, tarefasAtualizadas);
        fecharModalCenario();
    }
};

// =================================================================
// 4. FUNÇÕES DE RENDERIZAÇÃO E INTERAÇÃO (MANTIDAS/ADAPTADAS)
// =================================================================

// (Funções de UI: getStatusBadge, renderizarSprints, calcularResumoStatus, 
// renderizarGraficoResumo, renderizarTarefas, renderizarCenarios, renderizarUI
// permanecem as mesmas ou com pequenas adaptações para o novo fluxo assíncrono.
// Vou reescrever as que mudam o fluxo de eventos.)

const getStatusBadge = (status) => {
    const map = STATUS_MAP[status] || STATUS_MAP['Pendente'];
    return `<span class="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-medium ${map.color} ${map.text.replace('text', 'text-white')}">
                ${map.label}
            </span>`;
};

// ... (Outras funções de renderização omitidas por brevidade, elas não mudam o fluxo assíncrono, só o consumo do 'estado')
const calcularResumoStatus = (cenarios) => {
    const total = cenarios.length;
    const resumo = { total, counts: {}, percents: {} };
    Object.keys(STATUS_MAP).forEach(status => {
        const count = cenarios.filter(c => c.status === status).length;
        resumo.counts[status] = count;
        resumo.percents[status] = total > 0 ? (count / total) * 100 : 0;
    });
    return resumo;
};

const renderizarGraficoResumo = (resumo) => {
    const container = document.getElementById('resumo-sprint');
    const graficoDiv = document.getElementById('grafico-resumo');
    const legendaDiv = document.getElementById('legenda-resumo');
    
    container.classList.remove('hidden');
    graficoDiv.innerHTML = '';
    legendaDiv.innerHTML = '';

    const totalCenarios = resumo.total;

    if (totalCenarios === 0) {
        graficoDiv.innerHTML = '<div class="flex items-center justify-center w-full h-full text-gray-500">Nenhum cenário registrado nesta Sprint.</div>';
        legendaDiv.innerHTML = '';
        return;
    }

    Object.keys(STATUS_MAP).forEach(status => {
        const map = STATUS_MAP[status];
        const percent = resumo.percents[status];
        const count = resumo.counts[status];

        const bar = document.createElement('div');
        bar.className = `${map.color} h-full transition-all duration-500 ease-out flex items-center justify-center text-xs text-white font-bold`;
        bar.style.width = `${percent}%`;
        
        if (percent > 5) { bar.textContent = `${count}`; }

        graficoDiv.appendChild(bar);
        
        legendaDiv.innerHTML += `
            <div class="flex items-center">
                <span class="inline-block w-3 h-3 rounded-full ${map.color.replace('bg-', 'bg-')}" aria-hidden="true"></span>
                <span class="ml-1 text-gray-600">${map.label}: ${percent.toFixed(0)}%</span>
            </div>
        `;
    });
};

const renderizarSprints = () => {
    const lista = document.getElementById('lista-sprints');
    if (!lista) return;
    
    // Remove listeners anteriores (usando clonagem para limpar)
    const newList = lista.cloneNode(false);
    lista.parentNode.replaceChild(newList, lista);
    
    // Usa event delegation no novo elemento
    newList.addEventListener('click', (e) => {
        const item = e.target.closest('[data-sprint-id]');
        if (item && item.dataset.sprintId) {
            selecionarSprint(item.dataset.sprintId);
        }
    });

    if (estado.length === 0) {
        newList.innerHTML = `
            <li class="p-6 text-center">
                <svg class="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <p class="text-sm font-medium text-gray-600 mb-1">Nenhuma sprint encontrada</p>
                <p class="text-xs text-gray-500">Crie sua primeira sprint</p>
            </li>
        `;
        return;
    }

    estado.forEach(sprint => {
        const item = document.createElement('li');
        const isSelected = sprint.id === sprintSelecionadaId;
        item.className = `p-4 rounded-xl cursor-pointer transition-all duration-200 ${
            isSelected 
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg transform scale-105' 
                : 'bg-white hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 hover:shadow-md border border-gray-100'
        }`;
        item.innerHTML = `
            <div class="flex items-center">
                <svg class="w-5 h-5 mr-2 ${isSelected ? 'text-white' : 'text-indigo-500'}" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <span class="font-medium">${sprint.nome}</span>
            </div>
        `;
        item.dataset.sprintId = sprint.id;
        newList.appendChild(item);
    });
};

const renderizarTarefas = () => {
    const grid = document.getElementById('grid-tarefas');
    const titulo = document.getElementById('titulo-sprint-selecionada');
    const btnAddTarefa = document.getElementById('btn-adicionar-tarefa');
    const btnExcluirSprint = document.getElementById('btn-excluir-sprint');
    grid.innerHTML = ''; 

    if (!sprintSelecionadaId) {
        const tituloEl = document.querySelector('#titulo-sprint-selecionada');
        const descricaoEl = tituloEl?.nextElementSibling;
        if (tituloEl) tituloEl.textContent = 'Selecione uma Sprint para começar';
        if (descricaoEl && descricaoEl.tagName === 'P') descricaoEl.textContent = 'Escolha uma sprint no painel lateral';
        
        btnAddTarefa.disabled = true;
        btnAddTarefa.classList.add('opacity-50');
        btnExcluirSprint.disabled = true;
        btnExcluirSprint.classList.add('opacity-50');
        document.getElementById('resumo-sprint').classList.add('hidden');
        grid.innerHTML = `
            <div class="col-span-full bg-white rounded-xl shadow-lg p-12 text-center border border-gray-200">
                <svg class="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <p class="text-xl font-bold text-gray-700 mb-2">Nenhuma Sprint selecionada</p>
                <p class="text-sm text-gray-500">Selecione uma sprint no painel lateral para visualizar as tarefas</p>
            </div>
        `;
        return;
    }

    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint) return;

    const tituloEl = document.querySelector('#titulo-sprint-selecionada');
    const descricaoEl = tituloEl?.nextElementSibling;
    if (tituloEl) tituloEl.textContent = sprint.nome;
    if (descricaoEl && descricaoEl.tagName === 'P') descricaoEl.textContent = 'Gerencie tarefas e cenários de teste';
    btnAddTarefa.disabled = false;
    btnAddTarefa.classList.remove('opacity-50');
    btnExcluirSprint.disabled = false;
    btnExcluirSprint.classList.remove('opacity-50');
    
    let cenariosDaSprint = [];
    sprint.tarefas.forEach(t => cenariosDaSprint.push(...t.cenarios));
    const resumoSprint = calcularResumoStatus(cenariosDaSprint);
    renderizarGraficoResumo(resumoSprint);


    if (sprint.tarefas.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full bg-white rounded-xl shadow-lg p-12 text-center border border-gray-200">
                <svg class="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
                <p class="text-xl font-bold text-gray-700 mb-2">Nenhuma tarefa nesta Sprint</p>
                <p class="text-sm text-gray-500">Clique em "Nova Tarefa" para começar</p>
            </div>
        `;
        return;
    }

    sprint.tarefas.forEach(tarefa => {
        const resumoTarefa = calcularResumoStatus(tarefa.cenarios);
        const total = resumoTarefa.total;

        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-lg p-6 border border-gray-100 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-200';
        card.innerHTML = `
            <div class="flex items-start justify-between mb-4">
                <div class="flex-1 min-w-0">
                    <h4 class="font-bold text-lg mb-1 text-gray-800 truncate">${tarefa.titulo}</h4>
                    <p class="text-xs text-gray-500">ID: ${tarefa.id}</p>
                </div>
                <div class="ml-3 bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                    ${total}
                </div>
            </div>
            <div class="space-y-2 mb-5">
                <div class="flex items-center justify-between text-sm">
                    <span class="text-gray-600 flex items-center">
                        <div class="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                        Aprovados
                    </span>
                    <span class="font-bold text-green-600">${resumoTarefa.counts['Aprovado']}</span>
                </div>
                <div class="flex items-center justify-between text-sm">
                    <span class="text-gray-600 flex items-center">
                        <div class="w-2 h-2 rounded-full bg-red-500 mr-2"></div>
                        Falhas
                    </span>
                    <span class="font-bold text-red-600">${resumoTarefa.counts['Falhou']}</span>
                </div>
                <div class="flex items-center justify-between text-sm">
                    <span class="text-gray-600 flex items-center">
                        <div class="w-2 h-2 rounded-full bg-gray-400 mr-2"></div>
                        Pendentes
                    </span>
                    <span class="font-bold text-gray-600">${resumoTarefa.counts['Pendente']}</span>
                </div>
            </div>
            <div class="flex space-x-2 pt-4 border-t border-gray-100">
                <button class="flex-1 text-center text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-medium text-sm py-2 rounded-lg transition" data-tarefa-id="${tarefa.id}">
                    Ver Cenários →
                </button>
                <button class="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 text-xs font-medium shadow-md hover:shadow-lg transition-all" data-export-tarefa-id="${tarefa.id}" title="Exportar Cenários">
                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Exportar
                </button>
            </div>
        `;
        card.querySelector('[data-tarefa-id]').addEventListener('click', () => selecionarTarefa(tarefa.id, tarefa.titulo));
        card.querySelector('[data-export-tarefa-id]').addEventListener('click', (e) => {
            e.stopPropagation();
            exportarTarefa(sprintSelecionadaId, tarefa.id);
        });
        grid.appendChild(card);
    });
};

const renderizarCenarios = () => {
    const painelCenarios = document.getElementById('painel-cenarios');
    const listaCenarios = document.getElementById('lista-cenarios');
    listaCenarios.innerHTML = '';

    if (!tarefaSelecionadaId) {
        painelCenarios.classList.add('hidden');
        return;
    }
    
    painelCenarios.classList.remove('hidden');

    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);

    if (!tarefa) return;

    if (tarefa.cenarios.length === 0) {
        listaCenarios.innerHTML = '<p class="text-gray-500 text-center mt-8">Nenhum Cenário de Teste registrado nesta Tarefa.</p>';
        return;
    }

    tarefa.cenarios.forEach(cenario => {
        const item = document.createElement('div');
        item.className = 'bg-white p-5 rounded-xl shadow-md border border-gray-200 hover:shadow-lg hover:border-indigo-300 transition-all duration-200 cursor-pointer';
        item.innerHTML = `
            <div class="flex justify-between items-start mb-3">
                <p class="font-bold text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">${cenario.id}</p>
                <div class="flex space-x-2 items-center">
                    <button data-id="${cenario.id}" class="btn-excluir-cenario-lista p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Excluir Cenário">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                    ${getStatusBadge(cenario.status)}
                </div>
            </div>
            <p class="font-semibold text-gray-800 mb-2 leading-tight">${cenario.titulo}</p>
            <p class="text-xs text-gray-500 truncate mb-3">${cenario.funcionalidade || 'Sem funcionalidade'}</p>
            <button class="w-full text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-medium btn-detalhes-cenario py-2 rounded-lg transition" data-id="${cenario.id}">
                Detalhes/Editar →
            </button>
        `;
        // Abrir modal ao clicar em qualquer área do item (exceto no botão excluir)
        item.addEventListener('click', () => abrirModalCenario(cenario.id));
        // Botão "Detalhes/Editar"
        item.querySelector('.btn-detalhes-cenario').addEventListener('click', (e) => {
            e.stopPropagation();
            abrirModalCenario(e.currentTarget.dataset.id);
        });
        item.querySelector('.btn-excluir-cenario-lista').addEventListener('click', (e) => {
            e.stopPropagation();
            excluirCenario(e.currentTarget.dataset.id);
        });
        listaCenarios.appendChild(item);
    });
};


const renderizarUI = () => {
    renderizarSprints();
    renderizarTarefas();
    renderizarCenarios();
};

// ===============================
// Dashboard
// ===============================
const renderizarDashboard = () => {
    const elSprints = document.getElementById('db-total-sprints');
    const elTarefas = document.getElementById('db-total-tarefas');
    const elCenarios = document.getElementById('db-total-cenarios');
    const elAprovacao = document.getElementById('db-taxa-aprovacao');
    const list = document.getElementById('db-sprints-list');
    if (!elSprints || !list) return;

    // Filtra apenas sprints ativas (não excluídas)
    const sprintsAtivas = estado.filter(s => !s.excluida);

    let totalTarefas = 0; let totalCenarios = 0; let aprovados = 0;
    let totalAprovados = 0, totalFalhados = 0, totalPendentes = 0;
    
    sprintsAtivas.forEach(s => {
        totalTarefas += (s.tarefas || []).length;
        (s.tarefas || []).forEach(t => {
            totalCenarios += (t.cenarios || []).length;
            (t.cenarios || []).forEach(c => {
                if (c.status === 'Aprovado') { totalAprovados++; aprovados++; }
                else if (c.status === 'Falhou') totalFalhados++;
                else totalPendentes++;
            });
        });
    });

    const taxa = totalCenarios > 0 ? Math.round((aprovados / totalCenarios) * 100) : 0;
    elSprints.textContent = sprintsAtivas.length;
    elTarefas.textContent = totalTarefas;
    elCenarios.textContent = totalCenarios;
    elAprovacao.textContent = `${taxa}%`;

    // Renderiza gráficos
    renderizarGraficosDashboard(totalAprovados, totalFalhados, totalPendentes, sprintsAtivas);

    list.innerHTML = '';
    if (sprintsAtivas.length === 0) {
        list.innerHTML = '<div class="py-8 text-center text-gray-500"><p class="text-lg">Nenhuma sprint ativa</p><p class="text-sm mt-2">Crie uma nova sprint no App para começar</p></div>';
        return;
    }
    sprintsAtivas.forEach(s => {
        let cenTotal = 0, cenOk = 0, cenFail = 0, cenPend = 0;
        (s.tarefas || []).forEach(t => {
            (t.cenarios || []).forEach(c => {
                cenTotal += 1;
                if (c.status === 'Aprovado') cenOk += 1;
                else if (c.status === 'Falhou') cenFail += 1;
                else cenPend += 1;
            });
        });
        
        const taxaAprovacao = cenTotal > 0 ? Math.round((cenOk / cenTotal) * 100) : 0;
        
        const card = document.createElement('div');
        card.className = 'bg-gradient-to-r from-white to-gray-50 rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow';
        card.innerHTML = `
            <div class="flex items-start justify-between mb-4">
                <div class="flex-1">
                    <h4 class="text-lg font-bold text-gray-800 mb-2">${s.nome}</h4>
                    <div class="flex items-center space-x-4 text-sm text-gray-600">
                        <span class="flex items-center">
                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                            </svg>
                            ${(s.tarefas||[]).length} Tarefas
                        </span>
                        <span class="flex items-center">
                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            ${cenTotal} Cenários
                        </span>
                    </div>
                </div>
                <div class="bg-indigo-100 text-indigo-800 px-4 py-2 rounded-lg font-bold">
                    ${taxaAprovacao}%
                </div>
            </div>
            <div class="flex items-center space-x-4">
                <div class="flex items-center space-x-2">
                    <div class="w-3 h-3 rounded-full bg-green-500"></div>
                    <span class="text-sm font-medium text-gray-700">Aprovados: <span class="text-green-600 font-bold">${cenOk}</span></span>
                </div>
                <div class="flex items-center space-x-2">
                    <div class="w-3 h-3 rounded-full bg-red-500"></div>
                    <span class="text-sm font-medium text-gray-700">Falhas: <span class="text-red-600 font-bold">${cenFail}</span></span>
                </div>
                <div class="flex items-center space-x-2">
                    <div class="w-3 h-3 rounded-full bg-gray-400"></div>
                    <span class="text-sm font-medium text-gray-700">Pendentes: <span class="text-gray-600 font-bold">${cenPend}</span></span>
                </div>
            </div>
        `;
        list.appendChild(card);
    });
};

const renderizarGraficosDashboard = (aprovados, falhados, pendentes, sprints) => {
    if (!window.Chart) return;

    const ctxStatus = document.getElementById('chart-status');
    const ctxSprints = document.getElementById('chart-sprints');
    if (!ctxStatus || !ctxSprints) return;

    // Destrói gráficos anteriores se existirem
    if (chartStatus) chartStatus.destroy();
    if (chartSprints) chartSprints.destroy();

    // Gráfico de Pizza - Distribuição de Status
    chartStatus = new Chart(ctxStatus, {
        type: 'pie',
        data: {
            labels: ['Aprovados', 'Falhados', 'Pendentes'],
            datasets: [{
                data: [aprovados, falhados, pendentes],
                backgroundColor: ['#10b981', '#ef4444', '#9ca3af'],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Gráfico de Barras - Cenários por Sprint
    const sprintNomes = sprints.map(s => s.nome.length > 15 ? s.nome.substring(0, 15) + '...' : s.nome);
    const cenariosPorSprint = sprints.map(s => {
        let total = 0;
        (s.tarefas || []).forEach(t => {
            total += (t.cenarios || []).length;
        });
        return total;
    });

    chartSprints = new Chart(ctxSprints, {
        type: 'bar',
        data: {
            labels: sprintNomes,
            datasets: [{
                label: 'Cenários',
                data: cenariosPorSprint,
                backgroundColor: '#6366f1',
                borderColor: '#4f46e5',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
};

const mostrarView = (view) => {
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const documentos = document.getElementById('view-documentos');
    const login = document.getElementById('view-login');
    const editarCenario = document.getElementById('view-editar-cenario');
    const header = document.querySelector('header');
    if (!app || !dash || !documentos || !login) return;
    const isAuthed = !!currentUser;
    if (!isAuthed) {
        // Sem autenticação, só login visível
        app.classList.add('hidden');
        dash.classList.add('hidden');
        documentos.classList.add('hidden');
        if (editarCenario) editarCenario.classList.add('hidden');
        login.classList.remove('hidden');
        if (header) header.classList.add('hidden');
        return;
    }
    // Autenticado: mostra header e a view solicitada
    if (header) header.classList.remove('hidden');
    app.classList.add('hidden');
    dash.classList.add('hidden');
    documentos.classList.add('hidden');
    if (editarCenario) editarCenario.classList.add('hidden');
    login.classList.add('hidden');
    if (view === 'app') app.classList.remove('hidden');
    if (view === 'dashboard') { dash.classList.remove('hidden'); renderizarDashboard(); }
    if (view === 'documentos') { documentos.classList.remove('hidden'); renderizarDocumentos(); }
    if (view === 'login') login.classList.remove('hidden');
};

// ===============================
// Auth e perfil de usuário
// ===============================
const ensureUserProfile = async (user) => {
    const ref = doc(db, USERS_COLLECTION, user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
        await setDoc(ref, {
            uid: user.uid,
            displayName: user.displayName || '',
            email: user.email || '',
            teamId: null,
            roles: ['user']
        });
    }
};

const loadCurrentUserProfile = async () => {
    if (!currentUser) { currentUserProfile = null; return; }
    const ref = doc(db, USERS_COLLECTION, currentUser.uid);
    const snap = await getDoc(ref);
    currentUserProfile = snap.exists() ? snap.data() : null;
};

// Renovação automática de tokens
onIdTokenChanged(auth, async (user) => {
    if (user) {
        try {
            // Renova o token automaticamente antes de expirar
            await user.getIdToken(true); // Força renovação
        } catch (e) {
            console.error('Erro ao renovar token:', e);
        }
    }
}, (error) => {
    console.error('Erro no monitoramento de token:', error);
});

// Heart-beat para manter sessão ativa
let lastActivity = Date.now();
let keepAliveInterval = null;

const setupActivityTracker = () => {
    // Rastreia atividade do usuário
    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'].forEach(event => {
        document.addEventListener(event, () => {
            lastActivity = Date.now();
        }, { passive: true });
    });

    // Verifica atividade a cada 5 minutos
    if (keepAliveInterval) clearInterval(keepAliveInterval);
    keepAliveInterval = setInterval(async () => {
        if (!currentUser) return;
        
        const inactivityTime = Date.now() - lastActivity;
        const INACTIVITY_THRESHOLD = 30 * 60 * 1000; // 30 minutos
        
        if (inactivityTime < INACTIVITY_THRESHOLD) {
            try {
                // Mantém conexão ativa renovando token
                await currentUser.getIdToken(true);
                // Mantém Firestore conectado
                await enableNetwork(db);
            } catch (e) {
                console.error('Erro no keep-alive:', e);
                // Tenta reconectar
                try {
                    await enableNetwork(db);
                } catch (reconnectError) {
                    console.error('Erro ao reconectar:', reconnectError);
                }
            }
        }
    }, 5 * 60 * 1000); // Verifica a cada 5 minutos
};

onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) {
        // Remove listener ao fazer logout
        if (unsubscribeSprints) {
            unsubscribeSprints();
            unsubscribeSprints = null;
        }
        if (keepAliveInterval) {
            clearInterval(keepAliveInterval);
            keepAliveInterval = null;
        }
        mostrarView('login');
        estado = [];
        renderizarUI();
        return;
    }
    
    // Configura keep-alive quando usuário está autenticado
    setupActivityTracker();
    
    await ensureUserProfile(user);
    await loadCurrentUserProfile();
    // Inicia/recarrega a sincronização após o perfil estar carregado
    subscribeToSprints();
    mostrarView('dashboard');
    // Re-render já ocorre via onSnapshot; força render do dashboard se aberto
    renderizarDashboard();
});

const selecionarSprint = (sprintId) => {
    sprintSelecionadaId = sprintId;
    tarefaSelecionadaId = null; 
    fecharPainelCenarios(); 
    renderizarUI();
};

const selecionarTarefa = (tarefaId, titulo) => {
    tarefaSelecionadaId = tarefaId;
    document.getElementById('titulo-tarefa-selecionada').textContent = titulo;
    document.getElementById('painel-cenarios').classList.remove('hidden');
    renderizarCenarios();
};

const fecharPainelCenarios = () => {
    tarefaSelecionadaId = null;
    document.getElementById('painel-cenarios').classList.add('hidden');
};

const abrirModalCenario = (cenarioId = null) => {
    // Redireciona para a nova view
    abrirViewCenario(cenarioId);
};

const fecharModalCenario = () => {
    // Fecha a view e retorna para a view-app
    fecharViewCenario();
};

// Função auxiliar para capturar estado atual do formulário
const getFormState = () => {
    return {
        id: document.getElementById('cenario-id-view').value.trim(),
        funcionalidade: document.getElementById('cenario-funcionalidade-view').value.trim(),
        titulo: document.getElementById('cenario-titulo-view').value.trim(),
        passos: document.getElementById('cenario-passos-view').value.trim(),
        resultadoEsperado: document.getElementById('cenario-resultado-view').value.trim(),
        gherkin: document.getElementById('cenario-gherkin-view').value.trim(),
        status: document.getElementById('cenario-status-view').value,
        observacao: document.getElementById('cenario-observacao-view').value.trim(),
        evidencia: document.getElementById('cenario-evidencia-data-view').value
    };
};

// Função para verificar se há mudanças no formulário
const hasFormChanges = () => {
    if (!cenarioFormInitialState) return false;
    const currentState = getFormState();
    
    // Compara cada campo
    return (
        currentState.id !== cenarioFormInitialState.id ||
        currentState.funcionalidade !== cenarioFormInitialState.funcionalidade ||
        currentState.titulo !== cenarioFormInitialState.titulo ||
        currentState.passos !== cenarioFormInitialState.passos ||
        currentState.resultadoEsperado !== cenarioFormInitialState.resultadoEsperado ||
        currentState.gherkin !== cenarioFormInitialState.gherkin ||
        currentState.status !== cenarioFormInitialState.status ||
        currentState.observacao !== cenarioFormInitialState.observacao ||
        currentState.evidencia !== cenarioFormInitialState.evidencia
    );
};

// Nova função para abrir a view de edição de cenário
const abrirViewCenario = (cenarioId = null) => {
    // Esconde outras views usando mostrarView para manter consistência
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const documentos = document.getElementById('view-documentos');
    if (app) app.classList.add('hidden');
    if (dash) dash.classList.add('hidden');
    if (documentos) documentos.classList.add('hidden');
    
    const view = document.getElementById('view-editar-cenario');
    const form = document.getElementById('form-cenario-view');
    const btnExcluir = document.getElementById('btn-excluir-cenario-view');
    const previewDiv = document.getElementById('preview-evidencia-view');
    const imgPreview = document.getElementById('img-evidencia-view');
    const videoPreview = document.getElementById('video-evidencia-view');
    
    // Atualiza breadcrumb
    const sprint = getSprint(sprintSelecionadaId);
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    if (sprint) document.getElementById('breadcrumb-sprint').textContent = sprint.nome;
    if (tarefa) document.getElementById('breadcrumb-tarefa').textContent = tarefa.titulo;
    
    // Limpa formulário
    form.reset();
    document.getElementById('cenario-id-view').value = '';
    document.getElementById('cenario-gherkin-view').value = '';
    previewDiv.classList.add('hidden');
    imgPreview.src = '';
    imgPreview.classList.add('hidden');
    videoPreview.src = '';
    videoPreview.classList.add('hidden');
    
    // Garante que o botão excluir está escondido inicialmente
    if (btnExcluir) {
        btnExcluir.dataset.cenarioId = '';
        btnExcluir.classList.add('hidden');
        btnExcluir.disabled = true;
    }

    if (cenarioId) {
        document.getElementById('view-cenario-titulo').textContent = 'Editar Cenário de Teste';
        const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
        if (!cenario) return;

        document.getElementById('cenario-id-view').value = cenario.id;
        document.getElementById('cenario-funcionalidade-view').value = cenario.funcionalidade || '';
        document.getElementById('cenario-titulo-view').value = cenario.titulo || '';
        document.getElementById('cenario-passos-view').value = cenario.passos || '';
        document.getElementById('cenario-resultado-view').value = cenario.resultadoEsperado || '';
        document.getElementById('cenario-gherkin-view').value = cenario.gherkin || '';
        document.getElementById('cenario-status-view').value = cenario.status || 'Pendente';
        document.getElementById('cenario-observacao-view').value = cenario.observacao || '';
        
        document.getElementById('cenario-evidencia-data-view').value = cenario.evidencia || '';
        if (cenario.evidencia) {
            // Detecta se é vídeo (base64 começa com data:video) ou imagem
            if (cenario.evidencia.startsWith('data:video/')) {
                imgPreview.classList.add('hidden');
                videoPreview.src = cenario.evidencia;
                videoPreview.classList.remove('hidden');
            } else {
                videoPreview.classList.add('hidden');
                imgPreview.src = cenario.evidencia;
                imgPreview.classList.remove('hidden');
            }
            previewDiv.classList.remove('hidden');
        }

        // Mostra e habilita o botão excluir quando estiver editando
        if (btnExcluir) {
            btnExcluir.dataset.cenarioId = cenario.id;
            btnExcluir.classList.remove('hidden');
            btnExcluir.disabled = false;
        }

    } else {
        document.getElementById('view-cenario-titulo').textContent = 'Criar Novo Cenário de Teste';
        document.getElementById('cenario-status-view').value = 'Pendente';
        // Define valor padrão para Gherkin ao criar novo cenário
        document.getElementById('cenario-gherkin-view').value = 'Feature: Nome da funcionalidade\nScenario: Nome do cenário\n  Given um contexto\n  When uma ação\n  Then um resultado esperado';
    }

    // Armazena o estado inicial do formulário após preenchê-lo
    cenarioFormInitialState = getFormState();

    // Mostra a view e garante que o header está visível
    const header = document.querySelector('header');
    if (header && currentUser) header.classList.remove('hidden');
    view.classList.remove('hidden');
    // Scroll para o topo
    window.scrollTo(0, 0);
};

// Nova função para fechar a view de edição de cenário
const fecharViewCenario = (skipConfirmation = false) => {
    // Verifica se há mudanças não salvas (a menos que skipConfirmation seja true)
    if (!skipConfirmation && hasFormChanges()) {
        if (!confirm('Se voltar você perderá todos os dados. Tem certeza que deseja continuar?')) {
            return false; // Usuário cancelou, não fecha a view
        }
    }
    
    // Reseta o estado inicial
    cenarioFormInitialState = null;
    
    const view = document.getElementById('view-editar-cenario');
    if (view) view.classList.add('hidden');
    const fileInput = document.getElementById('cenario-evidencia-file-view');
    if (fileInput) fileInput.value = '';
    // Retorna para a view-app e garante que o header está visível
    const app = document.getElementById('view-app');
    if (app) {
        app.classList.remove('hidden');
        const header = document.querySelector('header');
        if (header && currentUser) header.classList.remove('hidden');
    }
    return true; // View foi fechada
};


// =================================================================
// 4.1 MODAIS: SPRINT E TAREFA
// =================================================================

const abrirModalSprint = () => {
    const modal = document.getElementById('modal-sprint');
    const input = document.getElementById('sprint-nome');
    document.getElementById('form-sprint').reset();
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 0);
};

const fecharModalSprint = () => {
    document.getElementById('modal-sprint').classList.add('hidden');
    document.getElementById('form-sprint').reset();
};

const abrirModalTarefa = () => {
    if (!sprintSelecionadaId) {
        alert('Selecione uma Sprint antes de criar uma Tarefa.');
        return;
    }
    const modal = document.getElementById('modal-tarefa');
    const input = document.getElementById('tarefa-titulo');
    document.getElementById('form-tarefa').reset();
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 0);
};

const fecharModalTarefa = () => {
    document.getElementById('modal-tarefa').classList.add('hidden');
    document.getElementById('form-tarefa').reset();
};

// ===============================
// View Documentos
// ===============================
let documentosSprintIdSelecionada = null;
let documentosAbaAtiva = 'sprint'; // 'sprint', 'independente', 'biblioteca'
let documentosIndependents = []; // Array de documentos independentes
let bibliotecas = []; // Array de bibliotecas
let documentoEditandoId = null; // ID do documento sendo editado (independente)
let bibliotecaEditandoId = null; // ID da biblioteca sendo editada
let unsubscribeDocuments = null; // Listener para documentos
let unsubscribeBibliotecas = null; // Listener para bibliotecas

// Função para alternar entre abas
const alternarAbaDocumentos = (aba) => {
    documentosAbaAtiva = aba;
    
    // Atualiza visual das abas
    document.querySelectorAll('.documentos-tab').forEach(tab => {
        tab.classList.remove('border-indigo-600', 'text-indigo-600');
        tab.classList.add('border-transparent', 'text-gray-600');
    });
    
    // Esconde todos os conteúdos
    document.querySelectorAll('.documentos-conteudo').forEach(conteudo => {
        conteudo.classList.add('hidden');
    });
    
    // Mostra aba e conteúdo selecionados
    const tabId = `documentos-tab-${aba}`;
    const conteudoId = `documentos-conteudo-${aba}`;
    const tab = document.getElementById(tabId);
    const conteudo = document.getElementById(conteudoId);
    
    if (tab) {
        tab.classList.remove('border-transparent', 'text-gray-600');
        tab.classList.add('border-indigo-600', 'text-indigo-600');
    }
    
    if (conteudo) {
        conteudo.classList.remove('hidden');
    }
    
    // Inicializa listeners e dados se necessário
    if (aba === 'independente' && unsubscribeDocuments === null) {
        subscribeToDocuments();
    }
    if (aba === 'biblioteca' && unsubscribeBibliotecas === null) {
        subscribeToBibliotecas();
    }
};

const renderizarDocumentos = () => {
    // Popula o seletor de sprints para a aba de Sprint
    const selectSprint = document.getElementById('documentos-sprint-select');
    if (selectSprint) {
        selectSprint.innerHTML = '<option value="">Selecione uma Sprint</option>';
        estado.forEach(sprint => {
            const option = document.createElement('option');
            option.value = sprint.id;
            option.textContent = sprint.nome;
            selectSprint.appendChild(option);
        });
        
        // Se já havia uma sprint selecionada, mantém
        if (documentosSprintIdSelecionada) {
            selectSprint.value = documentosSprintIdSelecionada;
            carregarDocumentosSprint(documentosSprintIdSelecionada);
        } else {
            // Oculta o editor e botões se não há sprint selecionada
            const editorWrapper = document.getElementById('documentos-editor-wrapper');
            const botoesAcoes = document.getElementById('documentos-botoes-acoes');
            if (editorWrapper) editorWrapper.classList.add('hidden');
            if (botoesAcoes) botoesAcoes.classList.add('hidden');
            
            // Limpa o container e destrói o editor se existir
            const container = document.getElementById('documentos-md-editor-container');
            if (container) {
                container.innerHTML = '';
                if (releaseEditor) {
                    releaseEditor.destroy();
                    releaseEditor = null;
                }
            }
        }
    }
    
    // Inicializa abas e renderiza conteúdo da aba ativa
    alternarAbaDocumentos(documentosAbaAtiva);
    
    // Renderiza listas se necessário
    if (documentosAbaAtiva === 'independente') {
        renderizarListaDocumentosIndependentes();
    } else if (documentosAbaAtiva === 'biblioteca') {
        renderizarListaBibliotecas();
    }
};

const carregarDocumentosSprint = (sprintId) => {
    documentosSprintIdSelecionada = sprintId;
    const container = document.getElementById('documentos-md-editor-container');
    const editorWrapper = document.getElementById('documentos-editor-wrapper');
    const botoesAcoes = document.getElementById('documentos-botoes-acoes');
    
    if (!container) return;
    
    // Mostra o editor e botões
    if (editorWrapper) editorWrapper.classList.remove('hidden');
    if (botoesAcoes) botoesAcoes.classList.remove('hidden');
    
    const sprint = getSprint(sprintId);
    const md = (sprint && sprint.releaseNotes) ? sprint.releaseNotes : '';
    
    // Limpa container se houver conteúdo anterior
    container.innerHTML = '';
    
    // Destrói editor anterior se existir
    if (releaseEditor) {
        releaseEditor.destroy();
        releaseEditor = null;
    }
    
    // Cria elemento para o editor
    const editorElement = document.createElement('div');
    container.appendChild(editorElement);
    
    releaseEditor = new toastui.Editor({
        el: editorElement,
        height: '400px',
        initialEditType: 'markdown',
        previewStyle: 'vertical',
        placeholder: '# Notas de versão\n\n## Sprint X\n\n- Item 1\n- Item 2',
        toolbarItems: [
            ['heading', 'bold', 'italic', 'strikethrough'],
            ['hr', 'quote'],
            ['ul', 'ol', 'task', 'indent', 'outdent'],
            ['table', 'image', 'link'],
            ['code', 'codeblock']
        ],
        initialValue: md
    });
};

const salvarReleaseNotes = async () => {
    if (!releaseEditor || !documentosSprintIdSelecionada) {
        alert('Selecione uma Sprint para salvar.');
        return;
    }
    const md = releaseEditor.getMarkdown();
    try {
        await updateDoc(doc(db, SPRINT_COLLECTION, documentosSprintIdSelecionada), {
            releaseNotes: md
        });
        alert('Documento salvo com sucesso!');
    } catch (e) {
        console.error('Erro ao salvar release notes:', e);
        alert('Não foi possível salvar o documento.');
    }
};

// ===============================
// Documentos Independentes
// ===============================
let documentoEditor = null; // Editor Toast UI para documentos independentes

// Subscribe to documentos
const subscribeToDocuments = () => {
    if (unsubscribeDocuments) {
        unsubscribeDocuments();
    }
    
    let q = query(collection(db, DOCUMENTS_COLLECTION));
    
    // Filtro por time se houver
    if (currentUserProfile && currentUserProfile.teamId) {
        q = query(collection(db, DOCUMENTS_COLLECTION), 
                  where('tipo', '==', 'independente'),
                  where('teamId', '==', currentUserProfile.teamId));
    } else {
        q = query(collection(db, DOCUMENTS_COLLECTION), 
                  where('tipo', '==', 'independente'));
    }
    
    unsubscribeDocuments = onSnapshot(q, (snapshot) => {
        documentosIndependents = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        if (documentosAbaAtiva === 'independente') {
            renderizarListaDocumentosIndependentes();
        }
    }, (error) => {
        console.error('Erro ao sincronizar documentos:', error);
    });
};

// Subscribe to bibliotecas
const subscribeToBibliotecas = () => {
    if (unsubscribeBibliotecas) {
        unsubscribeBibliotecas();
    }
    
    let q;
    if (currentUserProfile && currentUserProfile.teamId) {
        q = query(collection(db, BIBLIOTECAS_COLLECTION), 
                  where('teamId', '==', currentUserProfile.teamId));
    } else {
        q = query(collection(db, BIBLIOTECAS_COLLECTION));
    }
    
    unsubscribeBibliotecas = onSnapshot(q, (snapshot) => {
        bibliotecas = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        if (documentosAbaAtiva === 'biblioteca') {
            renderizarListaBibliotecas();
        }
    }, (error) => {
        console.error('Erro ao sincronizar bibliotecas:', error);
    });
};

// Renderiza lista de documentos independentes
const renderizarListaDocumentosIndependentes = () => {
    const lista = document.getElementById('documentos-lista-independentes');
    if (!lista) return;
    
    const busca = document.getElementById('documentos-busca-independente')?.value.toLowerCase() || '';
    
    // Filtra apenas documentos independentes (não de biblioteca)
    const documentosFiltrados = documentosIndependents.filter(doc => 
        doc.tipo === 'independente' && (!busca || (doc.titulo?.toLowerCase().includes(busca)))
    );
    
    if (documentosFiltrados.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center py-8">' + 
            (documentosIndependents.filter(d => d.tipo === 'independente').length === 0 ? 'Nenhum documento independente criado ainda.' : 'Nenhum documento encontrado.') + 
            '</p>';
        return;
    }
    
    lista.innerHTML = '';
    documentosFiltrados.forEach(doc => {
        const item = document.createElement('div');
        item.className = 'bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow';
        
        const criadoEm = doc.criadoEm ? (doc.criadoEm.toDate ? new Date(doc.criadoEm.toDate()).toLocaleDateString('pt-BR') : new Date(doc.criadoEm).toLocaleDateString('pt-BR')) : 'N/A';
        const atualizadoEm = doc.atualizadoEm ? (doc.atualizadoEm.toDate ? new Date(doc.atualizadoEm.toDate()).toLocaleDateString('pt-BR') : new Date(doc.atualizadoEm).toLocaleDateString('pt-BR')) : null;
        
        item.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <h4 class="font-semibold text-gray-800 mb-1">${escapeHtml(doc.titulo || 'Sem título')}</h4>
                    <p class="text-sm text-gray-500">Criado em: ${criadoEm}${atualizadoEm && atualizadoEm !== criadoEm ? ` • Atualizado: ${atualizadoEm}` : ''}</p>
                </div>
                <div class="flex space-x-2 ml-4">
                    <button class="btn-exportar-documento p-2 text-green-600 hover:bg-green-50 rounded-lg transition" data-id="${doc.id}" title="Exportar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    </button>
                    <button class="btn-editar-documento p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" data-id="${doc.id}" title="Editar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    <button class="btn-excluir-documento p-2 text-red-600 hover:bg-red-50 rounded-lg transition" data-id="${doc.id}" title="Excluir">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
        `;
        
        item.querySelector('.btn-exportar-documento').addEventListener('click', () => mostrarOpcoesExportacao(doc.id, doc.titulo, 'independente'));
        item.querySelector('.btn-editar-documento').addEventListener('click', () => abrirModalDocumento(doc.id));
        item.querySelector('.btn-excluir-documento').addEventListener('click', () => excluirDocumento(doc.id));
        lista.appendChild(item);
    });
};

// Renderiza lista de bibliotecas
const renderizarListaBibliotecas = () => {
    const lista = document.getElementById('documentos-lista-bibliotecas');
    if (!lista) return;
    
    const busca = document.getElementById('documentos-busca-biblioteca')?.value.toLowerCase() || '';
    const bibliotecasFiltradas = bibliotecas.filter(bib => 
        !busca || bib.nome?.toLowerCase().includes(busca) || bib.descricao?.toLowerCase().includes(busca)
    );
    
    if (bibliotecasFiltradas.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center py-8">Nenhuma biblioteca encontrada.</p>';
        return;
    }
    
    lista.innerHTML = '';
    bibliotecasFiltradas.forEach(bib => {
        const item = document.createElement('div');
        item.className = 'bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow';
        item.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <h4 class="font-semibold text-gray-800 mb-1">${escapeHtml(bib.nome || 'Sem nome')}</h4>
                    <p class="text-sm text-gray-600 mb-2">${escapeHtml(bib.descricao || 'Sem descrição')}</p>
                    <p class="text-xs text-gray-500">${bib.documentos?.length || 0} documento(s) • Criado em: ${bib.criadoEm ? (bib.criadoEm.toDate ? new Date(bib.criadoEm.toDate()).toLocaleDateString('pt-BR') : new Date(bib.criadoEm).toLocaleDateString('pt-BR')) : 'N/A'}</p>
                </div>
                <div class="flex space-x-2 ml-4">
                    <button class="btn-gerenciar-biblioteca p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" data-id="${bib.id}" title="Gerenciar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
                    </button>
                    <button class="btn-editar-biblioteca p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" data-id="${bib.id}" title="Editar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    <button class="btn-excluir-biblioteca p-2 text-red-600 hover:bg-red-50 rounded-lg transition" data-id="${bib.id}" title="Excluir">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
        `;
        
        item.querySelector('.btn-gerenciar-biblioteca').addEventListener('click', () => abrirModalGerenciarBiblioteca(bib.id));
        item.querySelector('.btn-editar-biblioteca').addEventListener('click', () => abrirModalBiblioteca(bib.id));
        item.querySelector('.btn-excluir-biblioteca').addEventListener('click', () => excluirBiblioteca(bib.id));
        lista.appendChild(item);
    });
};

const exportarMarkdown = () => {
    if (!releaseEditor) {
        alert('Nenhum documento carregado.');
        return;
    }
    const md = releaseEditor.getMarkdown();
    const sprint = documentosSprintIdSelecionada ? getSprint(documentosSprintIdSelecionada) : null;
    const fileName = sprint ? `release-notes-${sanitizeFileName(sprint.nome)}.md` : 'release-notes.md';
    
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
};

const exportarPDF = () => {
    if (!releaseEditor) {
        alert('Nenhum documento carregado.');
        return;
    }
    const md = releaseEditor.getMarkdown();
    const html = window.marked ? window.marked.parse(md) : md.replace(/\n/g, '<br/>');
    const sprint = documentosSprintIdSelecionada ? getSprint(documentosSprintIdSelecionada) : null;
    const title = sprint ? `Release Notes - ${sprint.nome}` : 'Release Notes';
    
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
        <style>body{font-family: Arial, sans-serif; padding: 24px; max-width: 800px; margin: 0 auto;} h1,h2,h3{color:#1f2937}</style>
    </head><body>${html}</body></html>`);
    w.document.close();
    w.focus();
};

// ===============================
// Documentos Independentes - Funções CRUD
// ===============================

// Funções CRUD para Documentos Independentes
const abrirModalDocumento = (documentoId = null) => {
    const modal = document.getElementById('modal-documento-independente');
    const form = document.getElementById('form-documento-independente');
    const container = document.getElementById('documento-md-editor-container');
    
    documentoEditandoId = documentoId;
    
    if (documentoId) {
        document.getElementById('modal-documento-titulo').textContent = 'Editar Documento';
        const documento = documentosIndependents.find(d => d.id === documentoId);
        if (!documento) return;
        
        document.getElementById('documento-titulo').value = documento.titulo || '';
        const conteudo = documento.conteudo || '';
        
        container.innerHTML = '';
        if (documentoEditor) {
            documentoEditor.destroy();
            documentoEditor = null;
        }
        
        const editorElement = document.createElement('div');
        container.appendChild(editorElement);
        
        documentoEditor = new toastui.Editor({
            el: editorElement,
            height: '400px',
            initialEditType: 'markdown',
            previewStyle: 'vertical',
            placeholder: 'Digite o conteúdo do documento em Markdown...',
            toolbarItems: [
                ['heading', 'bold', 'italic', 'strikethrough'],
                ['hr', 'quote'],
                ['ul', 'ol', 'task', 'indent', 'outdent'],
                ['table', 'image', 'link'],
                ['code', 'codeblock']
            ],
            initialValue: conteudo
        });
    } else {
        document.getElementById('modal-documento-titulo').textContent = 'Criar Novo Documento';
        form.reset();
        container.innerHTML = '';
        if (documentoEditor) {
            documentoEditor.destroy();
            documentoEditor = null;
        }
        
        const editorElement = document.createElement('div');
        container.appendChild(editorElement);
        
        documentoEditor = new toastui.Editor({
            el: editorElement,
            height: '400px',
            initialEditType: 'markdown',
            previewStyle: 'vertical',
            placeholder: 'Digite o conteúdo do documento em Markdown...',
            toolbarItems: [
                ['heading', 'bold', 'italic', 'strikethrough'],
                ['hr', 'quote'],
                ['ul', 'ol', 'task', 'indent', 'outdent'],
                ['table', 'image', 'link'],
                ['code', 'codeblock']
            ],
            initialValue: ''
        });
    }
    
    modal.classList.remove('hidden');
};

const fecharModalDocumento = () => {
    const modal = document.getElementById('modal-documento-independente');
    modal.classList.add('hidden');
    if (documentoEditor) {
        documentoEditor.destroy();
        documentoEditor = null;
    }
    documentoEditandoId = null;
    delete modal.dataset.bibliotecaId;
};

const salvarDocumento = async () => {
    if (!documentoEditor) {
        alert('Editor não inicializado.');
        return;
    }
    
    const titulo = document.getElementById('documento-titulo').value.trim();
    if (!titulo) {
        alert('O título do documento é obrigatório.');
        return;
    }
    
    const conteudo = documentoEditor.getMarkdown();
    const timestamp = Timestamp.now();
    const modal = document.getElementById('modal-documento-independente');
    const bibliotecaIdFromModal = modal.dataset.bibliotecaId || null;
    
    try {
        if (documentoEditandoId) {
            // Edição - busca o documento para manter tipo e bibliotecaId
            const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId));
            if (!docSnap.exists()) {
                alert('Documento não encontrado.');
                return;
            }
            
            const dadosExistentes = docSnap.data();
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: dadosExistentes.tipo || 'independente',
                atualizadoEm: timestamp,
                bibliotecaId: dadosExistentes.bibliotecaId || bibliotecaIdFromModal || null
            };
            
            await updateDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId), dadosDocumento);
            alert('Documento atualizado com sucesso!');
            
            // Se é documento de biblioteca, atualiza a lista do modal de gerenciamento se estiver aberto
            const bibliotecaIdAtual = dadosExistentes.bibliotecaId || bibliotecaIdFromModal;
            if (bibliotecaIdAtual) {
                const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                    renderizarDocumentosBiblioteca(bibliotecaIdAtual);
                }
            }
        } else {
            // Criação
            const tipo = bibliotecaIdFromModal ? 'biblioteca' : 'independente';
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: tipo,
                criadoEm: timestamp,
                atualizadoEm: timestamp,
                criadoPor: currentUser?.uid || null,
                teamId: currentUserProfile?.teamId || null,
                bibliotecaId: bibliotecaIdFromModal || null
            };
            
            const novoDocRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), dadosDocumento);
            
            // Se é documento de biblioteca, adiciona à biblioteca
            if (bibliotecaIdFromModal) {
                const biblioteca = bibliotecas.find(b => b.id === bibliotecaIdFromModal);
                if (biblioteca) {
                    const novosDocumentos = [...(biblioteca.documentos || []), novoDocRef.id];
                    await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaIdFromModal), {
                        documentos: novosDocumentos,
                        atualizadoEm: timestamp
                    });
                    
                    // Se modal de gerenciamento está aberto, atualiza lista
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (!modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaIdFromModal);
                    }
                }
            }
            
            alert('Documento criado com sucesso!');
        }
        
        // Limpa bibliotecaId do modal
        if (modal) delete modal.dataset.bibliotecaId;
        
        fecharModalDocumento();
    } catch (e) {
        console.error('Erro ao salvar documento:', e);
        alert('Não foi possível salvar o documento.');
    }
};

const excluirDocumento = async (documentoId) => {
    if (!confirm('Tem certeza que deseja excluir este documento?')) {
        return;
    }
    
    try {
        // Busca o documento para verificar se está em alguma biblioteca
        const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        const documento = docSnap.exists() ? docSnap.data() : null;
        const bibliotecaId = documento?.bibliotecaId;
        
        // Remove o documento
        await deleteDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        
        // Se estava em uma biblioteca, remove da biblioteca também
        if (bibliotecaId) {
            try {
                const bibliotecaSnap = await getDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId));
                if (bibliotecaSnap.exists()) {
                    const biblioteca = bibliotecaSnap.data();
                    const novosDocumentos = (biblioteca.documentos || []).filter(id => id !== documentoId);
                    await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId), {
                        documentos: novosDocumentos,
                        atualizadoEm: Timestamp.now()
                    });
                    
                    // Atualiza lista se modal de gerenciamento estiver aberto
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaId);
                    }
                }
            } catch (e) {
                console.error('Erro ao atualizar biblioteca após exclusão:', e);
            }
        }
        
        alert('Documento excluído com sucesso!');
    } catch (e) {
        console.error('Erro ao excluir documento:', e);
        alert('Não foi possível excluir o documento.');
    }
};

// Funções CRUD para Bibliotecas
const abrirModalBiblioteca = (bibliotecaId = null) => {
    const modal = document.getElementById('modal-biblioteca');
    const form = document.getElementById('form-biblioteca');
    
    bibliotecaEditandoId = bibliotecaId;
    
    if (bibliotecaId) {
        document.getElementById('modal-biblioteca-titulo').textContent = 'Editar Biblioteca';
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        if (!biblioteca) return;
        
        document.getElementById('biblioteca-nome').value = biblioteca.nome || '';
        document.getElementById('biblioteca-descricao').value = biblioteca.descricao || '';
    } else {
        document.getElementById('modal-biblioteca-titulo').textContent = 'Criar Nova Biblioteca';
        form.reset();
    }
    
    modal.classList.remove('hidden');
};

const fecharModalBiblioteca = () => {
    const modal = document.getElementById('modal-biblioteca');
    modal.classList.add('hidden');
    bibliotecaEditandoId = null;
};

const salvarBiblioteca = async () => {
    const nome = document.getElementById('biblioteca-nome').value.trim();
    if (!nome) {
        alert('O nome da biblioteca é obrigatório.');
        return;
    }
    
    const descricao = document.getElementById('biblioteca-descricao').value.trim();
    const timestamp = Timestamp.now();
    
    try {
        const dadosBiblioteca = {
            nome: nome,
            descricao: descricao,
            atualizadoEm: timestamp,
            criadoPor: currentUser?.uid || null,
            teamId: currentUserProfile?.teamId || null
        };
        
        if (bibliotecaEditandoId) {
            // Edição
            const biblioteca = bibliotecas.find(b => b.id === bibliotecaEditandoId);
            dadosBiblioteca.documentos = biblioteca?.documentos || [];
            await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaEditandoId), dadosBiblioteca);
            alert('Biblioteca atualizada com sucesso!');
        } else {
            // Criação
            dadosBiblioteca.documentos = [];
            dadosBiblioteca.criadoEm = timestamp;
            await addDoc(collection(db, BIBLIOTECAS_COLLECTION), dadosBiblioteca);
            alert('Biblioteca criada com sucesso!');
        }
        
        fecharModalBiblioteca();
    } catch (e) {
        console.error('Erro ao salvar biblioteca:', e);
        alert('Não foi possível salvar a biblioteca.');
    }
};

const excluirBiblioteca = async (bibliotecaId) => {
    if (!confirm('Tem certeza que deseja excluir esta biblioteca? Todos os documentos vinculados serão removidos.')) {
        return;
    }
    
    try {
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        
        // Remove documentos vinculados
        if (biblioteca?.documentos && biblioteca.documentos.length > 0) {
            for (const docId of biblioteca.documentos) {
                try {
                    await deleteDoc(doc(db, DOCUMENTS_COLLECTION, docId));
                } catch (e) {
                    console.error(`Erro ao excluir documento ${docId}:`, e);
                }
            }
        }
        
        // Remove a biblioteca
        await deleteDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId));
        alert('Biblioteca excluída com sucesso!');
    } catch (e) {
        console.error('Erro ao excluir biblioteca:', e);
        alert('Não foi possível excluir a biblioteca.');
    }
};

// Gerenciar documentos dentro de uma biblioteca
const abrirModalGerenciarBiblioteca = (bibliotecaId) => {
    const modal = document.getElementById('modal-gerenciar-biblioteca');
    const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
    
    if (!biblioteca) return;
    
    bibliotecaEditandoId = bibliotecaId;
    document.getElementById('modal-gerenciar-biblioteca-titulo').textContent = biblioteca.nome;
    document.getElementById('biblioteca-descricao-view').textContent = biblioteca.descricao || 'Sem descrição';
    
    renderizarDocumentosBiblioteca(bibliotecaId);
    modal.classList.remove('hidden');
};

const fecharModalGerenciarBiblioteca = () => {
    const modal = document.getElementById('modal-gerenciar-biblioteca');
    modal.classList.add('hidden');
    bibliotecaEditandoId = null;
};

const renderizarDocumentosBiblioteca = async (bibliotecaId) => {
    const lista = document.getElementById('biblioteca-lista-documentos');
    if (!lista) return;
    
    const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
    
    if (!biblioteca) {
        lista.innerHTML = '<p class="text-red-500 text-center py-4">Biblioteca não encontrada.</p>';
        return;
    }
    
    if (!biblioteca.documentos || biblioteca.documentos.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum documento nesta biblioteca.</p>';
        return;
    }
    
    // Busca documentos da biblioteca
    const documentosIds = biblioteca.documentos;
    lista.innerHTML = '<p class="text-gray-500 text-center py-4">Carregando documentos...</p>';
    
    try {
        const documentosPromises = documentosIds.map(async (docId) => {
            try {
                const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, docId));
                if (docSnap.exists()) {
                    return { id: docSnap.id, ...docSnap.data() };
                }
            } catch (e) {
                console.error(`Erro ao buscar documento ${docId}:`, e);
            }
            return null;
        });
        
        const documentosEncontrados = (await Promise.all(documentosPromises)).filter(d => d !== null);
        
        if (documentosEncontrados.length === 0) {
            lista.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum documento encontrado.</p>';
            return;
        }
        
        lista.innerHTML = '';
        documentosEncontrados.forEach(doc => {
            const item = document.createElement('div');
            item.className = 'bg-gray-50 border border-gray-200 rounded-lg p-4';
            item.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h5 class="font-medium text-gray-800 mb-1">${escapeHtml(doc.titulo || 'Sem título')}</h5>
                        <p class="text-xs text-gray-500">Atualizado em: ${doc.atualizadoEm ? (doc.atualizadoEm.toDate ? new Date(doc.atualizadoEm.toDate()).toLocaleDateString('pt-BR') : new Date(doc.atualizadoEm).toLocaleDateString('pt-BR')) : 'N/A'}</p>
                    </div>
                    <div class="flex space-x-2 ml-4">
                        <button class="btn-exportar-doc-biblioteca p-2 text-green-600 hover:bg-green-50 rounded-lg transition" data-id="${doc.id}" title="Exportar">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                        </button>
                        <button class="btn-editar-doc-biblioteca p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" data-id="${doc.id}" title="Editar">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button class="btn-remover-doc-biblioteca p-2 text-red-600 hover:bg-red-50 rounded-lg transition" data-id="${doc.id}" title="Remover da Biblioteca">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                </div>
            `;
            
            item.querySelector('.btn-exportar-doc-biblioteca').addEventListener('click', () => mostrarOpcoesExportacao(doc.id, doc.titulo, 'biblioteca'));
            item.querySelector('.btn-editar-doc-biblioteca').addEventListener('click', () => {
                // Não fecha o modal de gerenciamento, apenas abre o modal de edição por cima
                abrirModalDocumentoBiblioteca(doc.id, bibliotecaId);
            });
            item.querySelector('.btn-remover-doc-biblioteca').addEventListener('click', () => removerDocumentoDaBiblioteca(doc.id, bibliotecaId));
            lista.appendChild(item);
        });
    } catch (e) {
        console.error('Erro ao renderizar documentos da biblioteca:', e);
        lista.innerHTML = '<p class="text-red-500 text-center py-4">Erro ao carregar documentos.</p>';
    }
};

const abrirModalDocumentoBiblioteca = async (documentoId, bibliotecaId) => {
    // Similar ao abrirModalDocumento mas com tipo 'biblioteca'
    const modal = document.getElementById('modal-documento-independente');
    const form = document.getElementById('form-documento-independente');
    const container = document.getElementById('documento-md-editor-container');
    
    if (!modal || !form || !container) {
        console.error('Elementos do modal não encontrados.');
        return;
    }
    
    if (!bibliotecaId) {
        alert('ID da biblioteca não informado.');
        return;
    }
    
    documentoEditandoId = documentoId;
    
    try {
        if (documentoId) {
            // Busca o documento
            const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
            if (!docSnap.exists()) {
                alert('Documento não encontrado.');
                return;
            }
            
            const documento = { id: docSnap.id, ...docSnap.data() };
            
            const tituloEl = document.getElementById('modal-documento-titulo');
            const tituloInput = document.getElementById('documento-titulo');
            if (tituloEl) tituloEl.textContent = 'Editar Documento da Biblioteca';
            if (tituloInput) tituloInput.value = documento.titulo || '';
            
            const conteudo = documento.conteudo || '';
            
            container.innerHTML = '';
            if (documentoEditor) {
                documentoEditor.destroy();
                documentoEditor = null;
            }
            
            const editorElement = document.createElement('div');
            container.appendChild(editorElement);
            
            documentoEditor = new toastui.Editor({
                el: editorElement,
                height: '400px',
                initialEditType: 'markdown',
                previewStyle: 'vertical',
                placeholder: 'Digite o conteúdo do documento em Markdown...',
                toolbarItems: [
                    ['heading', 'bold', 'italic', 'strikethrough'],
                    ['hr', 'quote'],
                    ['ul', 'ol', 'task', 'indent', 'outdent'],
                    ['table', 'image', 'link'],
                    ['code', 'codeblock']
                ],
                initialValue: conteudo
            });
        } else {
            // Novo documento
            const tituloEl = document.getElementById('modal-documento-titulo');
            if (tituloEl) tituloEl.textContent = 'Novo Documento da Biblioteca';
            form.reset();
            container.innerHTML = '';
            if (documentoEditor) {
                documentoEditor.destroy();
                documentoEditor = null;
            }
            
            const editorElement = document.createElement('div');
            container.appendChild(editorElement);
            
            documentoEditor = new toastui.Editor({
                el: editorElement,
                height: '400px',
                initialEditType: 'markdown',
                previewStyle: 'vertical',
                placeholder: 'Digite o conteúdo do documento em Markdown...',
                toolbarItems: [
                    ['heading', 'bold', 'italic', 'strikethrough'],
                    ['hr', 'quote'],
                    ['ul', 'ol', 'task', 'indent', 'outdent'],
                    ['table', 'image', 'link'],
                    ['code', 'codeblock']
                ],
                initialValue: ''
            });
        }
        
        // Armazena bibliotecaId para uso no salvar
        modal.dataset.bibliotecaId = bibliotecaId;
        modal.classList.remove('hidden');
    } catch (e) {
        console.error('Erro ao buscar documento:', e);
        alert('Erro ao carregar documento.');
    }
};

const adicionarDocumentoNaBiblioteca = async () => {
    if (!bibliotecaEditandoId) return;
    
    // Abre modal para criar novo documento vinculado à biblioteca
    abrirModalDocumentoBiblioteca(null, bibliotecaEditandoId);
};

// Funções de Exportação de Documentos
const mostrarOpcoesExportacao = async (documentoId, tituloDocumento, tipo) => {
    const opcao = prompt(`Escolha o formato de exportação:\n1 - Markdown (.md)\n2 - PDF\n\nDigite 1 ou 2:`);
    
    if (!opcao) return;
    
    if (opcao === '1') {
        await exportarDocumentoMarkdown(documentoId, tituloDocumento);
    } else if (opcao === '2') {
        await exportarDocumentoPDF(documentoId, tituloDocumento);
    } else {
        alert('Opção inválida.');
    }
};

const exportarDocumentoMarkdown = async (documentoId, tituloDocumento) => {
    try {
        const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        if (!docSnap.exists()) {
            alert('Documento não encontrado.');
            return;
        }
        
        const documento = docSnap.data();
        const md = documento.conteudo || '';
        const fileName = `${sanitizeFileName(tituloDocumento || 'documento')}.md`;
        
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        
        alert('Documento exportado com sucesso!');
    } catch (e) {
        console.error('Erro ao exportar documento:', e);
        alert('Não foi possível exportar o documento.');
    }
};

const exportarDocumentoPDF = async (documentoId, tituloDocumento) => {
    try {
        const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        if (!docSnap.exists()) {
            alert('Documento não encontrado.');
            return;
        }
        
        const documento = docSnap.data();
        const md = documento.conteudo || '';
        const html = window.marked ? window.marked.parse(md) : md.replace(/\n/g, '<br/>');
        const title = tituloDocumento || 'Documento';
        
        const w = window.open('', '_blank');
        w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
            <style>body{font-family: Arial, sans-serif; padding: 24px; max-width: 800px; margin: 0 auto;} h1,h2,h3{color:#1f2937} h1{font-size:2em;margin-bottom:0.5em} h2{font-size:1.5em;margin-top:1em;margin-bottom:0.5em} h3{font-size:1.2em;margin-top:0.8em;margin-bottom:0.4em} p{margin:0.5em 0} code{background:#f3f4f6;padding:2px 6px;border-radius:3px;font-family:monospace} pre{background:#f3f4f6;padding:12px;border-radius:5px;overflow-x:auto} blockquote{border-left:4px solid #3b82f6;padding-left:16px;margin-left:0;color:#6b7280}</style>
        </head><body><h1>${escapeHtml(title)}</h1>${html}</body></html>`);
        w.document.close();
        w.focus();
        
        setTimeout(() => {
            w.print();
        }, 500);
    } catch (e) {
        console.error('Erro ao exportar PDF:', e);
        alert('Não foi possível exportar o PDF.');
    }
};

const removerDocumentoDaBiblioteca = async (documentoId, bibliotecaId) => {
    if (!confirm('Tem certeza que deseja remover este documento da biblioteca? O documento será excluído permanentemente.')) {
        return;
    }
    
    try {
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        if (!biblioteca) return;
        
        const novosDocumentos = (biblioteca.documentos || []).filter(id => id !== documentoId);
        
        await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId), {
            documentos: novosDocumentos,
            atualizadoEm: Timestamp.now()
        });
        
        // Remove o documento do Firestore
        await deleteDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        
        renderizarDocumentosBiblioteca(bibliotecaId);
        alert('Documento removido da biblioteca!');
    } catch (e) {
        console.error('Erro ao remover documento da biblioteca:', e);
        alert('Não foi possível remover o documento.');
    }
};

// ===============================
// Exportação de Cenários por Tarefa (ZIP com PDF + Evidências)
// ===============================
const exportarTarefa = async (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return;
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        alert('Esta tarefa não possui cenários para exportar.');
        return;
    }

    try {
        // Gera nome do arquivo ZIP (sem extensão para usar como nome da pasta)
        const zipFileName = `${sanitizeFileName(sprint.nome)}-${sanitizeFileName(tarefa.titulo)}-${tarefa.id}`;
        
        // Cria arquivo ZIP
        const zip = new JSZip();
        const folder = zip.folder(zipFileName);

        // 1. Gera PDF com todos os cenários
        if (window.jspdf && window.jspdf.jsPDF) {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            let yPos = 20;
            const pageWidth = doc.internal.pageSize.width;
            const pageHeight = doc.internal.pageSize.height;
            const margin = 14;
            const contentWidth = pageWidth - (margin * 2);

            // Cores do tema (em RGB para jsPDF)
            const colors = {
                primary: [79, 70, 229],      // Indigo
                primaryLight: [99, 102, 241], // Indigo mais claro
                success: [34, 197, 94],      // Verde
                danger: [239, 68, 68],       // Vermelho
                warning: [234, 179, 8],      // Amarelo
                gray: [107, 114, 128],       // Cinza
                lightGray: [243, 244, 246],  // Cinza claro
                dark: [31, 41, 55]           // Escuro
            };

            // Cabeçalho estilizado
            doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
            doc.rect(0, 0, pageWidth, 50, 'F');
            
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.setFont(undefined, 'bold');
            doc.text('Cenários de Teste', margin, 25);
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'normal');
            doc.text(sprint.nome, margin, 35);
            doc.text(tarefa.titulo, margin, 42);
            
            doc.setTextColor(0, 0, 0);
            yPos = 60;

            // Informações da exportação
            doc.setFontSize(9);
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(`Exportado em: ${new Date().toLocaleString('pt-BR')}`, margin, yPos);
            yPos += 12;

            // Lista de cenários
            tarefa.cenarios.forEach((c, idx) => {
                // Verifica se precisa de nova página
                if (yPos > pageHeight - 60) {
                    doc.addPage();
                    yPos = 20;
                }

                // Calcula altura estimada do conteúdo (define fonte para cálculos precisos)
                doc.setFontSize(9);
                let estimatedHeight = 25; // Base: título, ID, status
                
                if (c.funcionalidade) {
                    const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                    estimatedHeight += 10 + (funcText.length * 4.5);
                } else {
                    estimatedHeight += 10;
                }
                
                if (c.passos) {
                    const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                    estimatedHeight += 8 + (passos.length * 4.5);
                }
                
                if (c.resultadoEsperado) {
                    const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                    estimatedHeight += 8 + (resultado.length * 4.5);
                }
                
                if (c.gherkin) {
                    doc.setFontSize(8); // Gherkin usa fonte menor
                    const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                    estimatedHeight += 8 + (gherkinText.length * 4.5) + 3;
                    doc.setFontSize(9); // Restaura fonte
                }
                
                if (c.observacao) estimatedHeight += 8;

                const startY = yPos - 10;

                // Linha lateral colorida (sempre visível)
                doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
                doc.rect(margin - 2, startY, 4, estimatedHeight, 'F');

                // Borda superior e inferior sutis
                doc.setDrawColor(colors.lightGray[0], colors.lightGray[1], colors.lightGray[2]);
                doc.setLineWidth(0.5);
                doc.line(margin - 2, startY, pageWidth - margin + 2, startY);
                doc.line(margin - 2, startY + estimatedHeight, pageWidth - margin + 2, startY + estimatedHeight);

                let currentY = yPos;

                // Título do cenário
                doc.setFontSize(13);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
                doc.text(`${idx + 1}. ${c.titulo}`, margin + 8, currentY);
                currentY += 7;

                // ID
                doc.setFontSize(8);
                doc.setFont(undefined, 'normal');
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                doc.text(`ID: ${c.id}`, margin + 8, currentY);
                currentY += 6;

                // Funcionalidade
                doc.setFontSize(9);
                doc.setTextColor(0, 0, 0);
                doc.setFont(undefined, 'bold');
                doc.text('Funcionalidade:', margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                currentY += 5;
                
                if (c.funcionalidade) {
                    const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(funcText, margin + 12, currentY);
                    currentY += funcText.length * 4.5;
                } else {
                    doc.setFontSize(9);
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text('N/A', margin + 12, currentY);
                    doc.setTextColor(0, 0, 0);
                    currentY += 4.5;
                }

                // Passos
                if (c.passos) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.text('Passos para Execução:', margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(passos, margin + 12, currentY);
                    currentY += passos.length * 4.5;
                }

                // Resultado Esperado
                if (c.resultadoEsperado) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(colors.success[0], colors.success[1], colors.success[2]);
                    doc.text('Resultado Esperado:', margin + 8, currentY);
                    doc.setTextColor(0, 0, 0);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(resultado, margin + 12, currentY);
                    currentY += resultado.length * 4.5;
                }

                // Gherkin (com formatação especial)
                if (c.gherkin) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.text('Gherkin:', margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    
                    // Fundo para código Gherkin
                    const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                    const gherkinHeight = gherkinText.length * 4.5 + 3;
                    doc.setFillColor(248, 250, 252);
                    doc.setDrawColor(226, 232, 240);
                    doc.roundedRect(margin + 10, currentY - 3, contentWidth - 20, gherkinHeight, 1, 1, 'FD');
                    
                    doc.setFontSize(8);
                    doc.setTextColor(75, 85, 99);
                    doc.text(gherkinText, margin + 14, currentY);
                    doc.setTextColor(0, 0, 0);
                    currentY += gherkinHeight + 2;
                }

                // Observação
                if (c.observacao) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'italic');
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text(`Observação: ${c.observacao}`, margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    doc.setTextColor(0, 0, 0);
                    currentY += 5;
                }

                yPos = currentY + 10;
            });

            const pdfBlob = doc.output('blob');
            const pdfFileName = `Cenario-Teste-${sanitizeFileName(tarefa.titulo)}.pdf`;
            folder.file(pdfFileName, pdfBlob);
        }

        // 2. Adiciona evidências ao ZIP
        const evidenciasFolder = folder.folder('evidencias');
        tarefa.cenarios.forEach((c, idx) => {
            if (c.evidencia) {
                const isVideo = c.evidencia.startsWith('data:video/');
                const ext = isVideo ? 'mp4' : (c.evidencia.includes('jpeg') || c.evidencia.includes('jpg') ? 'jpg' : 'png');
                const blob = dataURLtoBlob(c.evidencia);
                evidenciasFolder.file(`evidencia-${c.id}-${idx + 1}.${ext}`, blob);
            }
        });

        // 3. Adiciona JSON com dados completos
        const dadosExport = {
            sprint: { id: sprint.id, nome: sprint.nome },
            tarefa: { id: tarefa.id, titulo: tarefa.titulo },
            cenarios: tarefa.cenarios.map(c => ({
                id: c.id,
                funcionalidade: c.funcionalidade || '',
                titulo: c.titulo || '',
                passos: c.passos || '',
                resultadoEsperado: c.resultadoEsperado || '',
                gherkin: c.gherkin || '',
                status: c.status || 'Pendente',
                observacao: c.observacao || '',
                temEvidencia: !!c.evidencia
            })),
            exportadoEm: new Date().toISOString(),
            exportadoPor: currentUser ? currentUser.email : 'Desconhecido'
        };
        const json = JSON.stringify(dadosExport, null, 2);
        folder.file('dados-completos.json', json);

        // 4. Gera e faz download do ZIP
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${zipFileName}.zip`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Erro ao exportar tarefa:', error);
        alert('Erro ao gerar arquivo de exportação. Verifique o console.');
    }
};

const dataURLtoBlob = (dataURL) => {
    const arr = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
};

// =================================================================
// 5. EVENT LISTENERS
// =================================================================

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. INICIALIZAÇÃO: subscribeToSprints será chamado após autenticação em onAuthStateChanged
    // Não chama aqui para evitar problemas de timing com currentUserProfile

    // 2. Evento: Adicionar Sprint → abre modal
    document.getElementById('btn-adicionar-sprint').addEventListener('click', abrirModalSprint);

    // 3. Evento: Adicionar Tarefa → abre modal
    document.getElementById('btn-adicionar-tarefa').addEventListener('click', abrirModalTarefa);

    // 4. Evento: Excluir Sprint (Chama a função assíncrona)
    document.getElementById('btn-excluir-sprint').addEventListener('click', () => excluirSprint(sprintSelecionadaId));

    // 5. Evento: Excluir Tarefa (Chama a função assíncrona)
    document.getElementById('btn-excluir-tarefa').addEventListener('click', () => excluirTarefa(sprintSelecionadaId, tarefaSelecionadaId));
    
    // 6. Evento: Novo Cenário (abre o modal)
    document.getElementById('btn-novo-cenario').addEventListener('click', () => abrirModalCenario(null));
    
    // 7. Evento: Excluir Cenário (no Modal)
    document.getElementById('btn-excluir-cenario').addEventListener('click', (e) => {
        excluirCenario(e.currentTarget.dataset.cenarioId);
    });

    // 8. Evento: Fechar Painel Cenários
    document.getElementById('btn-fechar-cenarios').addEventListener('click', fecharPainelCenarios);

    // 9. Evento: Carregar Evidência (Simulação de Base64)
    document.getElementById('cenario-evidencia-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64Data = event.target.result;
            document.getElementById('cenario-evidencia-data').value = base64Data;
            const previewDiv = document.getElementById('preview-evidencia');
            const imgEl = document.getElementById('img-evidencia');
            const videoEl = document.getElementById('video-evidencia');
            
            // Verifica se é vídeo ou imagem
            if (file.type.startsWith('video/')) {
                imgEl.classList.add('hidden');
                videoEl.src = base64Data;
                videoEl.classList.remove('hidden');
            } else {
                videoEl.classList.add('hidden');
                imgEl.src = base64Data;
                imgEl.classList.remove('hidden');
            }
            previewDiv.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    });

    // 10. Evento: Salvar Cenário (Submissão do Formulário) - Chama a função assíncrona
    document.getElementById('form-cenario').addEventListener('submit', async (e) => {
        e.preventDefault();

        const idValue = document.getElementById('cenario-id').value.trim();
        const dadosCenario = {
            id: idValue || null, // Normaliza string vazia para null
            funcionalidade: document.getElementById('cenario-funcionalidade').value.trim(),
            titulo: document.getElementById('cenario-titulo').value.trim(),
            passos: document.getElementById('cenario-passos').value.trim(),
            resultadoEsperado: document.getElementById('cenario-resultado').value.trim(),
            gherkin: document.getElementById('cenario-gherkin').value.trim(),
            status: document.getElementById('cenario-status').value,
            observacao: document.getElementById('cenario-observacao').value.trim(),
            evidencia: document.getElementById('cenario-evidencia-data').value
        };

        if (!dadosCenario.funcionalidade || !dadosCenario.titulo) {
            alert('Os campos Funcionalidade/Componente e Título são obrigatórios.');
            return;
        }

        if (sprintSelecionadaId && tarefaSelecionadaId) {
            try {
                await salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, dadosCenario);
                fecharModalCenario();
            } catch (e) {
                console.error('Erro ao salvar:', e);
                alert('Erro ao salvar o cenário. Verifique a console para mais detalhes.');
            }
        } else {
            alert('Erro: Nenhuma Sprint ou Tarefa selecionada.');
        }
    });
    
    // 11. Evento: Cancelar Modal Cenário
    document.getElementById('btn-cancelar-cenario').addEventListener('click', fecharModalCenario);

    // =================================================================
    // EVENTOS DA NOVA VIEW DE CENÁRIO
    // =================================================================
    
    // 12. Evento: Voltar para Cenários (View)
    document.getElementById('btn-voltar-cenarios').addEventListener('click', () => {
        fecharViewCenario(); // Pede confirmação se houver mudanças
    });
    
    // 13. Evento: Cancelar Cenário (View)
    document.getElementById('btn-cancelar-cenario-view').addEventListener('click', () => {
        fecharViewCenario(); // Pede confirmação se houver mudanças
    });
    
    // 14. Evento: Excluir Cenário (View)
    document.getElementById('btn-excluir-cenario-view').addEventListener('click', (e) => {
        const cenarioId = e.currentTarget.dataset.cenarioId;
        if (cenarioId && confirm('Tem certeza que deseja excluir este cenário?')) {
            excluirCenario(cenarioId);
            // Excluiu, fecha sem pedir confirmação de mudanças
            fecharViewCenario(true);
        }
    });
    
    // 15. Evento: Upload de Evidência (View)
    document.getElementById('cenario-evidencia-file-view').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64Data = event.target.result;
            document.getElementById('cenario-evidencia-data-view').value = base64Data;
            const previewDiv = document.getElementById('preview-evidencia-view');
            const imgEl = document.getElementById('img-evidencia-view');
            const videoEl = document.getElementById('video-evidencia-view');
            
            // Verifica se é vídeo ou imagem
            if (file.type.startsWith('video/')) {
                imgEl.classList.add('hidden');
                videoEl.src = base64Data;
                videoEl.classList.remove('hidden');
            } else {
                videoEl.classList.add('hidden');
                imgEl.src = base64Data;
                imgEl.classList.remove('hidden');
            }
            previewDiv.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    });
    
    // 16. Evento: Remover Evidência (View)
    document.getElementById('btn-remover-evidencia').addEventListener('click', () => {
        document.getElementById('cenario-evidencia-data-view').value = '';
        document.getElementById('cenario-evidencia-file-view').value = '';
        document.getElementById('preview-evidencia-view').classList.add('hidden');
        document.getElementById('img-evidencia-view').src = '';
        document.getElementById('img-evidencia-view').classList.add('hidden');
        document.getElementById('video-evidencia-view').src = '';
        document.getElementById('video-evidencia-view').classList.add('hidden');
    });
    
    // 17. Evento: Salvar Cenário (View) - Submissão do Formulário
    document.getElementById('form-cenario-view').addEventListener('submit', async (e) => {
        e.preventDefault();

        const idValue = document.getElementById('cenario-id-view').value.trim();
        const dadosCenario = {
            id: idValue || null, // Normaliza string vazia para null
            funcionalidade: document.getElementById('cenario-funcionalidade-view').value.trim(),
            titulo: document.getElementById('cenario-titulo-view').value.trim(),
            passos: document.getElementById('cenario-passos-view').value.trim(),
            resultadoEsperado: document.getElementById('cenario-resultado-view').value.trim(),
            gherkin: document.getElementById('cenario-gherkin-view').value.trim(),
            status: document.getElementById('cenario-status-view').value,
            observacao: document.getElementById('cenario-observacao-view').value.trim(),
            evidencia: document.getElementById('cenario-evidencia-data-view').value
        };

        if (!dadosCenario.funcionalidade || !dadosCenario.titulo) {
            alert('Os campos Funcionalidade/Componente e Título são obrigatórios.');
            return;
        }

        if (sprintSelecionadaId && tarefaSelecionadaId) {
            try {
                await salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, dadosCenario);
                // Salva com sucesso, fecha sem pedir confirmação
                fecharViewCenario(true);
            } catch (e) {
                console.error('Erro ao salvar:', e);
                alert('Erro ao salvar o cenário. Verifique a console para mais detalhes.');
            }
        } else {
            alert('Erro: Nenhuma Sprint ou Tarefa selecionada.');
        }
    });

    // 18. Evento: Submit Nova Sprint
    document.getElementById('form-sprint').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nome = document.getElementById('sprint-nome').value.trim();
        if (!nome) return;
        await adicionarSprint(nome, false);
        fecharModalSprint();
    });

    // 13. Evento: Cancelar Nova Sprint
    document.getElementById('btn-cancelar-sprint').addEventListener('click', fecharModalSprint);

    // 14. Evento: Submit Nova Tarefa
    document.getElementById('form-tarefa').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!sprintSelecionadaId) {
            alert('Selecione uma Sprint antes de adicionar uma Tarefa.');
            return;
        }
        const titulo = document.getElementById('tarefa-titulo').value.trim();
        if (!titulo) return;
        adicionarTarefa(sprintSelecionadaId, titulo);
        fecharModalTarefa();
    });

    // 15. Evento: Cancelar Nova Tarefa
    document.getElementById('btn-cancelar-tarefa').addEventListener('click', fecharModalTarefa);

    // 16. Navegação App / Dashboard / Documentos
    document.getElementById('btn-open-dashboard').addEventListener('click', () => mostrarView('dashboard'));
    document.getElementById('btn-open-app').addEventListener('click', () => mostrarView('app'));
    document.getElementById('btn-open-documentos').addEventListener('click', () => mostrarView('documentos'));

    // 18. View Documentos - Abas
    document.getElementById('documentos-tab-sprint').addEventListener('click', () => alternarAbaDocumentos('sprint'));
    document.getElementById('documentos-tab-independente').addEventListener('click', () => alternarAbaDocumentos('independente'));
    document.getElementById('documentos-tab-biblioteca').addEventListener('click', () => alternarAbaDocumentos('biblioteca'));

    // 19. View Documentos - Seletor de Sprint
    document.getElementById('documentos-sprint-select').addEventListener('change', (e) => {
        const sprintId = e.target.value;
        const editorWrapper = document.getElementById('documentos-editor-wrapper');
        const botoesAcoes = document.getElementById('documentos-botoes-acoes');
        
        if (sprintId) {
            carregarDocumentosSprint(sprintId);
        } else {
            documentosSprintIdSelecionada = null;
            
            // Oculta o editor e botões
            if (editorWrapper) editorWrapper.classList.add('hidden');
            if (botoesAcoes) botoesAcoes.classList.add('hidden');
            
            // Limpa o container e destrói o editor
            const container = document.getElementById('documentos-md-editor-container');
            if (container) {
                container.innerHTML = '';
                if (releaseEditor) {
                    releaseEditor.destroy();
                    releaseEditor = null;
                }
            }
        }
    });

    // 20. View Documentos - Botões de ação Sprint
    document.getElementById('documentos-btn-salvar').addEventListener('click', salvarReleaseNotes);
    document.getElementById('documentos-btn-export-md').addEventListener('click', (e) => { e.preventDefault(); exportarMarkdown(); });
    document.getElementById('documentos-btn-export-pdf').addEventListener('click', (e) => { e.preventDefault(); exportarPDF(); });

    // 21. View Documentos - Documentos Independentes
    document.getElementById('documentos-btn-novo-independente').addEventListener('click', () => abrirModalDocumento(null));
    document.getElementById('documentos-busca-independente').addEventListener('input', renderizarListaDocumentosIndependentes);
    document.getElementById('form-documento-independente').addEventListener('submit', async (e) => {
        e.preventDefault();
        await salvarDocumento();
    });
    document.getElementById('documento-btn-cancelar').addEventListener('click', fecharModalDocumento);

    // 22. View Documentos - Bibliotecas
    document.getElementById('documentos-btn-nova-biblioteca').addEventListener('click', () => abrirModalBiblioteca(null));
    document.getElementById('documentos-busca-biblioteca').addEventListener('input', renderizarListaBibliotecas);
    document.getElementById('form-biblioteca').addEventListener('submit', async (e) => {
        e.preventDefault();
        await salvarBiblioteca();
    });
    document.getElementById('biblioteca-btn-cancelar').addEventListener('click', fecharModalBiblioteca);
    document.getElementById('biblioteca-btn-fechar-gerenciar').addEventListener('click', fecharModalGerenciarBiblioteca);
    document.getElementById('biblioteca-btn-adicionar-documento').addEventListener('click', adicionarDocumentoNaBiblioteca);

    // 20. Auth UI
    document.getElementById('form-login').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;
        const remember = document.getElementById('login-remember').checked;
        const btnLogin = document.getElementById('btn-login');
        const btnSignup = document.getElementById('btn-signup');
        const errBox = document.getElementById('login-error');
        errBox.classList.add('hidden');
        btnLogin.disabled = true; btnSignup.disabled = true;
        btnLogin.textContent = 'Entrando...';
        try {
            await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
            await signInWithEmailAndPassword(auth, email, pw);
        } catch (e) {
            console.error(e);
            errBox.textContent = 'Falha no login. Verifique suas credenciais.';
            errBox.classList.remove('hidden');
        }
        btnLogin.disabled = false; btnSignup.disabled = false;
        btnLogin.textContent = 'Entrar';
    });
    document.getElementById('btn-signup').addEventListener('click', async () => {
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;
        const errBox = document.getElementById('login-error');
        const btnSignup = document.getElementById('btn-signup');
        btnSignup.disabled = true; btnSignup.textContent = 'Criando...';
        try {
            const cred = await createUserWithEmailAndPassword(auth, email, pw);
            await ensureUserProfile(cred.user);
        } catch (e) {
            console.error(e);
            errBox.textContent = 'Falha ao criar conta.';
            errBox.classList.remove('hidden');
        }
        btnSignup.disabled = false; btnSignup.textContent = 'Criar conta';
    });
    document.getElementById('btn-google').addEventListener('click', async () => {
        const errBox = document.getElementById('login-error');
        try {
            const provider = new GoogleAuthProvider();
            const cred = await signInWithPopup(auth, provider);
            await ensureUserProfile(cred.user);
        } catch (e) {
            console.error(e);
            errBox.textContent = 'Falha no login com Google.';
            errBox.classList.remove('hidden');
        }
    });
    document.getElementById('btn-logout').addEventListener('click', async () => {
        try { await signOut(auth); } catch (e) { console.error(e); }
    });

    // 21. Settings modal
    document.getElementById('btn-open-settings').addEventListener('click', () => {
        if (!currentUserProfile) { alert('Faça login.'); return; }
        document.getElementById('settings-team-id').value = currentUserProfile.teamId || '';
        document.getElementById('modal-settings').classList.remove('hidden');
    });
    document.getElementById('btn-cancelar-settings').addEventListener('click', () => {
        document.getElementById('modal-settings').classList.add('hidden');
    });
    document.getElementById('btn-salvar-settings').addEventListener('click', async () => {
        if (!currentUser) return;
        const teamId = document.getElementById('settings-team-id').value.trim() || null;
        try {
            await setDoc(doc(db, USERS_COLLECTION, currentUser.uid), {
                ...currentUserProfile,
                teamId
            }, { merge: true });
            await loadCurrentUserProfile();
            document.getElementById('modal-settings').classList.add('hidden');
            // Reaplica filtro
            renderizarUI();
            if (!document.getElementById('view-dashboard').classList.contains('hidden')) {
                renderizarDashboard();
            }
        } catch (e) {
            console.error(e);
            alert('Não foi possível salvar as configurações.');
        }
    });

    // 22. Toggle mostrar senha
    document.getElementById('btn-toggle-password').addEventListener('click', () => {
        const input = document.getElementById('login-password');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        document.getElementById('btn-toggle-password').textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
});