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
    fetchSignInMethodsForEmail,
    linkWithCredential,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateEmail,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    confirmPasswordReset,
    verifyPasswordResetCode
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const SPRINT_COLLECTION = 'sprints'; // Nome da coleção principal no Firestore
const USERS_COLLECTION = 'users';
const TEAMS_COLLECTION = 'teams';
const LOGS_COLLECTION = 'logs'; // Logs de exclusões
const TIPTAP_DOCUMENTS_COLLECTION = 'tiptap-documents'; // Documentos do editor TipTap
const TIPTAP_FOLDERS_COLLECTION = 'tiptap-folders'; // Pastas para organizar documentos TipTap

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
let tiptapEditor = null; // Instância do editor TipTap
let tiptapDocumentId = null; // ID do documento sendo editado no TipTap
let tiptapDocumentsList = []; // Lista de documentos TipTap do usuário
let unsubscribeTipTapDocuments = null; // Unsubscribe listener da biblioteca
let tiptapFoldersList = []; // Lista de pastas TipTap do usuário
let unsubscribeTipTapFolders = null; // Unsubscribe listener de pastas
let pastaAtualId = null; // ID da pasta atual sendo visualizada (null = raiz)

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

        // Só adicionar barra se a porcentagem for maior que 0
        if (percent > 0) {
            const bar = document.createElement('div');
            bar.className = `${map.color} h-full transition-all duration-500 ease-out flex items-center justify-center text-xs text-white font-bold`;
            bar.style.width = `${percent}%`;
            bar.style.minWidth = '0';
            bar.style.flexShrink = '0';
            
            if (percent > 5) { bar.textContent = `${count}`; }

            graficoDiv.appendChild(bar);
        }
        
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
            <div class="flex items-center gap-2 pt-4 border-t border-gray-100">
                <button class="px-3 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 text-xs font-medium shadow-md hover:shadow-lg transition-all flex items-center justify-center" data-export-azure-tarefa-id="${tarefa.id}" title="Exportar para Azure DevOps">
                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    Azure
                </button>
                <button class="px-3 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 text-xs font-medium shadow-md hover:shadow-lg transition-all flex items-center justify-center" data-export-tarefa-id="${tarefa.id}" title="Exportar Cenários">
                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Exportar
                </button>
            </div>
        `;
        card.addEventListener('click', () => selecionarTarefa(tarefa.id, tarefa.titulo));
        card.querySelector('[data-export-tarefa-id]').addEventListener('click', (e) => {
            e.stopPropagation();
            exportarTarefa(sprintSelecionadaId, tarefa.id);
        });
        const btnAzure = card.querySelector('[data-export-azure-tarefa-id]');
        if (btnAzure) {
            btnAzure.addEventListener('click', (e) => {
                e.stopPropagation();
                exportarCenariosParaAzureDevOps(sprintSelecionadaId, tarefa.id);
            });
        }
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
            <div class="flex items-center space-x-4 mb-3">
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
            ${cenTotal > 0 ? `
            <div class="mt-3 pt-3 border-t border-gray-200">
                <button class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-all shadow-sm hover:shadow-md" data-export-azure-sprint-id="${s.id}" title="Exportar todos os cenários para Azure DevOps">
                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    Exportar para Azure DevOps
                </button>
            </div>
            ` : ''}
        `;
        const btnAzureSprint = card.querySelector('[data-export-azure-sprint-id]');
        if (btnAzureSprint) {
            btnAzureSprint.addEventListener('click', (e) => {
                e.stopPropagation();
                exportarTodosCenariosSprint(s.id);
            });
        }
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

// ===============================
// Editor TipTap - Funções
// ===============================

// Comandos da toolbar do TipTap
const tiptapCommands = [
    {
        label: 'H1',
        command: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        isActive: (editor) => editor.isActive('heading', { level: 1 })
    },
    {
        label: 'H2',
        command: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        isActive: (editor) => editor.isActive('heading', { level: 2 })
    },
    {
        label: 'P',
        command: (editor) => editor.chain().focus().setParagraph().run(),
        isActive: (editor) => editor.isActive('paragraph')
    },
    {
        label: 'B',
        command: (editor) => editor.chain().focus().toggleBold().run(),
        isActive: (editor) => editor.isActive('bold'),
        tailwindClass: 'font-bold'
    },
    {
        label: 'I',
        command: (editor) => editor.chain().focus().toggleItalic().run(),
        isActive: (editor) => editor.isActive('italic'),
        tailwindClass: 'italic'
    },
    {
        label: 'S',
        command: (editor) => editor.chain().focus().toggleStrike().run(),
        isActive: (editor) => editor.isActive('strike'),
        tailwindClass: 'line-through'
    },
    {
        label: 'UL',
        command: (editor) => editor.chain().focus().toggleBulletList().run(),
        isActive: (editor) => editor.isActive('bulletList')
    },
    {
        label: 'OL',
        command: (editor) => editor.chain().focus().toggleOrderedList().run(),
        isActive: (editor) => editor.isActive('orderedList')
    },
    {
        label: 'Quote',
        command: (editor) => editor.chain().focus().toggleBlockquote().run(),
        isActive: (editor) => editor.isActive('blockquote')
    },
    {
        label: 'Code',
        command: (editor) => editor.chain().focus().toggleCodeBlock().run(),
        isActive: (editor) => editor.isActive('codeBlock')
    },
    {
        label: 'Clear',
        command: (editor) => editor.chain().focus().clearNodes().unsetAllMarks().run(),
        isActive: () => false
    }
];

// Cria botão na toolbar do TipTap
function createToolbarButton(command, editorInstance) {
    const button = document.createElement('button');
    button.textContent = command.label;
    button.className = `p-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-indigo-100 transition duration-150 ${command.tailwindClass || ''}`;
    
    button.addEventListener('click', (e) => {
        e.preventDefault();
        command.command(editorInstance);
    });

    const updateState = () => {
        if (command.isActive(editorInstance)) {
            button.classList.add('is-active');
        } else {
            button.classList.remove('is-active');
        }
    };
    
    updateState();
    editorInstance.on('update', updateState);
    editorInstance.on('selectionUpdate', updateState);

    return button;
}

// Inicializa o editor TipTap
function initializeTipTapEditor(documentId = null, title = 'Novo Documento TipTap', content = null) {
    if (!window.TipTap || !window.TipTap.Editor || !window.TipTap.StarterKit) {
        console.error('TipTap não está disponível. Aguarde o carregamento.');
        alert('Editor TipTap não está disponível. Por favor, recarregue a página.');
        return;
    }

    const container = document.getElementById('editor-container');
    const toolbar = document.getElementById('editor-toolbar');
    const titleInput = document.getElementById('document-title-input');
    
    if (!container || !toolbar || !titleInput) {
        console.error('Elementos do editor não encontrados');
        return;
    }

    // Destrói editor anterior se existir
    if (tiptapEditor) {
        tiptapEditor.destroy();
        tiptapEditor = null;
    }

    // Limpa toolbar
    toolbar.innerHTML = '';

    // Define título
    titleInput.value = title;
    tiptapDocumentId = documentId;

    // Conteúdo inicial
    const initialContent = content || `
        <h1>Bem-vindo ao Editor Avançado!</h1>
        <p>Este editor utiliza <strong>TipTap</strong> e <em>Tailwind CSS</em> para oferecer uma experiência de edição de texto rico.</p>
        <h2>Recursos</h2>
        <ul>
            <li>Tipografia rica (H1, H2, Parágrafo)</li>
            <li>Formatação de texto (Negrito, Itálico, Riscado)</li>
            <li>Listas Ordenadas e Não-Ordenadas</li>
            <li>Citações e Blocos de Código</li>
        </ul>
        <blockquote>
            Use os botões na barra de ferramentas para aplicar diferentes estilos. O layout é totalmente responsivo graças ao Tailwind CSS!
        </blockquote>
        <pre><code>// Exemplo de Bloco de Código
function saveDocument() {
    console.log('Documento Salvo!');
}</code></pre>
        <p>Foque no editor para começar a digitar.</p>
    `;

    // Inicializa editor
    const { Editor } = window.TipTap;
    const { StarterKit } = window.TipTap;
    const { Blockquote } = window.TipTap;
    const { CodeBlock } = window.TipTap;

    tiptapEditor = new Editor({
        element: container,
        extensions: [
            StarterKit.configure({
                bulletList: { keepMarks: true, keepAttributes: false },
                orderedList: { keepMarks: true, keepAttributes: false },
                blockquote: false,
                codeBlock: false,
            }),
            Blockquote,
            CodeBlock,
        ],
        content: initialContent,
        onUpdate: ({ editor }) => {
            // Auto-save pode ser implementado aqui
        }
    });

    // Cria e adiciona botões na toolbar
    tiptapCommands.forEach(cmd => {
        const button = createToolbarButton(cmd, tiptapEditor);
        toolbar.appendChild(button);
    });
}

// Salva documento no Firestore
async function salvarTipTapDocumento() {
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para salvar documentos.');
        return;
    }

    if (!tiptapEditor) {
        alert('Editor não está inicializado.');
        return;
    }

    const titleInput = document.getElementById('document-title-input');
    const title = titleInput ? titleInput.value.trim() || "Sem Título" : "Sem Título";
    const jsonContent = tiptapEditor.getJSON();
    const htmlContent = tiptapEditor.getHTML();

    try {
        // Obtém pastaId do seletor (se existir)
        const pastaSelect = document.getElementById('document-pasta-select');
        const pastaId = pastaSelect && pastaSelect.value ? (pastaSelect.value === 'root' ? null : pastaSelect.value) : null;
        
        const dadosDocumento = {
            titulo: title,
            conteudoJSON: jsonContent,
            conteudoHTML: htmlContent,
            criadoPor: currentUser.uid,
            pastaId: pastaId, // null para documentos na raiz
            criadoEm: Timestamp.now(),
            atualizadoEm: Timestamp.now()
        };

        if (tiptapDocumentId) {
            // Atualiza documento existente
            const docRef = doc(db, TIPTAP_DOCUMENTS_COLLECTION, tiptapDocumentId);
            await updateDoc(docRef, {
                ...dadosDocumento,
                atualizadoEm: Timestamp.now()
            });
            alert(`Documento "${title}" atualizado com sucesso!`);
        } else {
            // Cria novo documento
            const docRef = await addDoc(collection(db, TIPTAP_DOCUMENTS_COLLECTION), dadosDocumento);
            tiptapDocumentId = docRef.id;
            alert(`Documento "${title}" salvo com sucesso!`);
        }
    } catch (error) {
        console.error('Erro ao salvar documento:', error);
        alert('Erro ao salvar documento. Tente novamente.');
    }
}

// Exporta documento atual do TipTap como PDF (mantendo formatação)
function exportarDocumentoPDF() {
    if (!tiptapEditor) {
        alert('Editor não está inicializado.');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const htmlContent = tiptapEditor.getHTML();

    const jsPDFNS = window.jspdf;
    if (!jsPDFNS || !jsPDFNS.jsPDF) {
        alert('Biblioteca jsPDF não carregada.');
        return;
    }
    
    const doc = new jsPDFNS.jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Configurações do template
    const margin = 72; // Margens maiores para visual profissional
    const headerHeight = 100;
    const footerHeight = 50;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - headerHeight - footerHeight - margin;
    let currentPage = 1;
    
    // Cores profissionais (azul/cinza)
    const primaryColor = [79, 70, 229]; // indigo-600
    const secondaryColor = [156, 163, 175]; // gray-400
    const textColor = [31, 41, 55]; // gray-800
    const lightGray = [243, 244, 246]; // gray-100
    
    // Função para desenhar header
    const drawHeader = (pageNum) => {
        // Background do header
        doc.setFillColor(...lightGray);
        doc.rect(0, 0, pageWidth, headerHeight, 'F');
        
        // Linha divisória azul
        doc.setDrawColor(...primaryColor);
        doc.setLineWidth(2);
        doc.line(margin, headerHeight - 2, pageWidth - margin, headerHeight - 2);
        
        // Título do documento
        doc.setTextColor(...primaryColor);
        doc.setFont('Helvetica', 'Bold');
        doc.setFontSize(22);
        doc.text(title, margin, 35);
        
        // Data de exportação
        const now = new Date();
        const dateStr = now.toLocaleDateString('pt-BR', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Gerado em: ${dateStr}`, pageWidth - margin, 35, { align: 'right' });
        
        // Logo/identificação (opcional - pode ser adicionado depois)
        doc.setFontSize(10);
        doc.setTextColor(...primaryColor);
        doc.text('Controle QA', margin, 60);
        
        // Resetar cores
        doc.setTextColor(0, 0, 0);
    };
    
    // Função para desenhar footer
    const drawFooter = (pageNum, total) => {
        const footerY = pageHeight - footerHeight + 20;
        
        // Linha divisória sutil
        doc.setDrawColor(...secondaryColor);
        doc.setLineWidth(0.5);
        doc.line(margin, footerY - 15, pageWidth - margin, footerY - 15);
        
        // Número da página
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Página ${pageNum} de ${total}`, pageWidth / 2, footerY, { align: 'center' });
        
        // Informação adicional
        doc.text('Sistema de Controle de Cenários de Teste', margin, footerY);
        
        // Resetar cor
        doc.setTextColor(0, 0, 0);
    };
    
    // Configurar metadados do PDF
    doc.setProperties({
        title: title,
        subject: 'Documento exportado do Controle QA',
        author: currentUser?.email || 'Usuário',
        creator: 'Controle QA - Sistema de Gestão',
        keywords: 'documento, controle, QA'
    });
    
    let yPosition = margin + headerHeight;

    // Função auxiliar para converter HTML simples para PDF
    const parseHTMLToPDF = (html) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        // Desenha header na primeira página
        drawHeader(currentPage);
        
        const processNode = (node, yStart) => {
            let y = yStart;
            const nodeType = node.nodeType;
            
            if (nodeType === 1) { // Element node
                const tagName = node.tagName.toLowerCase();
                const textContent = node.textContent?.trim() || '';
                
                if (!textContent) return y;
                
                // Verifica se precisa de nova página (reservando espaço para footer)
                if (y > pageHeight - footerHeight - 40) {
                    drawFooter(currentPage, currentPage);
                    doc.addPage();
                    currentPage++;
                    drawHeader(currentPage);
                    y = margin + headerHeight;
                }
                
                doc.setFont('Helvetica', 'Normal');
                doc.setTextColor(...textColor);
                
                if (tagName === 'h1') {
                    // Espaçamento antes do título
                    y += 15;
                    doc.setFontSize(20);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 26;
                    // Linha sutil abaixo do título
                    doc.setDrawColor(...secondaryColor);
                    doc.setLineWidth(0.5);
                    doc.line(margin, y - 8, pageWidth - margin, y - 8);
                    y += 8;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h2') {
                    y += 12;
                    doc.setFontSize(18);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 22;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h3') {
                    y += 10;
                    doc.setFontSize(16);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 20;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'p') {
                    y += 6; // Espaçamento antes do parágrafo
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    
                    // Processa formatação dentro do parágrafo
                    const processTextNode = (textNode) => {
                        let currentY = y;
                        let isBold = false;
                        let isItalic = false;
                        let currentText = '';
                        
                        const traverse = (el) => {
                            if (el.nodeType === 3) { // Text node
                                currentText += el.textContent;
                            } else if (el.nodeType === 1) {
                                if (el.tagName === 'STRONG' || el.tagName === 'B') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasBold = isBold;
                                    isBold = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isBold = wasBold;
                                } else if (el.tagName === 'EM' || el.tagName === 'I') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isItalic ? 'Italic' : (isBold ? 'Bold' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasItalic = isItalic;
                                    isItalic = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isItalic = wasItalic;
                                } else {
                                    Array.from(el.childNodes).forEach(traverse);
                                }
                            }
                        };
                        
                        Array.from(textNode.childNodes).forEach(traverse);
                        if (currentText.trim()) {
                            doc.setFont('Helvetica', (isBold && isItalic) ? 'BoldItalic' : (isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal')));
                            doc.setFontSize(11);
                            const lines = doc.splitTextToSize(currentText, usableWidth);
                            doc.text(lines, margin, currentY);
                            currentY += lines.length * 15;
                        }
                        
                        return currentY;
                    };
                    
                    y = processTextNode(node);
                    y += 10; // Espaçamento após parágrafo
                } else if (tagName === 'ul' || tagName === 'ol') {
                    y += 8; // Espaçamento antes da lista
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    const items = node.querySelectorAll('li');
                    items.forEach((item, index) => {
                        if (y > pageHeight - footerHeight - 30) {
                            drawFooter(currentPage, currentPage);
                            doc.addPage();
                            currentPage++;
                            drawHeader(currentPage);
                            y = margin + headerHeight;
                        }
                        const marker = tagName === 'ul' ? '•' : `${index + 1}.`;
                        const itemText = item.textContent.trim();
                        const lines = doc.splitTextToSize(itemText, usableWidth - 25);
                        doc.setTextColor(...primaryColor);
                        doc.text(`${marker}`, margin + 15, y);
                        doc.setTextColor(...textColor);
                        doc.text(lines, margin + 35, y);
                        y += lines.length * 15;
                    });
                    y += 8; // Espaçamento após lista
                } else if (tagName === 'blockquote') {
                    y += 10;
                    // Linha lateral colorida
                    doc.setDrawColor(...primaryColor);
                    doc.setLineWidth(3);
                    doc.line(margin + 10, y - 12, margin + 10, y + 50);
                    
                    // Background sutil para citação
                    doc.setFillColor(...lightGray);
                    const quoteLines = doc.splitTextToSize(textContent, usableWidth - 35);
                    const quoteHeight = quoteLines.length * 16 + 20;
                    doc.rect(margin + 10, y - 12, usableWidth - 20, quoteHeight, 'F');
                    
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Italic');
                    doc.setTextColor(75, 85, 99); // gray-600
                    doc.text(quoteLines, margin + 25, y);
                    y += quoteLines.length * 16;
                    y += 10;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'pre' || tagName === 'code') {
                    y += 10;
                    // Background para código
                    doc.setFillColor(31, 41, 55); // gray-800
                    const codeLines = doc.splitTextToSize(textContent, usableWidth - 10);
                    const codeHeight = codeLines.length * 13 + 15;
                    doc.rect(margin, y - 12, usableWidth, codeHeight, 'F');
                    
                    doc.setFont('Courier', 'Normal');
                    doc.setFontSize(9);
                    doc.setTextColor(243, 244, 246); // gray-100
                    const lines = doc.splitTextToSize(textContent, usableWidth - 10);
                    doc.text(lines, margin + 5, y);
                    y += lines.length * 13;
                    y += 10;
                    doc.setTextColor(...textColor);
                    doc.setFont('Helvetica', 'Normal');
                } else {
                    // Processa filhos recursivamente
                    Array.from(node.childNodes).forEach(child => {
                        y = processNode(child, y);
                    });
                }
            } else if (nodeType === 3 && node.textContent.trim()) { // Text node
                doc.setFont('Helvetica', 'Normal');
                doc.setFontSize(11);
                doc.setTextColor(...textColor);
                const lines = doc.splitTextToSize(node.textContent.trim(), usableWidth);
                doc.text(lines, margin, y);
                y += lines.length * 15;
            }
            
            return y;
        };
        
        Array.from(tempDiv.childNodes).forEach(child => {
            yPosition = processNode(child, yPosition);
        });
    };

    // Processa conteúdo HTML
    parseHTMLToPDF(htmlContent);
    
    // Desenha footer na última página
    drawFooter(currentPage, currentPage);

    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    doc.save(`${safe(title) || 'documento'}-${stamp}.pdf`);
}

// Exporta documento atual do TipTap como Azure DevOps Wiki Markdown
function exportarDocumentoAzureWiki() {
    if (!tiptapEditor) {
        alert('Editor não está inicializado.');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const jsonContent = tiptapEditor.getJSON();

    // Função para converter nó TipTap para Markdown
    const convertNodeToMarkdown = (node, level = 0) => {
        if (!node || !node.type) return '';

        const type = node.type;
        const content = node.content || [];
        let markdown = '';

        // Processa conteúdo recursivamente
        const processContent = (nodes) => {
            return nodes.map(node => convertNodeToMarkdown(node, level)).join('');
        };

        switch (type) {
            case 'heading':
                const headingLevel = node.attrs?.level || 1;
                const headingText = processContent(content);
                const hashes = '#'.repeat(headingLevel);
                return `${hashes} ${headingText}\n\n`;

            case 'paragraph':
                const paraText = processContent(content);
                if (!paraText.trim()) return '\n';
                return `${paraText}\n\n`;

            case 'text':
                let text = node.text || '';
                const marks = node.marks || [];
                
                // Aplica formatação (ordem importante)
                marks.forEach(mark => {
                    if (mark.type === 'code') {
                        text = `\`${text}\``;
                    } else if (mark.type === 'strike') {
                        text = `~~${text}~~`;
                    } else if (mark.type === 'underline') {
                        text = `<u>${text}</u>`;
                    }
                });
                
                marks.forEach(mark => {
                    if (mark.type === 'bold' || mark.type === 'strong') {
                        text = `**${text}**`;
                    } else if (mark.type === 'italic' || mark.type === 'em') {
                        text = `*${text}*`;
                    }
                });
                
                return text;

            case 'bulletList':
                const bulletItems = [];
                content.forEach(item => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        const cleanContent = itemContent.trim().replace(/\n+/g, ' ');
                        if (cleanContent) {
                            bulletItems.push(`- ${cleanContent}`);
                        }
                    }
                });
                return bulletItems.join('\n') + '\n\n';

            case 'orderedList':
                const orderedItems = [];
                content.forEach((item, index) => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        const cleanContent = itemContent.trim().replace(/\n+/g, ' ');
                        if (cleanContent) {
                            orderedItems.push(`${index + 1}. ${cleanContent}`);
                        }
                    }
                });
                return orderedItems.join('\n') + '\n\n';

            case 'listItem':
                return processContent(content);

            case 'blockquote':
                const quoteText = processContent(content);
                const quoteLines = quoteText.trim().split('\n');
                return quoteLines.map(line => `> ${line}`).join('\n') + '\n\n';

            case 'codeBlock':
                const codeText = processContent(content);
                const language = node.attrs?.language || '';
                return `\`\`\`${language}\n${codeText.trim()}\n\`\`\`\n\n`;

            case 'hardBreak':
                return '\n';

            case 'horizontalRule':
                return '---\n\n';

            default:
                // Para tipos desconhecidos, processa conteúdo recursivamente
                return processContent(content);
        }
    };

    // Constrói o Markdown
    let markdown = `# ${title}\n\n`;

    // Processa conteúdo do documento
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            markdown += convertNodeToMarkdown(node);
        });
    }

    // Cria e baixa o arquivo
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.md`;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Exporta documento atual do TipTap como DOCX (mantendo formatação)
async function exportarDocumentoDOCX() {
    if (!tiptapEditor) {
        alert('Editor não está inicializado.');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const jsonContent = tiptapEditor.getJSON();

    const docxNS = window.docx;
    if (!docxNS) {
        alert('Biblioteca DOCX não carregada.');
        return;
    }
    const { Document, Packer, Paragraph, HeadingLevel, TextRun, AlignmentType } = docxNS;

    // Função para converter nó TipTap para elemento DOCX
    const convertNodeToDocx = (node) => {
        if (!node || !node.type) return null;

        const type = node.type;
        const content = node.content || [];
        
        // Processa conteúdo recursivamente
        const processContent = (nodes) => {
            const children = [];
            nodes.forEach(node => {
                const result = convertNodeToDocx(node);
                if (result) {
                    if (Array.isArray(result)) {
                        children.push(...result);
                    } else {
                        children.push(result);
                    }
                }
            });
            return children;
        };

        switch (type) {
            case 'heading':
                const level = node.attrs?.level || 1;
                const headingLevel = level === 1 ? HeadingLevel.HEADING_1 : 
                                   level === 2 ? HeadingLevel.HEADING_2 :
                                   level === 3 ? HeadingLevel.HEADING_3 :
                                   level === 4 ? HeadingLevel.HEADING_4 :
                                   level === 5 ? HeadingLevel.HEADING_5 : HeadingLevel.HEADING_6;
                
                const headingText = processContent(content);
                return new Paragraph({
                    children: headingText.length > 0 ? headingText : [new TextRun({ text: '', bold: true })],
                    heading: headingLevel,
                });

            case 'paragraph':
                const paraText = processContent(content);
                if (paraText.length === 0) {
                    return new Paragraph({ children: [new TextRun('')] });
                }
                return new Paragraph({ children: paraText });

            case 'text':
                const marks = node.marks || [];
                const textRun = new TextRun({ text: node.text || '' });
                
                marks.forEach(mark => {
                    if (mark.type === 'bold' || mark.type === 'strong') {
                        textRun.bold = true;
                    }
                    if (mark.type === 'italic' || mark.type === 'em') {
                        textRun.italics = true;
                    }
                    if (mark.type === 'underline') {
                        textRun.underline = {};
                    }
                    if (mark.type === 'strike') {
                        textRun.strike = true;
                    }
                    if (mark.type === 'code') {
                        textRun.font = 'Courier New';
                    }
                });
                
                return textRun;

            case 'bulletList':
                const bulletItems = [];
                content.forEach(item => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        if (itemContent.length > 0) {
                            bulletItems.push(new Paragraph({
                                children: itemContent,
                                bullet: { level: 0 }
                            }));
                        }
                    }
                });
                return bulletItems;

            case 'orderedList':
                const orderedItems = [];
                content.forEach((item, index) => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        if (itemContent.length > 0) {
                            orderedItems.push(new Paragraph({
                                children: itemContent,
                                numbering: {
                                    reference: 'default-numbering',
                                    level: 0
                                }
                            }));
                        }
                    }
                });
                return orderedItems;

            case 'listItem':
                return processContent(content);

            case 'blockquote':
                const quoteContent = processContent(content);
                return new Paragraph({
                    children: quoteContent.length > 0 ? quoteContent : [new TextRun('')],
                    indent: { left: 720 }, // 0.5 inch
                });

            case 'codeBlock':
                const codeText = processContent(content).map(child => {
                    if (child instanceof TextRun) {
                        return new TextRun({ 
                            text: child.text, 
                            font: 'Courier New',
                            size: 20 // 10pt
                        });
                    }
                    return child;
                });
                return new Paragraph({
                    children: codeText.length > 0 ? codeText : [new TextRun({ text: '', font: 'Courier New' })],
                    shading: { fill: 'F5F5F5' },
                });

            case 'hardBreak':
                return new TextRun({ text: '\n', break: 1 });

            default:
                // Para tipos desconhecidos, processa conteúdo recursivamente
                return processContent(content);
        }
    };

    const paragraphs = [];
    
    // Adiciona título
    paragraphs.push(new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 32 })],
        heading: HeadingLevel.HEADING_1,
    }));
    paragraphs.push(new Paragraph({ children: [new TextRun('')] }));

    // Processa conteúdo do documento
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            const result = convertNodeToDocx(node);
            if (result) {
                if (Array.isArray(result)) {
                    paragraphs.push(...result);
                } else {
                    paragraphs.push(result);
                }
            }
        });
    }

    const doc = new Document({
        sections: [
            {
                properties: {},
                children: paragraphs,
                numbering: {
                    config: [{
                        reference: 'default-numbering',
                        levels: [
                            {
                                level: 0,
                                format: 'decimal',
                                text: '%1.',
                                alignment: AlignmentType.START,
                            },
                        ],
                    }],
                },
            },
        ],
    });

    const blob = await Packer.toBlob(doc);
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.docx`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

// Abre o editor TipTap (para criar ou editar)
async function abrirEditorTipTap(documentId = null) {
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para usar o editor.');
        return;
    }

    // Esconde outras views
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const editarCenario = document.getElementById('view-editar-cenario');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    if (app) app.classList.add('hidden');
    if (dash) dash.classList.add('hidden');
    if (editarCenario) editarCenario.classList.add('hidden');
    if (bibliotecaView) bibliotecaView.classList.add('hidden');

    // Mostra view do editor
    const editorView = document.getElementById('view-editor-documentos');
    if (!editorView) {
        console.error('View do editor não encontrada');
        return;
    }
    editorView.classList.remove('hidden');

    // Atualiza seletor de pastas
    atualizarSeletorPastas();
    
    // Carrega documento se editando
    if (documentId) {
        try {
            const docRef = doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                initializeTipTapEditor(documentId, data.titulo || 'Sem Título', data.conteudoHTML || data.conteudoJSON);
                // Define pastaId no seletor
                const pastaSelect = document.getElementById('document-pasta-select');
                if (pastaSelect) {
                    pastaSelect.value = data.pastaId || 'root';
                }
            } else {
                initializeTipTapEditor();
            }
        } catch (error) {
            console.error('Erro ao carregar documento:', error);
            initializeTipTapEditor();
        }
    } else {
        initializeTipTapEditor();
        // Novo documento - usa pasta atual da biblioteca
        const pastaSelect = document.getElementById('document-pasta-select');
        if (pastaSelect && pastaAtualId) {
            pastaSelect.value = pastaAtualId;
        }
    }
}

// Fecha o editor TipTap
function fecharEditorTipTap() {
    const editorView = document.getElementById('view-editor-documentos');
    if (editorView) editorView.classList.add('hidden');
    
    if (tiptapEditor) {
        tiptapEditor.destroy();
        tiptapEditor = null;
    }
    tiptapDocumentId = null;
    
    // Retorna para a biblioteca (não para o dashboard)
    abrirBibliotecaDocumentos();
}

const mostrarView = (view) => {
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const login = document.getElementById('view-login');
    const signup = document.getElementById('view-signup');
    const forgot = document.getElementById('view-forgot-password');
    const reset = document.getElementById('view-reset-password');
    const editarCenario = document.getElementById('view-editar-cenario');
    const editorView = document.getElementById('view-editor-documentos');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    const header = document.querySelector('header');
    if (!app || !dash || !login) return;
    const isAuthed = !!currentUser;
    if (!isAuthed) {
        // Sem autenticação, ocultar views autenticadas
        app.classList.add('hidden');
        dash.classList.add('hidden');
        if (editarCenario) editarCenario.classList.add('hidden');
        if (editorView) editorView.classList.add('hidden');
        if (bibliotecaView) bibliotecaView.classList.add('hidden');
        if (header) header.classList.add('hidden');
        // Não alterar views de auth (login, signup, forgot, reset) aqui
        // Elas são controladas por seus próprios handlers
        if (view === 'login') {
            if (signup) signup.classList.add('hidden');
            if (forgot) forgot.classList.add('hidden');
            if (reset) reset.classList.add('hidden');
            login.classList.remove('hidden');
        }
        return;
    }
    // Autenticado: mostra header e a view solicitada
    if (header) header.classList.remove('hidden');
    app.classList.add('hidden');
    dash.classList.add('hidden');
    if (editarCenario) editarCenario.classList.add('hidden');
    if (editorView) editorView.classList.add('hidden');
    if (bibliotecaView) bibliotecaView.classList.add('hidden');
    login.classList.add('hidden');
    if (view === 'app') app.classList.remove('hidden');
    if (view === 'dashboard') { dash.classList.remove('hidden'); renderizarDashboard(); }
    if (view === 'login') login.classList.remove('hidden');
    if (view === 'editor') abrirEditorTipTap();
    if (view === 'biblioteca') abrirBibliotecaDocumentos();
};

// ===============================
// Biblioteca de Documentos (TipTap)
// ===============================
function subscribeToTipTapDocuments() {
    if (unsubscribeTipTapDocuments) {
        unsubscribeTipTapDocuments();
        unsubscribeTipTapDocuments = null;
    }
    if (!currentUser || !currentUser.uid) {
        tiptapDocumentsList = [];
        renderizarBibliotecaDocumentos();
        return;
    }
    const q = query(
        collection(db, TIPTAP_DOCUMENTS_COLLECTION),
        where('criadoPor', '==', currentUser.uid)
    );
    unsubscribeTipTapDocuments = onSnapshot(q, (snapshot) => {
        tiptapDocumentsList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderizarBibliotecaDocumentos();
    }, (err) => {
        console.error('Erro no listener da biblioteca:', err);
    });
}

// Listener para pastas TipTap
function subscribeToTipTapFolders() {
    if (unsubscribeTipTapFolders) {
        unsubscribeTipTapFolders();
        unsubscribeTipTapFolders = null;
    }
    if (!currentUser || !currentUser.uid) {
        tiptapFoldersList = [];
        return;
    }
    const q = query(
        collection(db, TIPTAP_FOLDERS_COLLECTION),
        where('criadoPor', '==', currentUser.uid)
    );
    unsubscribeTipTapFolders = onSnapshot(q, (snapshot) => {
        tiptapFoldersList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        // Atualizar seletor de pastas se existir
        atualizarSeletorPastas();
        // Atualizar renderização da biblioteca se estiver aberta
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        if (bibliotecaView && !bibliotecaView.classList.contains('hidden')) {
            renderizarBibliotecaDocumentos();
        }
    }, (err) => {
        console.error('Erro no listener de pastas:', err);
    });
}


async function excluirTipTapDocumento(documentId) {
    if (!documentId) return;
    if (!confirm('Tem certeza que deseja excluir este documento?')) return;
    try {
        await deleteDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId));
    } catch (e) {
        console.error('Erro ao excluir documento:', e);
        alert('Erro ao excluir documento.');
    }
}

function abrirBibliotecaDocumentos() {
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const editarCenario = document.getElementById('view-editar-cenario');
    const editorView = document.getElementById('view-editor-documentos');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    if (app) app.classList.add('hidden');
    if (dash) dash.classList.add('hidden');
    if (editarCenario) editarCenario.classList.add('hidden');
    if (editorView) editorView.classList.add('hidden');
    if (bibliotecaView) bibliotecaView.classList.remove('hidden');

    if (!unsubscribeTipTapDocuments) {
        subscribeToTipTapDocuments();
    } else {
        renderizarBibliotecaDocumentos();
    }
    if (!unsubscribeTipTapFolders) {
        subscribeToTipTapFolders();
    }
    // Reset para pasta raiz ao abrir
    pastaAtualId = null;
    renderizarBreadcrumb();
}

// ===============================
// Funções CRUD de Pastas
// ===============================

async function criarPasta(nome, pastaIdPai = null) {
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para criar pastas.');
        return;
    }
    if (!nome || !nome.trim()) {
        alert('Nome da pasta é obrigatório.');
        return;
    }
    try {
        const dadosPasta = {
            nome: nome.trim(),
            pastaId: pastaIdPai, // null para pasta raiz
            criadoPor: currentUser.uid,
            criadoEm: Timestamp.now(),
            atualizadoEm: Timestamp.now()
        };
        await addDoc(collection(db, TIPTAP_FOLDERS_COLLECTION), dadosPasta);
        alert(`Pasta "${nome}" criada com sucesso!`);
    } catch (error) {
        console.error('Erro ao criar pasta:', error);
        alert('Erro ao criar pasta. Tente novamente.');
    }
}

async function excluirPasta(pastaId) {
    if (!pastaId) return;
    if (!confirm('Tem certeza que deseja excluir esta pasta? Os documentos dentro dela serão movidos para a raiz.')) return;
    try {
        // Move documentos filhos para a raiz
        const docsNaPasta = tiptapDocumentsList.filter(d => d.pastaId === pastaId);
        for (const docItem of docsNaPasta) {
            await updateDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, docItem.id), {
                pastaId: null
            });
        }
        // Exclui a pasta
        await deleteDoc(doc(db, TIPTAP_FOLDERS_COLLECTION, pastaId));
        alert('Pasta excluída com sucesso!');
    } catch (error) {
        console.error('Erro ao excluir pasta:', error);
        alert('Erro ao excluir pasta.');
    }
}

async function renomearPasta(pastaId, novoNome) {
    if (!pastaId || !novoNome || !novoNome.trim()) {
        alert('Nome inválido.');
        return;
    }
    try {
        await updateDoc(doc(db, TIPTAP_FOLDERS_COLLECTION, pastaId), {
            nome: novoNome.trim(),
            atualizadoEm: Timestamp.now()
        });
        alert('Pasta renomeada com sucesso!');
    } catch (error) {
        console.error('Erro ao renomear pasta:', error);
        alert('Erro ao renomear pasta.');
    }
}

async function moverDocumentoParaPasta(documentId, pastaId) {
    if (!documentId) return;
    try {
        const pastaIdValue = pastaId === 'root' ? null : pastaId;
        await updateDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId), {
            pastaId: pastaIdValue,
            atualizadoEm: Timestamp.now()
        });
        alert('Documento movido com sucesso!');
    } catch (error) {
        console.error('Erro ao mover documento:', error);
        alert('Erro ao mover documento.');
    }
}

function atualizarSeletorPastas() {
    const selectors = ['pasta-pai', 'document-pasta-select', 'documento-pasta-select'];
    selectors.forEach(selId => {
        const selector = document.getElementById(selId);
        if (!selector) return;
        const currentValue = selector.value;
        selector.innerHTML = '<option value="root">Raiz</option>';
        tiptapFoldersList.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = p.nome;
            selector.appendChild(option);
        });
        if (currentValue && Array.from(selector.options).some(o => o.value === currentValue)) {
            selector.value = currentValue;
        }
    });
}

function renderizarBreadcrumb() {
    const breadcrumb = document.getElementById('biblioteca-breadcrumb');
    if (!breadcrumb) return;
    breadcrumb.innerHTML = '';
    
    const breadcrumbItems = [];
    breadcrumbItems.push({ id: 'root', nome: 'Raiz' });
    
    if (pastaAtualId) {
        const pasta = tiptapFoldersList.find(p => p.id === pastaAtualId);
        if (pasta) {
            breadcrumbItems.push({ id: pasta.id, nome: pasta.nome });
        }
    }
    
    breadcrumbItems.forEach((item, index) => {
        const btn = document.createElement('button');
        if (item.id === 'root') {
            // Botão Raiz com estilo especial
            btn.className = index === breadcrumbItems.length - 1 
                ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-100 text-indigo-700 font-semibold hover:bg-indigo-200 transition-all duration-200 shadow-sm' 
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-indigo-50 hover:text-indigo-600 transition-all duration-200';
            btn.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                </svg>
                <span>${item.nome}</span>
            `;
        } else {
            btn.className = index === breadcrumbItems.length - 1 
                ? 'text-indigo-700 font-semibold' 
                : 'hover:text-indigo-600 font-medium';
            btn.textContent = item.nome;
        }
        btn.dataset.pastaId = item.id === 'root' ? 'root' : item.id;
        if (index < breadcrumbItems.length - 1 && item.id !== 'root') {
            btn.innerHTML += ' <span class="mx-1">/</span>';
        }
        btn.addEventListener('click', () => {
            pastaAtualId = item.id === 'root' ? null : item.id;
            renderizarBibliotecaDocumentos();
            renderizarBreadcrumb();
        });
        breadcrumb.appendChild(btn);
    });
}

function renderizarBibliotecaDocumentos() {
    const lista = document.getElementById('biblioteca-lista');
    if (!lista) return;
    const termo = (document.getElementById('biblioteca-busca')?.value || '').toLowerCase();
    
    // Filtra documentos pela pasta atual
    let docs = tiptapDocumentsList.filter(d => {
        const pastaIdDoc = d.pastaId || null;
        const pastaIdAtual = pastaAtualId || null;
        return pastaIdDoc === pastaIdAtual;
    });
    
    // Filtra por termo de busca (apenas documentos, não pastas)
    if (termo) {
        docs = docs.filter(d => (d.titulo || '').toLowerCase().includes(termo));
    }
    
    docs.sort((a, b) => (b.atualizadoEm?.seconds || 0) - (a.atualizadoEm?.seconds || 0));
    
    // Filtra pastas na pasta atual (pastas não são afetadas pela busca)
    const pastas = tiptapFoldersList.filter(p => {
        const pastaIdPai = p.pastaId || null;
        const pastaIdAtual = pastaAtualId || null;
        return pastaIdPai === pastaIdAtual;
    });
    
    // Limpa a lista
    lista.innerHTML = '';
    
    // Verifica se há itens para exibir
    if (docs.length === 0 && pastas.length === 0) {
        lista.innerHTML = '<div class="col-span-full text-center text-gray-500 py-8">Nenhum item encontrado.</div>';
        return;
    }
    
    // Configura zona de drop para raiz (apenas quando não estiver na raiz)
    const dropzoneRaiz = document.getElementById('biblioteca-dropzone-raiz');
    if (dropzoneRaiz) {
        // Remove listeners anteriores para evitar duplicação
        const newDropzoneRaiz = dropzoneRaiz.cloneNode(true);
        dropzoneRaiz.parentNode.replaceChild(newDropzoneRaiz, dropzoneRaiz);
        
        if (pastaAtualId) {
            newDropzoneRaiz.classList.remove('hidden');
            
            // Adiciona event listeners para drag and drop na zona de raiz
            newDropzoneRaiz.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer.types.includes('application/document-id')) {
                    newDropzoneRaiz.classList.add('ring-4', 'ring-indigo-400', 'ring-offset-2', 'border-indigo-500');
                }
            });
            
            newDropzoneRaiz.addEventListener('dragenter', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer.types.includes('application/document-id')) {
                    newDropzoneRaiz.classList.add('ring-4', 'ring-indigo-400', 'ring-offset-2', 'border-indigo-500');
                }
            });
            
            newDropzoneRaiz.addEventListener('dragleave', (e) => {
                e.preventDefault();
                e.stopPropagation();
                newDropzoneRaiz.classList.remove('ring-4', 'ring-indigo-400', 'ring-offset-2', 'border-indigo-500');
            });
            
            newDropzoneRaiz.addEventListener('drop', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                newDropzoneRaiz.classList.remove('ring-4', 'ring-indigo-400', 'ring-offset-2', 'border-indigo-500');
                
                const documentId = e.dataTransfer.getData('application/document-id');
                if (!documentId) return;
                
                // Verifica se o documento não está já na raiz
                const doc = tiptapDocumentsList.find(d => d.id === documentId);
                if (doc && !doc.pastaId) {
                    return; // Já está na raiz
                }
                
                // Move o documento para a raiz
                try {
                    await moverDocumentoParaPasta(documentId, 'root');
                } catch (error) {
                    console.error('Erro ao mover documento para raiz:', error);
                    alert('Erro ao mover documento para a raiz.');
                }
            });
        } else {
            newDropzoneRaiz.classList.add('hidden');
        }
    }
    
    // Renderiza pastas primeiro
    pastas.forEach(p => {
        // Conta documentos dentro desta pasta
        const docsNaPasta = tiptapDocumentsList.filter(d => d.pastaId === p.id).length;
        
        // Data de criação
        const criado = p.criadoEm?.toDate ? p.criadoEm.toDate() : (p.criadoEm || null);
        const criadoStr = criado ? new Date(criado).toLocaleDateString('pt-BR') : '';
        
        const card = document.createElement('div');
        card.className = 'bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl shadow-lg border-2 border-indigo-200 p-5 flex flex-col cursor-pointer hover:shadow-xl hover:border-indigo-400 hover:from-indigo-100 hover:to-blue-100 transition-all duration-200';
        card.setAttribute('data-pasta-id', p.id);
        card.setAttribute('data-pasta-dropzone', 'true');
        card.innerHTML = `
            <div class="flex items-start gap-4 mb-3">
                <div class="flex-shrink-0 bg-indigo-100 rounded-lg p-3">
                    <svg class="w-12 h-12 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                    </svg>
                </div>
                <div class="flex-1 min-w-0">
                    <h3 class="text-xl font-bold text-gray-800 mb-1 truncate">${escapeHtml(p.nome)}</h3>
                    <div class="flex items-center gap-3 text-xs text-gray-600">
                        <span class="flex items-center gap-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                            </svg>
                            ${docsNaPasta} documento${docsNaPasta !== 1 ? 's' : ''}
                        </span>
                        ${criadoStr ? `<span class="flex items-center gap-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                            ${criadoStr}
                        </span>` : ''}
                    </div>
                </div>
            </div>
            <div class="mt-3 pt-3 border-t border-indigo-200 flex flex-wrap gap-2">
                <button class="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-sm" data-action="abrir-pasta" data-id="${p.id}">
                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                    </svg>
                    Abrir
                </button>
                <button class="px-3 py-2 bg-white text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition border border-gray-200" data-action="renomear-pasta" data-id="${p.id}" title="Renomear pasta">
                    <svg class="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>
                <button class="px-3 py-2 bg-white text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition border border-red-200" data-action="excluir-pasta" data-id="${p.id}" title="Excluir pasta">
                    <svg class="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        `;
        card.querySelector('[data-action="abrir-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            pastaAtualId = p.id;
            renderizarBibliotecaDocumentos();
            renderizarBreadcrumb();
        });
        card.querySelector('[data-action="renomear-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            const novoNome = prompt('Novo nome da pasta:', p.nome);
            if (novoNome && novoNome.trim() && novoNome.trim() !== p.nome) {
                renomearPasta(p.id, novoNome.trim());
            }
        });
        card.querySelector('[data-action="excluir-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            excluirPasta(p.id);
        });
        
        // Event listeners para drag and drop
        card.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                card.classList.add('ring-4', 'ring-indigo-400', 'ring-offset-2');
            }
        });
        
        card.addEventListener('dragenter', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                card.classList.add('ring-4', 'ring-indigo-400', 'ring-offset-2');
            }
        });
        
        card.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            card.classList.remove('ring-4', 'ring-indigo-400', 'ring-offset-2');
        });
        
        card.addEventListener('drop', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            card.classList.remove('ring-4', 'ring-indigo-400', 'ring-offset-2');
            
            const documentId = e.dataTransfer.getData('application/document-id');
            if (!documentId) return;
            
            // Verifica se o documento não está já nesta pasta
            const doc = tiptapDocumentsList.find(d => d.id === documentId);
            if (doc && doc.pastaId === p.id) {
                return; // Já está na pasta
            }
            
            // Move o documento para esta pasta
            try {
                await moverDocumentoParaPasta(documentId, p.id);
            } catch (error) {
                console.error('Erro ao mover documento:', error);
            }
        });
        
        lista.appendChild(card);
    });
    
    // Renderiza documentos
    docs.forEach(d => {
        const atualizado = d.atualizadoEm?.toDate ? d.atualizadoEm.toDate() : (d.atualizadoEm || null);
        const atualizadoStr = atualizado ? new Date(atualizado).toLocaleString() : '';
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-md border border-gray-100 p-4 flex flex-col hover:shadow-lg transition-all cursor-move';
        card.setAttribute('draggable', 'true');
        card.setAttribute('data-document-id', d.id);
        card.innerHTML = `
            <div class="flex-1">
                <div class="flex items-start gap-2 mb-2">
                    <svg class="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    <h3 class="text-lg font-semibold text-gray-800 line-clamp-2 flex-1">${escapeHtml(d.titulo || 'Sem Título')}</h3>
                </div>
                <p class="text-xs text-gray-500 mt-1 ml-7">Atualizado: ${atualizadoStr}</p>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
                <button class="px-3 py-1 bg-indigo-600 text-white rounded" data-action="editar" data-id="${d.id}">Editar</button>
                <button class="px-3 py-1 bg-gray-100 text-gray-700 rounded" data-action="mover" data-id="${d.id}">Mover</button>
                <button class="px-3 py-1 bg-gray-100 text-gray-700 rounded" data-action="export-pdf" data-id="${d.id}">PDF</button>
                <button class="px-3 py-1 bg-gray-100 text-gray-700 rounded" data-action="export-docx" data-id="${d.id}">DOCX</button>
                <button class="px-3 py-1 bg-gray-100 text-gray-700 rounded" data-action="export-wiki" data-id="${d.id}">Wiki</button>
                <button class="px-3 py-1 bg-red-600 text-white rounded" data-action="excluir" data-id="${d.id}">Excluir</button>
            </div>
        `;
        
        // Event listeners para drag and drop
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/document-id', d.id);
            card.classList.add('opacity-50', 'cursor-grabbing');
        });
        
        card.addEventListener('dragend', (e) => {
            card.classList.remove('opacity-50', 'cursor-grabbing');
            // Remove todos os highlights de pastas
            document.querySelectorAll('[data-pasta-dropzone="true"]').forEach(pasta => {
                pasta.classList.remove('ring-4', 'ring-indigo-400', 'ring-offset-2');
            });
        });
        
        lista.appendChild(card);
    });
}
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

// ===============================
// Validações para Configurações
// ===============================
const validarEmail = (email) => {
    if (!email || !email.trim()) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
};

const validarSenha = (senha) => {
    if (!senha) return false;
    return senha.length >= 6;
};

const validarConfirmacaoEmail = (email, confirmacao) => {
    if (!email || !confirmacao) return false;
    return email.trim().toLowerCase() === confirmacao.trim().toLowerCase();
};

const validarConfirmacaoSenha = (senha, confirmacao) => {
    if (!senha || !confirmacao) return false;
    return senha === confirmacao;
};

// ===============================
// Reautenticação
// ===============================
const reautenticarUsuario = async (senha) => {
    if (!currentUser) {
        throw new Error('Usuário não autenticado');
    }
    
    if (!currentUser.email) {
        throw new Error('Email do usuário não disponível');
    }
    
    const credential = EmailAuthProvider.credential(currentUser.email, senha);
    await reauthenticateWithCredential(currentUser, credential);
};

// ===============================
// Alteração de Email e Senha
// ===============================
const alterarEmail = async (novoEmail, confirmacaoEmail, senhaAtual) => {
    // Validações
    if (!validarEmail(novoEmail)) {
        throw new Error('O novo email não é válido');
    }
    
    if (!validarConfirmacaoEmail(novoEmail, confirmacaoEmail)) {
        throw new Error('Os emails não coincidem');
    }
    
    if (!senhaAtual || !senhaAtual.trim()) {
        throw new Error('A senha atual é obrigatória');
    }
    
    // Reautenticação
    await reautenticarUsuario(senhaAtual);
    
    // Atualizar email
    await updateEmail(currentUser, novoEmail.trim());
    
    // Atualizar perfil no Firestore
    if (currentUserProfile) {
        const ref = doc(db, USERS_COLLECTION, currentUser.uid);
        await updateDoc(ref, {
            email: novoEmail.trim()
        });
        await loadCurrentUserProfile();
    }
};

const alterarSenha = async (novaSenha, confirmacaoSenha, senhaAtual) => {
    // Validações
    if (!validarSenha(novaSenha)) {
        throw new Error('A nova senha deve ter pelo menos 6 caracteres');
    }
    
    if (!validarConfirmacaoSenha(novaSenha, confirmacaoSenha)) {
        throw new Error('As senhas não coincidem');
    }
    
    if (!senhaAtual || !senhaAtual.trim()) {
        throw new Error('A senha atual é obrigatória');
    }
    
    // Reautenticação
    await reautenticarUsuario(senhaAtual);
    
    // Atualizar senha
    await updatePassword(currentUser, novaSenha);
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

    // Verifica atividade a cada 1 minuto para logout automático
    if (keepAliveInterval) clearInterval(keepAliveInterval);
    keepAliveInterval = setInterval(async () => {
        if (!currentUser) return;
        
        const inactivityTime = Date.now() - lastActivity;
        const INACTIVITY_THRESHOLD = 20 * 60 * 1000; // 20 minutos
        const KEEP_ALIVE_THRESHOLD = 30 * 60 * 1000; // 30 minutos (mantido para keep-alive)
        
        // Logout automático após 20 minutos de inatividade
        if (inactivityTime >= INACTIVITY_THRESHOLD) {
            console.log('Logout automático por inatividade (20 minutos)');
            try {
                await signOut(auth);
                // Mostra mensagem ao usuário
                alert('Sua sessão foi encerrada automaticamente por inatividade. Por favor, faça login novamente.');
            } catch (e) {
                console.error('Erro ao fazer logout automático:', e);
            }
            return;
        }
        
        // Keep-alive se ainda estiver ativo (menos de 30 minutos)
        if (inactivityTime < KEEP_ALIVE_THRESHOLD) {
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
    }, 1 * 60 * 1000); // Verifica a cada 1 minuto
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
        // Não mostrar login se estiver na tela de reset de senha
        const urlParams = new URLSearchParams(window.location.search);
        const actionCode = urlParams.get('oobCode');
        const mode = urlParams.get('mode');
        if (!(actionCode && mode === 'resetPassword')) {
            mostrarView('login');
        }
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
    // Em mobile, fechar sidebar após selecionar
    if (window.innerWidth < 1024 && window.fecharSidebarMobile) {
        window.fecharSidebarMobile();
    }
    renderizarUI();
};

const selecionarTarefa = (tarefaId, titulo) => {
    tarefaSelecionadaId = tarefaId;
    document.getElementById('titulo-tarefa-selecionada').textContent = titulo;
    const painelCenarios = document.getElementById('painel-cenarios');
    painelCenarios.classList.remove('hidden');
    // Em mobile, abrir como overlay
    if (window.innerWidth < 1024 && window.abrirPainelCenariosMobile) {
        window.abrirPainelCenariosMobile();
    }
    renderizarCenarios();
};

const fecharPainelCenarios = () => {
    tarefaSelecionadaId = null;
    const painelCenarios = document.getElementById('painel-cenarios');
    painelCenarios.classList.add('hidden');
    // Em mobile, fechar overlay
    if (window.fecharPainelCenariosMobile) {
        window.fecharPainelCenariosMobile();
    }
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
// Função auxiliar para converter data URL em Blob
// ===============================
function dataURLtoBlob(dataURL) {
    const arr = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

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
            
            doc.setFontSize(12);
            doc.setFont(undefined, 'normal');
            doc.text(`Sprint: ${sprint.nome}`, margin, 40);
            
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(10);
            doc.text(`Tarefa: ${tarefa.titulo}`, pageWidth - margin - 30, 40);
            
            // Restaura cor padrão
            doc.setTextColor(0, 0, 0);
            
            // Linha divisória
            doc.setDrawColor(colors.primaryLight[0], colors.primaryLight[1], colors.primaryLight[2]);
            doc.setLineWidth(1);
            doc.line(margin, 52, pageWidth - margin, 52);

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

        // 4. Gera e baixa o ZIP
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${zipFileName}.zip`;
        a.click();
        URL.revokeObjectURL(url);

        alert('Exportação realizada com sucesso!');
    } catch (e) {
        console.error('Erro ao exportar tarefa:', e);
        alert('Não foi possível exportar a tarefa.');
    }
}

// ===============================
// Exportação de Cenários para Azure DevOps (CSV)
// ===============================
async function exportarCenariosParaAzureDevOps(sprintId, tarefaId) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        alert('Sprint não encontrada.');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        alert('Esta tarefa não possui cenários para exportar.');
        return;
    }
    
    // Confirmação
    const totalCenarios = tarefa.cenarios.length;
    if (!confirm(`Deseja exportar ${totalCenarios} cenário(s) para Azure DevOps?\n\nSerá gerado um arquivo CSV para importação.`)) {
        return;
    }
    
    try {
        // Headers do CSV (formato Azure DevOps Test Case Work Items)
        const headers = ['Work Item Type', 'Title', 'Test Step', 'Step Action', 'Step Expected'];
        const rows = [];
        
        tarefa.cenarios.forEach(cenario => {
            // Título do cenário
            const title = escapeCsvField(cenario.titulo || 'Sem Título');
            
            // Linha do Test Case
            rows.push([
                'Test Case',
                title,
                '', // Test Step
                '', // Step Action
                ''  // Step Expected
            ]);
            
            // Processa os passos do cenário
            if (cenario.passos) {
                const passosTexto = cenario.passos.trim();
                const linhas = passosTexto.split('\n').filter(l => l.trim());
                
                linhas.forEach((linha, index) => {
                    // Remove numeração existente se houver
                    const linhaLimpa = linha.replace(/^\d+[\.\)]\s*/, '').trim();
                    const stepNumber = index + 1;
                    
                    // Se a linha contém "|" ou "->", separa ação e resultado esperado
                    let stepAction = linhaLimpa;
                    let stepExpected = '';
                    
                    if (linhaLimpa.includes('|')) {
                        const partes = linhaLimpa.split('|');
                        stepAction = partes[0].trim();
                        stepExpected = partes.slice(1).join('|').trim();
                    } else if (linhaLimpa.includes('->')) {
                        const partes = linhaLimpa.split('->');
                        stepAction = partes[0].trim();
                        stepExpected = partes.slice(1).join('->').trim();
                    }
                    
                    // Se não há resultado esperado na linha, usa o resultado geral do cenário
                    if (!stepExpected && index === linhas.length - 1) {
                        stepExpected = cenario.resultadoEsperado || cenario.resultado || '';
                    }
                    
                    rows.push([
                        '', // Work Item Type (vazio nas linhas de passos)
                        '', // Title (vazio nas linhas de passos)
                        stepNumber.toString(), // Test Step
                        escapeCsvField(stepAction),
                        escapeCsvField(stepExpected)
                    ]);
                });
            } else {
                // Se não há passos, adiciona pelo menos um passo vazio
                rows.push([
                    '',
                    '',
                    '1',
                    '',
                    escapeCsvField(cenario.resultadoEsperado || cenario.resultado || '')
                ]);
            }
        });
        
        // Cria CSV
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        // Adiciona BOM UTF-8 para compatibilidade com Excel/Azure DevOps
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        // Nome do arquivo no formato: Bug Busters_Stories_Sprint XX_NumberCard_TitleCard - Test Cases.csv
        // Remove espaços e caracteres especiais do nome da sprint, mantendo apenas alfanuméricos e underscores
        const sprintNome = sprint.nome.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        // Remove espaços e caracteres especiais do título da tarefa
        const tarefaNome = tarefa.titulo.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        // Extrai número do card (última parte do ID, ex: "001" de "T-20241201-001")
        const tarefaIdParte = tarefa.id ? tarefa.id.split('-').pop() || '' : '';
        const filename = `Bug Busters_Stories_${sprintNome}_${tarefaIdParte}_${tarefaNome} - Test Cases.csv`;
        
        // Download
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        alert(`CSV exportado com sucesso!\n\n${totalCenarios} cenário(s) exportado(s).\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).`);
    } catch (error) {
        console.error('Erro ao exportar para Azure DevOps:', error);
        alert('Erro ao exportar para Azure DevOps. Verifique o console para mais detalhes.');
    }
}

async function exportarTodosCenariosSprint(sprintId) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        alert('Sprint não encontrada.');
        return;
    }
    
    // Coleta todos os cenários da sprint
    const todosCenarios = [];
    sprint.tarefas.forEach(tarefa => {
        if (tarefa.cenarios && tarefa.cenarios.length > 0) {
            tarefa.cenarios.forEach(cenario => {
                todosCenarios.push({
                    ...cenario,
                    tarefaTitulo: tarefa.titulo,
                    tarefaId: tarefa.id
                });
            });
        }
    });
    
    if (todosCenarios.length === 0) {
        alert('Esta sprint não possui cenários para exportar.');
        return;
    }
    
    // Confirmação
    if (!confirm(`Deseja exportar ${todosCenarios.length} cenário(s) de toda a sprint para Azure DevOps?\n\nSerá gerado um arquivo CSV para importação.`)) {
        return;
    }
    
    try {
        // Headers do CSV
        const headers = ['Work Item Type', 'Title', 'Description', 'Steps', 'Expected Result', 'Tags', 'Area Path'];
        const rows = [];
        
        todosCenarios.forEach(cenario => {
            const title = escapeCsvField(cenario.titulo || 'Sem Título');
            
            let description = `Tarefa: ${escapeCsvField(cenario.tarefaTitulo || '')}`;
            if (cenario.funcionalidade) {
                description += ` | Funcionalidade: ${escapeCsvField(cenario.funcionalidade)}`;
            }
            if (cenario.gherkin) {
                description += `\n\n${escapeCsvField(cenario.gherkin)}`;
            }
            
            let steps = '';
            if (cenario.passos) {
                const passosTexto = cenario.passos.trim();
                if (passosTexto.match(/^\d+[\.\)]/)) {
                    steps = escapeCsvField(passosTexto);
                } else {
                    const linhas = passosTexto.split('\n').filter(l => l.trim());
                    steps = escapeCsvField(linhas.map((l, i) => `${i + 1}. ${l.trim()}`).join('\n'));
                }
            }
            
            const expectedResult = escapeCsvField(cenario.resultadoEsperado || cenario.resultado || '');
            const tags = `Test; ${cenario.status || 'Pendente'}; Sprint: ${escapeCsvField(sprint.nome)}`;
            const areaPath = '';
            
            rows.push([
                'Test Case',
                title,
                description,
                steps,
                expectedResult,
                tags,
                areaPath
            ]);
        });
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const sprintNome = sanitizeFileName(sprint.nome);
        const dataStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `cenarios-azure-devops-sprint-${sprintNome}-${dataStr}.csv`;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        alert(`CSV exportado com sucesso!\n\n${todosCenarios.length} cenário(s) exportado(s).\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).`);
    } catch (error) {
        console.error('Erro ao exportar sprint para Azure DevOps:', error);
        alert('Erro ao exportar para Azure DevOps. Verifique o console para mais detalhes.');
    }
}

// Função auxiliar para escapar campos CSV
function escapeCsvField(field) {
    if (field === null || field === undefined) return '';
    const str = String(field);
    // Se contém vírgula, aspas ou quebra de linha, precisa ser escapado
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        // Substitui aspas duplas por duas aspas duplas (padrão RFC 4180) e envolve em aspas
        const escaped = str.replace(/"/g, '""');
        return `"${escaped}"`;
    }
    // Campos simples não precisam de aspas
    return str;
}

// ===============================
// Event Listeners
// ===============================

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

    // 16. Navegação App / Dashboard / Editor
    document.getElementById('btn-open-dashboard').addEventListener('click', () => {
        mostrarView('dashboard');
        fecharMenuMobile();
    });
    document.getElementById('btn-open-app').addEventListener('click', () => {
        mostrarView('app');
        fecharMenuMobile();
    });
    const btnOpenBiblioteca = document.getElementById('btn-open-biblioteca');
    if (btnOpenBiblioteca) {
        btnOpenBiblioteca.addEventListener('click', () => {
            mostrarView('biblioteca');
            fecharMenuMobile();
        });
    }
    
    // 16.1. Navegação Mobile
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileOverlay = document.getElementById('mobile-overlay');
    const painelSprints = document.getElementById('painel-sprints');
    const painelCenarios = document.getElementById('painel-cenarios');
    
    const abrirMenuMobile = () => {
        mobileMenu.classList.remove('hidden');
    };
    
    const fecharMenuMobile = () => {
        mobileMenu.classList.add('hidden');
        if (mobileOverlay) mobileOverlay.classList.add('hidden');
    };
    
    const abrirSidebarMobile = () => {
        if (painelSprints) {
            painelSprints.classList.add('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.remove('hidden');
        }
    };
    
    const fecharSidebarMobile = () => {
        if (painelSprints) {
            painelSprints.classList.remove('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.add('hidden');
        }
    };
    
    const abrirPainelCenariosMobile = () => {
        if (painelCenarios) {
            painelCenarios.classList.add('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.remove('hidden');
        }
    };
    
    const fecharPainelCenariosMobile = () => {
        if (painelCenarios) {
            painelCenarios.classList.remove('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.add('hidden');
        }
    };
    
    // O handler do menu hambúrguer será definido mais abaixo com lógica condicional
    
    // Botões mobile do menu
    const btnOpenAppMobile = document.getElementById('btn-open-app-mobile');
    const btnOpenDashboardMobile = document.getElementById('btn-open-dashboard-mobile');
    const btnOpenBibliotecaMobile = document.getElementById('btn-open-biblioteca-mobile');
    const btnOpenSettingsMobile = document.getElementById('btn-open-settings-mobile');
    const btnLogoutMobile = document.getElementById('btn-logout-mobile');
    
    if (btnOpenAppMobile) {
        btnOpenAppMobile.addEventListener('click', () => {
            mostrarView('app');
            fecharMenuMobile();
        });
    }
    
    if (btnOpenDashboardMobile) {
        btnOpenDashboardMobile.addEventListener('click', () => {
            mostrarView('dashboard');
            fecharMenuMobile();
        });
    }
    
    if (btnOpenBibliotecaMobile) {
        btnOpenBibliotecaMobile.addEventListener('click', () => {
            mostrarView('biblioteca');
            fecharMenuMobile();
        });
    }
    
    if (btnOpenSettingsMobile) {
        btnOpenSettingsMobile.addEventListener('click', () => {
            mostrarView('settings');
            fecharMenuMobile();
        });
    }
    
    if (btnLogoutMobile) {
        btnLogoutMobile.addEventListener('click', async () => {
            await signOut(auth);
        });
    }
    
    // Fechar menus ao clicar no overlay
    if (mobileOverlay) {
        mobileOverlay.addEventListener('click', () => {
            fecharMenuMobile();
            fecharSidebarMobile();
            fecharPainelCenariosMobile();
        });
    }
    
    // Botão para fechar sidebar mobile
    const btnFecharSidebarMobile = document.getElementById('btn-fechar-sidebar-mobile');
    if (btnFecharSidebarMobile) {
        btnFecharSidebarMobile.addEventListener('click', fecharSidebarMobile);
    }
    
    // Botão no header para abrir sidebar em mobile
    // Quando estiver na view-app, o menu hambúrguer abre a sidebar de sprints
    if (btnMobileMenu) {
        // Remover listener anterior se existir
        const newBtnMobileMenu = btnMobileMenu.cloneNode(true);
        btnMobileMenu.parentNode.replaceChild(newBtnMobileMenu, btnMobileMenu);
        
        newBtnMobileMenu.addEventListener('click', (e) => {
            const viewApp = document.getElementById('view-app');
            if (viewApp && !viewApp.classList.contains('hidden')) {
                // Na view-app, abrir/fechar sidebar de sprints
                e.preventDefault();
                e.stopPropagation();
                if (painelSprints && painelSprints.classList.contains('mobile-open')) {
                    fecharSidebarMobile();
                } else {
                    abrirSidebarMobile();
                }
            } else {
                // Fora da view-app, abrir/fechar menu mobile
                if (mobileMenu && mobileMenu.classList.contains('hidden')) {
                    abrirMenuMobile();
                } else {
                    fecharMenuMobile();
                }
            }
        });
    }
    
    // Exportar funções para uso global
    window.abrirSidebarMobile = abrirSidebarMobile;
    window.fecharSidebarMobile = fecharSidebarMobile;
    window.abrirPainelCenariosMobile = abrirPainelCenariosMobile;
    window.fecharPainelCenariosMobile = fecharPainelCenariosMobile;
    
    // 17. Editor TipTap - Event Listeners
    document.getElementById('save-document-btn').addEventListener('click', async () => {
        await salvarTipTapDocumento();
    });
    
    const btnExportPdf = document.getElementById('btn-exportar-pdf');
    if (btnExportPdf) {
        btnExportPdf.addEventListener('click', () => {
            exportarDocumentoPDF();
        });
    }
    const btnExportDocx = document.getElementById('btn-exportar-docx');
    if (btnExportDocx) {
        btnExportDocx.addEventListener('click', () => {
            exportarDocumentoDOCX();
        });
    }
    const btnExportWiki = document.getElementById('btn-exportar-wiki');
    if (btnExportWiki) {
        btnExportWiki.addEventListener('click', () => {
            exportarDocumentoAzureWiki();
        });
    }

    document.getElementById('btn-voltar-editor').addEventListener('click', () => {
        fecharEditorTipTap();
    });

    // Biblioteca: novo documento
    const btnNovoDoc = document.getElementById('biblioteca-btn-novo-documento');
    if (btnNovoDoc) {
        btnNovoDoc.addEventListener('click', () => abrirEditorTipTap(null));
    }
    // Biblioteca: busca
    const busca = document.getElementById('biblioteca-busca');
    if (busca) {
        busca.addEventListener('input', () => renderizarBibliotecaDocumentos());
    }
    // Biblioteca: delegação de eventos para ações nos cards
    const lista = document.getElementById('biblioteca-lista');
    if (lista) {
        lista.addEventListener('click', async (e) => {
            const target = e.target;
            if (!(target instanceof HTMLElement)) return;
            const action = target.getAttribute('data-action');
            const id = target.getAttribute('data-id');
            if (!action || !id) return;
            if (action === 'editar') {
                abrirEditorTipTap(id);
            } else if (action === 'export-pdf') {
                // Carrega o doc e abre no editor para exportar o conteúdo atual
                abrirEditorTipTap(id);
                setTimeout(() => exportarDocumentoPDF(), 300);
            } else if (action === 'export-docx') {
                abrirEditorTipTap(id);
                setTimeout(() => exportarDocumentoDOCX(), 300);
            } else if (action === 'export-wiki') {
                // Carrega o doc e abre no editor para exportar o conteúdo atual
                abrirEditorTipTap(id);
                setTimeout(() => exportarDocumentoAzureWiki(), 300);
            } else if (action === 'excluir') {
                await excluirTipTapDocumento(id);
            } else if (action === 'mover') {
                // Abre modal para mover documento
                const modal = document.getElementById('modal-editar-pasta-documento');
                if (modal) {
                    atualizarSeletorPastas();
                    const select = document.getElementById('documento-pasta-select');
                    // Define documentoId atual no modal para usar no botão confirmar
                    modal.dataset.documentId = id;
                    const doc = tiptapDocumentsList.find(d => d.id === id);
                    if (select && doc) {
                        select.value = doc.pastaId || 'root';
                    }
                    modal.classList.remove('hidden');
                }
            }
        });
    }
    
    // Modal: Nova Pasta (Biblioteca)
    const btnNovaPasta = document.getElementById('biblioteca-btn-nova-pasta');
    if (btnNovaPasta) {
        btnNovaPasta.addEventListener('click', () => {
            const modal = document.getElementById('modal-nova-pasta');
            if (modal) {
                atualizarSeletorPastas();
                document.getElementById('pasta-nome').value = '';
                document.getElementById('pasta-pai').value = pastaAtualId || 'root';
                modal.classList.remove('hidden');
            }
        });
    }
    
    // Modal: Nova Pasta (Editor)
    const btnNovaPastaEditor = document.getElementById('editor-btn-nova-pasta');
    if (btnNovaPastaEditor) {
        btnNovaPastaEditor.addEventListener('click', () => {
            const modal = document.getElementById('modal-nova-pasta');
            if (modal) {
                atualizarSeletorPastas();
                document.getElementById('pasta-nome').value = '';
                // Define a pasta pai como a pasta atualmente selecionada no editor
                const pastaSelect = document.getElementById('document-pasta-select');
                const pastaAtualEditor = pastaSelect ? pastaSelect.value : 'root';
                document.getElementById('pasta-pai').value = pastaAtualEditor;
                modal.classList.remove('hidden');
            }
        });
    }
    
    const formPasta = document.getElementById('form-pasta');
    if (formPasta) {
        formPasta.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nome = document.getElementById('pasta-nome').value.trim();
            if (!nome) {
                alert('Nome da pasta é obrigatório.');
                return;
            }
            const pastaIdPai = document.getElementById('pasta-pai').value;
            const pastaIdPaiValue = pastaIdPai === 'root' ? null : pastaIdPai;
            await criarPasta(nome, pastaIdPaiValue);
            document.getElementById('modal-nova-pasta').classList.add('hidden');
            formPasta.reset();
            
            // Atualiza o seletor de pastas e opcionalmente seleciona a pasta recém-criada
            atualizarSeletorPastas();
            // Se estiver no editor, seleciona a pasta recém-criada automaticamente
            const editorPastaSelect = document.getElementById('document-pasta-select');
            if (editorPastaSelect) {
                // Aguarda um pouco para garantir que a lista foi atualizada via listener
                setTimeout(() => {
                    const novaPasta = tiptapFoldersList.find(p => 
                        p.nome === nome && 
                        (p.pastaId === pastaIdPaiValue || (p.pastaId === null && pastaIdPaiValue === null))
                    );
                    if (novaPasta && editorPastaSelect) {
                        editorPastaSelect.value = novaPasta.id;
                    }
                }, 500);
            }
        });
    }
    
    const btnCancelarPasta = document.getElementById('btn-cancelar-pasta');
    if (btnCancelarPasta) {
        btnCancelarPasta.addEventListener('click', () => {
            document.getElementById('modal-nova-pasta').classList.add('hidden');
            document.getElementById('form-pasta').reset();
        });
    }
    
    // Modal: Mover Documento
    const btnCancelarMover = document.getElementById('btn-cancelar-mover-documento');
    if (btnCancelarMover) {
        btnCancelarMover.addEventListener('click', () => {
            document.getElementById('modal-editar-pasta-documento').classList.add('hidden');
        });
    }
    
    const btnConfirmarMover = document.getElementById('btn-confirmar-mover-documento');
    if (btnConfirmarMover) {
        btnConfirmarMover.addEventListener('click', async () => {
            const modal = document.getElementById('modal-editar-pasta-documento');
            if (!modal) return;
            const documentId = modal.dataset.documentId;
            if (!documentId) return;
            const select = document.getElementById('documento-pasta-select');
            const pastaId = select ? select.value : 'root';
            await moverDocumentoParaPasta(documentId, pastaId);
            modal.classList.add('hidden');
            delete modal.dataset.documentId;
        });
    }
    
    // Atalhos de teclado para cenários (se necessário)
    
});

// ===============================
// Funções auxiliares (fora do DOMContentLoaded)
// ===============================

// Funções auxiliares para detecção de mudanças (se necessário no futuro)
const getDocumentoFormState = () => {
    return {
        titulo: document.getElementById('documento-titulo-view')?.value.trim() || '',
        conteudo: documentoEditor ? documentoEditor.getMarkdown() : ''
    };
};

const hasDocumentoFormChanges = () => {
    if (!documentoFormInitialState) return false;
    const currentState = getDocumentoFormState();
    return currentState.titulo !== documentoFormInitialState.titulo ||
           currentState.conteudo !== documentoFormInitialState.conteudo;
};

// Funções auxiliares para status e alterações
const mostrarStatusDocumento = (mensagem, tipo = 'success') => {
    const indicator = document.getElementById('documento-status-indicator');
    const icon = document.getElementById('documento-status-icon');
    const text = document.getElementById('documento-status-text');
    
    if (!indicator || !text) return;
    
    indicator.classList.remove('hidden');
    text.textContent = mensagem;
    
    // Atualiza ícone baseado no tipo
    if (icon) {
        if (tipo === 'success') {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>';
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-green-600';
        } else if (tipo === 'saving') {
            icon.innerHTML = '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>';
            icon.classList.add('animate-spin');
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-blue-600';
        } else {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>';
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-red-600';
        }
    }
};

const ocultarStatusDocumento = () => {
    const indicator = document.getElementById('documento-status-indicator');
    if (indicator) {
        indicator.classList.add('hidden');
    }
};

const mostrarAlteracoesNaoSalvas = () => {
    const indicator = document.getElementById('documento-alteracoes-indicator');
    if (indicator && hasDocumentoFormChanges()) {
        indicator.classList.remove('hidden');
    }
};

const ocultarAlteracoesNaoSalvas = () => {
    const indicator = document.getElementById('documento-alteracoes-indicator');
    if (indicator) {
        indicator.classList.add('hidden');
    }
};

const atualizarContadorPalavras = () => {
    if (!documentoEditor) return;
    const conteudo = documentoEditor.getMarkdown() || '';
    const palavras = conteudo.trim() ? conteudo.trim().split(/\s+/).length : 0;
    const contador = document.getElementById('documento-contador-palavras');
    if (contador) {
        contador.textContent = `${palavras} palavra${palavras !== 1 ? 's' : ''}`;
    }
};

let documentoChangeListeners = [];

const adicionarListenersDetectarMudancas = () => {
    const tituloInput = document.getElementById('documento-titulo-view');
    
    const handleTituloChange = () => {
        mostrarAlteracoesNaoSalvas();
    };
    
    if (tituloInput) {
        tituloInput.addEventListener('input', handleTituloChange);
        documentoChangeListeners.push({ element: tituloInput, event: 'input', handler: handleTituloChange });
    }
};

const removerListenersDetectarMudancas = () => {
    documentoChangeListeners.forEach(({ element, event, handler }) => {
        element.removeEventListener(event, handler);
    });
    documentoChangeListeners = [];
};

const salvarDocumentoView = async () => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para salvar documentos.');
        return;
    }
    
    if (!documentoEditor) {
        alert('Editor não inicializado. Por favor, recarregue a página.');
        console.error('Editor não inicializado ao tentar salvar');
        return;
    }
    
    const titulo = document.getElementById('documento-titulo-view').value.trim();
    if (!titulo) {
        alert('O título do documento é obrigatório.');
        const tituloInput = document.getElementById('documento-titulo-view');
        if (tituloInput) {
            tituloInput.focus();
        }
        return;
    }
    
    let conteudo;
    try {
        conteudo = documentoEditor.getMarkdown();
    } catch (error) {
        console.error('Erro ao obter conteúdo do editor:', error);
        alert('Erro ao obter conteúdo do editor. Por favor, tente novamente.');
        return;
    }
    
    const timestamp = Timestamp.now();
    const view = document.getElementById('view-editar-documento');
    const bibliotecaIdFromView = view?.dataset.bibliotecaId || null;
    
    // Desabilita botão e mostra loading
    const btnSalvar = document.getElementById('btn-salvar-documento-view');
    const spinner = document.getElementById('documento-salvar-spinner');
    const textoSalvar = document.getElementById('documento-salvar-text');
    const estadoInicialBtn = { disabled: btnSalvar?.disabled, spinnerHidden: spinner?.classList.contains('hidden') };
    
    if (btnSalvar) btnSalvar.disabled = true;
    if (spinner) spinner.classList.remove('hidden');
    if (textoSalvar) textoSalvar.textContent = 'Salvando...';
    
    mostrarStatusDocumento('Salvando documento...', 'saving');
    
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
                bibliotecaId: dadosExistentes.bibliotecaId || bibliotecaIdFromView || null
            };
            
            await updateDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId), dadosDocumento);
            mostrarStatusDocumento('Documento atualizado com sucesso!', 'success');
            
            // Se é documento de biblioteca, atualiza a lista do modal de gerenciamento se estiver aberto
            const bibliotecaIdAtual = dadosExistentes.bibliotecaId || bibliotecaIdFromView;
            if (bibliotecaIdAtual) {
                const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                    renderizarDocumentosBiblioteca(bibliotecaIdAtual);
                }
            }
        } else {
            // Criação
            const tipo = bibliotecaIdFromView ? 'biblioteca' : 'independente';
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: tipo,
                criadoEm: timestamp,
                atualizadoEm: timestamp,
                criadoPor: currentUser.uid,
                bibliotecaId: bibliotecaIdFromView || null
            };
            
            const novoDocRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), dadosDocumento);
            
            // Se é documento de biblioteca, adiciona à biblioteca
            if (bibliotecaIdFromView) {
                const biblioteca = bibliotecas.find(b => b.id === bibliotecaIdFromView);
                if (biblioteca) {
                    const novosDocumentos = [...(biblioteca.documentos || []), novoDocRef.id];
                    await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaIdFromView), {
                        documentos: novosDocumentos,
                        atualizadoEm: timestamp
                    });
                    
                    // Se modal de gerenciamento está aberto, atualiza lista
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaIdFromView);
                    }
                }
            }
            
            mostrarStatusDocumento('Documento criado com sucesso!', 'success');
            
            // Atualiza documentoEditandoId para modo de edição
            documentoEditandoId = novoDocRef.id;
            
            // Mostra botões de exclusão
            const btnExcluir = document.getElementById('btn-excluir-documento-view');
            const btnExcluirFooter = document.getElementById('btn-excluir-documento-view-footer');
            if (btnExcluir) {
                btnExcluir.classList.remove('hidden');
                btnExcluir.disabled = false;
            }
            if (btnExcluirFooter) {
                btnExcluirFooter.classList.remove('hidden');
            }
        }
        
        // Limpa bibliotecaId do view
        if (view) delete view.dataset.bibliotecaId;
        
        // Atualiza estado inicial após salvar
        documentoFormInitialState = getDocumentoFormState();
        ocultarAlteracoesNaoSalvas();
        
        // Força atualização da lista se estiver na aba correta
        if (documentosAbaAtiva === 'independente') {
            renderizarListaDocumentosIndependentes();
        }
        
        // Aguarda um pouco para mostrar mensagem de sucesso, depois fecha
        setTimeout(() => {
            fecharViewDocumento(true);
        }, 1500);
        
    } catch (e) {
        console.error('Erro ao salvar documento:', e);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar o documento.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar documentos. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        mostrarStatusDocumento(mensagemErro, 'error');
        alert(mensagemErro);
    } finally {
        // Reabilita botão e esconde loading
        if (btnSalvar) btnSalvar.disabled = false;
        if (spinner) spinner.classList.add('hidden');
        if (textoSalvar) textoSalvar.textContent = 'Salvar Documento';
    }
};

// Mantém função salvarDocumento original para compatibilidade com modal (deprecated)
const salvarDocumento = async () => {
    // Redireciona para salvarDocumentoView se estiver na view
    const view = document.getElementById('view-editar-documento');
    if (view && !view.classList.contains('hidden')) {
        return salvarDocumentoView();
    }
    
    // Se ainda está usando o modal antigo (deprecated - não deve acontecer mais)
    alert('Por favor, use a nova tela de edição de documentos.');
    console.warn('Tentativa de usar modal deprecated de documentos');
    return;
};

// Função antiga para compatibilidade (mantida apenas por segurança)
const salvarDocumentoOld = async () => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para salvar documentos.');
        return;
    }
    
    if (!documentoEditor) {
        alert('Editor não inicializado. Por favor, feche e abra o modal novamente.');
        console.error('Editor não inicializado ao tentar salvar');
        return;
    }
    
    const titulo = document.getElementById('documento-titulo').value.trim();
    if (!titulo) {
        alert('O título do documento é obrigatório.');
        return;
    }
    
    let conteudo;
    try {
        conteudo = documentoEditor.getMarkdown();
    } catch (error) {
        console.error('Erro ao obter conteúdo do editor:', error);
        alert('Erro ao obter conteúdo do editor. Por favor, tente novamente.');
        return;
    }
    
    const timestamp = Timestamp.now();
    const modal = document.getElementById('modal-documento-independente');
    const bibliotecaIdFromModal = modal?.dataset.bibliotecaId || null;
    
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
            if (!currentUser || !currentUser.uid) {
                alert('Você precisa estar autenticado para criar documentos.');
                return;
            }
            
            const tipo = bibliotecaIdFromModal ? 'biblioteca' : 'independente';
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: tipo,
                criadoEm: timestamp,
                atualizadoEm: timestamp,
                criadoPor: currentUser.uid, // Sempre usar o UID do usuário logado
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
        
        // Força atualização da lista se estiver na aba correta
        if (documentosAbaAtiva === 'independente') {
            renderizarListaDocumentosIndependentes();
        }
    } catch (e) {
        console.error('Erro ao salvar documento:', e);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar o documento.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar documentos. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        alert(mensagemErro);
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
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para criar bibliotecas.');
        return;
    }
    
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
            criadoPor: currentUser.uid // Sempre usar o UID do usuário logado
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
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar a biblioteca.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar bibliotecas. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        alert(mensagemErro);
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

// Redireciona para usar a view ao invés do modal
const abrirModalDocumentoBiblioteca = async (documentoId, bibliotecaId) => {
    abrirViewDocumento(documentoId, bibliotecaId);
};

// Função antiga mantida por compatibilidade (não deve ser usada)
const abrirModalDocumentoBibliotecaOld = async (documentoId, bibliotecaId) => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        alert('Você precisa estar autenticado para criar ou editar documentos.');
        return;
    }
    
    // Verificar se Toast UI Editor está disponível
    let ToastUIEditor = null;
    if (typeof toastui !== 'undefined' && toastui.Editor) {
        ToastUIEditor = toastui.Editor;
    } else if (typeof window.toastui !== 'undefined' && window.toastui.Editor) {
        ToastUIEditor = window.toastui.Editor;
    } else if (typeof Editor !== 'undefined') {
        // Tenta o namespace global direto
        ToastUIEditor = Editor;
    } else {
        alert('Editor Markdown não está disponível. Por favor, recarregue a página.');
        console.error('Toast UI Editor não está carregado');
        return;
    }
    
    // Similar ao abrirModalDocumento mas com tipo 'biblioteca'
    const modal = document.getElementById('modal-documento-independente');
    const form = document.getElementById('form-documento-independente');
    const container = document.getElementById('documento-md-editor-container');
    
    if (!modal || !form || !container) {
        alert('Erro ao abrir modal de documento. Elementos não encontrados.');
        console.error('Elementos do modal não encontrados:', { modal, form, container });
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
            
            try {
                documentoEditor = new ToastUIEditor({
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
            } catch (editorError) {
                console.error('Erro ao inicializar ToastUI Editor:', editorError);
                alert('Erro ao inicializar o editor. Por favor, tente novamente.');
                return;
            }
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
            
            try {
                documentoEditor = new ToastUIEditor({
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
            } catch (editorError) {
                console.error('Erro ao inicializar ToastUI Editor:', editorError);
                alert('Erro ao inicializar o editor. Por favor, tente novamente.');
                return;
            }
        }
        
        // Armazena bibliotecaId para uso no salvar
        modal.dataset.bibliotecaId = bibliotecaId;
        modal.classList.remove('hidden');
    } catch (error) {
        console.error('Erro ao inicializar editor ou buscar documento:', error);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Erro ao carregar documento.';
        if (error.message) {
            mensagemErro = `Erro ao carregar documento: ${error.message}`;
        }
        
        alert(mensagemErro);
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
        await exportarDocumentoPDFLegacy(documentoId, tituloDocumento);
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

const exportarDocumentoPDFLegacy = async (documentoId, tituloDocumento) => {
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

    
    // Atalhos de teclado
    document.addEventListener('keydown', (e) => {
        const view = document.getElementById('view-editar-documento');
        if (!view || view.classList.contains('hidden')) return;
        
        // Ctrl+S ou Cmd+S - Salvar
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            salvarDocumentoView();
        }
        
        // Esc - Voltar
        if (e.key === 'Escape') {
            fecharViewDocumento();
        }
    });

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
            const code = (e && e.code) ? String(e.code) : '';
            let msg = 'Falha no login. Verifique suas credenciais.';
            if (code.includes('auth/invalid-email')) msg = 'Email inválido.';
            else if (code.includes('auth/user-disabled')) msg = 'Usuário desativado.';
            else if (code.includes('auth/user-not-found')) msg = 'Usuário não encontrado.';
            else if (code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) {
                msg = 'Email ou senha incorretos. Verifique suas credenciais.';
            }
            else if (code.includes('auth/too-many-requests')) msg = 'Muitas tentativas. Tente novamente mais tarde.';
            else if (code.includes('auth/network-request-failed')) msg = 'Falha de rede. Verifique sua conexão.';
            else if (code.includes('auth/unauthorized-domain')) msg = 'Domínio não autorizado no Firebase (adicione localhost nas configurações).';
            errBox.textContent = msg;
            errBox.classList.remove('hidden');
        }
        btnLogin.disabled = false; btnSignup.disabled = false;
        btnLogin.textContent = 'Entrar';
    });
    document.getElementById('btn-signup').addEventListener('click', () => {
        const viewLogin = document.getElementById('view-login');
        const viewSignup = document.getElementById('view-signup');
        if (viewLogin) viewLogin.classList.add('hidden');
        if (viewSignup) viewSignup.classList.remove('hidden');
        // Pré-preencher email, se já digitado
        const email = document.getElementById('login-email')?.value?.trim() || '';
        const signupEmail = document.getElementById('signup-email');
        if (signupEmail && email) signupEmail.value = email;
    });

    // ===== Recuperação de Senha =====
    document.getElementById('btn-forgot').addEventListener('click', () => {
        const viewLogin = document.getElementById('view-login');
        const viewForgot = document.getElementById('view-forgot-password');
        if (viewLogin) viewLogin.classList.add('hidden');
        if (viewForgot) viewForgot.classList.remove('hidden');
        // Limpar campo de email ao abrir view
        const forgotEmail = document.getElementById('forgot-email');
        if (forgotEmail) forgotEmail.value = '';
        // Limpar mensagens
        const errBox = document.getElementById('forgot-error');
        const okBox = document.getElementById('forgot-success');
        const emailErr = document.getElementById('forgot-email-error');
        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');
        if (emailErr) emailErr.classList.add('hidden');
    });

    document.getElementById('btn-forgot-back').addEventListener('click', () => {
        const viewLogin = document.getElementById('view-login');
        const viewForgot = document.getElementById('view-forgot-password');
        if (viewForgot) viewForgot.classList.add('hidden');
        if (viewLogin) viewLogin.classList.remove('hidden');
    });

    const formForgotPassword = document.getElementById('form-forgot-password');
    if (formForgotPassword) formForgotPassword.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        const errBox = document.getElementById('forgot-error');
        const okBox = document.getElementById('forgot-success');
        const emailErr = document.getElementById('forgot-email-error');
        const btn = document.getElementById('btn-forgot-submit');
        
        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');
        if (emailErr) emailErr.classList.add('hidden');

        if (!validarFormatoEmail(email)) {
            if (emailErr) {
                emailErr.textContent = 'Email inválido. Por favor, verifique o formato.';
                emailErr.classList.remove('hidden');
            }
            return;
        }

        if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }
        try {
            // Firebase valida se o email existe ao tentar enviar
            await sendPasswordResetEmail(auth, email);
            if (okBox) {
                okBox.textContent = 'Um link para redefinição de senha foi enviado para o seu email. Verifique sua caixa de entrada.';
                okBox.classList.remove('hidden');
            }
            // Limpar campo após sucesso
            const forgotEmailInput = document.getElementById('forgot-email');
            if (forgotEmailInput) forgotEmailInput.value = '';
        } catch (error) {
            console.error('Erro ao enviar email de recuperação:', error);
            const code = (error && error.code) ? String(error.code) : '';
            let msg = 'Erro ao enviar email de recuperação. Tente novamente.';
            if (code.includes('auth/user-not-found')) {
                msg = 'E-mail não encontrado. Verifique o endereço informado.';
            } else if (code.includes('auth/invalid-email')) {
                msg = 'Email inválido.';
            } else if (code.includes('auth/too-many-requests')) {
                msg = 'Muitas tentativas. Tente novamente mais tarde.';
            } else if (code.includes('auth/network-request-failed')) {
                msg = 'Falha de rede. Verifique sua conexão.';
            }
            if (errBox) { errBox.textContent = msg; errBox.classList.remove('hidden'); }
        }
        if (btn) { btn.disabled = false; btn.textContent = 'Enviar link de recuperação'; }
    });

    // ===== Redefinição de Senha (quando usuário clica no link do email) =====
    // Verificar se há código de redefinição na URL ao carregar a página
    (() => {
        const urlParams = new URLSearchParams(window.location.search);
        const actionCode = urlParams.get('oobCode');
        const mode = urlParams.get('mode');
        
        if (actionCode && mode === 'resetPassword') {
            // Mostrar view de redefinição
            const viewReset = document.getElementById('view-reset-password');
            const viewLogin = document.getElementById('view-login');
            const viewSignup = document.getElementById('view-signup');
            const viewForgot = document.getElementById('view-forgot-password');
            if (viewReset) viewReset.classList.remove('hidden');
            if (viewLogin) viewLogin.classList.add('hidden');
            if (viewSignup) viewSignup.classList.add('hidden');
            if (viewForgot) viewForgot.classList.add('hidden');
            
            // Validar código
            verifyPasswordResetCode(auth, actionCode).then(() => {
                // Código válido, usuário pode redefinir senha
                window.resetPasswordCode = actionCode;
            }).catch((error) => {
                console.error('Erro ao verificar código de redefinição:', error);
                const resetErr = document.getElementById('reset-error');
                if (resetErr) {
                    resetErr.textContent = 'Link inválido ou expirado. Solicite um novo link de recuperação.';
                    resetErr.classList.remove('hidden');
                }
            });
        }
    })();

    // Função para validar senha na view de redefinição
    const atualizarRegrasResetSenha = () => {
        const pw = document.getElementById('reset-password')?.value || '';
        const confirm = document.getElementById('reset-password-confirm')?.value || '';
        const ruleLen = document.getElementById('reset-rule-length');
        const ruleSpec = document.getElementById('reset-rule-special');
        const ruleNum = document.getElementById('reset-rule-number');
        const ruleLet = document.getElementById('reset-rule-letter');
        const confirmHint = document.getElementById('reset-confirm-hint');
        const btn = document.getElementById('btn-reset-submit');

        const setClass = (el, ok) => {
            if (!el) return;
            el.classList.toggle('text-green-600', ok);
            el.classList.toggle('text-gray-600', !ok);
        };
        setClass(ruleLen, pw.length >= 8);
        setClass(ruleSpec, /[^A-Za-z0-9]/.test(pw));
        setClass(ruleNum, /\d/.test(pw));
        setClass(ruleLet, /[A-Za-z]/.test(pw));

        const senhasIguais = confirm.length > 0 && pw === confirm;
        if (confirmHint) {
            const mostrar = confirm.length > 0 && pw !== confirm;
            confirmHint.textContent = mostrar ? 'As senhas não conferem.' : '';
            confirmHint.classList.toggle('hidden', !mostrar);
        }
        const ok = atendeRequisitos(pw) && senhasIguais;
        if (btn) btn.disabled = !ok;
    };

    const resetPw = document.getElementById('reset-password');
    const resetPwC = document.getElementById('reset-password-confirm');
    if (resetPw) resetPw.addEventListener('input', atualizarRegrasResetSenha);
    if (resetPwC) resetPwC.addEventListener('input', atualizarRegrasResetSenha);

    document.getElementById('btn-reset-back').addEventListener('click', () => {
        const viewReset = document.getElementById('view-reset-password');
        const viewLogin = document.getElementById('view-login');
        if (viewReset) viewReset.classList.add('hidden');
        if (viewLogin) viewLogin.classList.remove('hidden');
        // Limpar URL
        window.history.replaceState({}, document.title, window.location.pathname);
        window.resetPasswordCode = null;
    });

    const formResetPassword = document.getElementById('form-reset-password');
    if (formResetPassword) formResetPassword.addEventListener('submit', async (e) => {
        e.preventDefault();
        const urlParamsSubmit = new URLSearchParams(window.location.search);
        const code = window.resetPasswordCode || urlParamsSubmit.get('oobCode');
        const pw = document.getElementById('reset-password').value;
        const confirm = document.getElementById('reset-password-confirm').value;
        const errBox = document.getElementById('reset-error');
        const okBox = document.getElementById('reset-success');
        const btn = document.getElementById('btn-reset-submit');

        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');

        if (!code) {
            if (errBox) {
                errBox.textContent = 'Código de redefinição não encontrado. Solicite um novo link.';
                errBox.classList.remove('hidden');
            }
            return;
        }

        if (pw !== confirm) {
            if (errBox) {
                errBox.textContent = 'As senhas não conferem.';
                errBox.classList.remove('hidden');
            }
            return;
        }

        if (!atendeRequisitos(pw)) {
            if (errBox) {
                errBox.textContent = 'A senha não atende aos requisitos.';
                errBox.classList.remove('hidden');
            }
            return;
        }

        if (btn) { btn.disabled = true; btn.textContent = 'Redefinindo...'; }
        try {
            await confirmPasswordReset(auth, code, pw);
            if (okBox) {
                okBox.textContent = 'Senha redefinida com sucesso! Redirecionando para login...';
                okBox.classList.remove('hidden');
            }
            // Limpar URL e redirecionar após 2 segundos
            setTimeout(() => {
                window.history.replaceState({}, document.title, window.location.pathname);
                const viewReset = document.getElementById('view-reset-password');
                const viewLogin = document.getElementById('view-login');
                if (viewReset) viewReset.classList.add('hidden');
                if (viewLogin) viewLogin.classList.remove('hidden');
                window.resetPasswordCode = null;
            }, 2000);
        } catch (error) {
            console.error('Erro ao redefinir senha:', error);
            const codeErr = (error && error.code) ? String(error.code) : '';
            let msg = 'Erro ao redefinir senha. Tente novamente.';
            if (codeErr.includes('auth/expired-action-code')) {
                msg = 'Link expirado. Solicite um novo link de recuperação.';
            } else if (codeErr.includes('auth/invalid-action-code')) {
                msg = 'Link inválido. Solicite um novo link de recuperação.';
            } else if (codeErr.includes('auth/weak-password')) {
                msg = 'A senha não atende aos requisitos mínimos.';
            }
            if (errBox) { errBox.textContent = msg; errBox.classList.remove('hidden'); }
        }
        if (btn) { btn.disabled = false; btn.textContent = 'Redefinir senha'; }
    });

    // ===== Signup view: validação e submissão =====
    const validarFormatoEmail = (email) => {
        if (!email || email.trim() === '') return false;
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email.trim());
    };

    const atendeRequisitos = (s) => {
        if (!s) return false;
        const hasMin = s.length >= 8;
        const hasLetter = /[A-Za-z]/.test(s);
        const hasNumber = /\d/.test(s);
        const hasSpecial = /[^A-Za-z0-9]/.test(s);
        return hasMin && hasLetter && hasNumber && hasSpecial;
    };

    const atualizarRegrasSenha = () => {
        const email = document.getElementById('signup-email')?.value?.trim() || '';
        const pw = document.getElementById('signup-password')?.value || '';
        const confirmInput = document.getElementById('signup-password-confirm');
        const confirm = confirmInput?.value || '';
        const emailError = document.getElementById('signup-email-error');
        const emailInput = document.getElementById('signup-email');
        const ruleLen = document.getElementById('rule-length');
        const ruleSpec = document.getElementById('rule-special');
        const ruleNum = document.getElementById('rule-number');
        const ruleLet = document.getElementById('rule-letter');
        const confirmHint = document.getElementById('signup-confirm-hint');
        
        // Validação de formato de email
        const emailValido = email === '' || validarFormatoEmail(email);
        if (emailInput) {
            const invalido = email.length > 0 && !emailValido;
            emailInput.setAttribute('aria-invalid', invalido ? 'true' : 'false');
            emailInput.classList.toggle('border-red-500', invalido);
        }
        if (emailError) {
            const mostrar = email.length > 0 && !emailValido;
            emailError.textContent = mostrar ? 'Email inválido. Por favor, verifique o formato.' : '';
            emailError.classList.toggle('hidden', !mostrar);
        }

        const setClass = (el, ok) => {
            if (!el) return;
            el.classList.toggle('text-green-600', ok);
            el.classList.toggle('text-gray-600', !ok);
        };
        setClass(ruleLen, pw.length >= 8);
        setClass(ruleSpec, /[^A-Za-z0-9]/.test(pw));
        setClass(ruleNum, /\d/.test(pw));
        setClass(ruleLet, /[A-Za-z]/.test(pw));

        const btnCreate = document.getElementById('btn-signup-create');
        const senhasIguais = confirm.length > 0 && pw === confirm;
        if (confirmInput) {
            const invalida = confirm.length > 0 && !senhasIguais;
            confirmInput.setAttribute('aria-invalid', invalida ? 'true' : 'false');
            confirmInput.classList.toggle('border-red-500', invalida);
        }
        if (confirmHint) {
            const mostrar = confirm.length > 0 && pw !== confirm;
            confirmHint.textContent = mostrar ? 'As senhas não conferem.' : '';
            confirmHint.classList.toggle('hidden', !mostrar);
        }
        // Botão só habilita se email válido, senha atende requisitos e senhas conferem
        const ok = emailValido && email.length > 0 && atendeRequisitos(pw) && senhasIguais;
        if (btnCreate) btnCreate.disabled = !ok;
    };

    // Função auxiliar para limpar mensagens de erro e sucesso
    const limparMensagensErro = () => {
        const errBox = document.getElementById('signup-error');
        const okBox = document.getElementById('signup-success');
        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');
    };

    // Limpar mensagens de erro quando usuário começar a digitar em qualquer campo
    const signupEmail = document.getElementById('signup-email');
    const signupPw = document.getElementById('signup-password');
    const signupPwC = document.getElementById('signup-password-confirm');
    
    if (signupEmail) signupEmail.addEventListener('input', () => {
        limparMensagensErro();
        atualizarRegrasSenha();
    });
    if (signupPw) signupPw.addEventListener('input', () => {
        limparMensagensErro();
        atualizarRegrasSenha();
    });
    if (signupPwC) signupPwC.addEventListener('input', () => {
        limparMensagensErro();
        atualizarRegrasSenha();
    });

    const btnGoLogin = document.getElementById('btn-go-login');
    if (btnGoLogin) btnGoLogin.addEventListener('click', () => {
        const viewLogin = document.getElementById('view-login');
        const viewSignup = document.getElementById('view-signup');
        if (viewSignup) viewSignup.classList.add('hidden');
        if (viewLogin) viewLogin.classList.remove('hidden');
        const errBox = document.getElementById('signup-error');
        const okBox = document.getElementById('signup-success');
        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');
    });

    const formSignup = document.getElementById('form-signup');
    if (formSignup) formSignup.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('signup-email').value.trim();
        const pw = document.getElementById('signup-password').value;
        const confirm = document.getElementById('signup-password-confirm').value;
        const errBox = document.getElementById('signup-error');
        const okBox = document.getElementById('signup-success');
        const btn = document.getElementById('btn-signup-create');
        if (errBox) errBox.classList.add('hidden');
        if (okBox) okBox.classList.add('hidden');

        if (pw !== confirm) {
            if (errBox) { errBox.textContent = 'As senhas não conferem.'; errBox.classList.remove('hidden'); }
            return;
        }
        if (!atendeRequisitos(pw)) {
            if (errBox) { errBox.textContent = 'A senha não atende aos requisitos.'; errBox.classList.remove('hidden'); }
            return;
        }
        if (!validarFormatoEmail(email)) {
            if (errBox) { errBox.textContent = 'Email inválido. Por favor, verifique o formato.'; errBox.classList.remove('hidden'); }
            return;
        }
        if (btn) { btn.disabled = true; btn.textContent = 'Verificando...'; }
        // Verificar se email já existe antes de criar conta
        try {
            const methods = await fetchSignInMethodsForEmail(auth, email);
            if (methods && methods.length > 0) {
                if (errBox) {
                    errBox.textContent = 'Este email já está cadastrado. Faça login para acessar sua conta.';
                    errBox.classList.remove('hidden');
                }
                if (btn) { btn.disabled = false; btn.textContent = 'Criar conta'; }
                return;
            }
        } catch (checkErr) {
            // Se houver erro ao verificar, não criar conta (pode ser erro de rede ou email já existe)
            console.warn('Erro ao verificar email existente:', checkErr);
            if (errBox) {
                errBox.textContent = 'Não foi possível verificar o email. Tente novamente ou faça login se já possui conta.';
                errBox.classList.remove('hidden');
            }
            if (btn) { btn.disabled = false; btn.textContent = 'Criar conta'; }
            return;
        }
        if (btn) { btn.disabled = true; btn.textContent = 'Criando...'; }
        try {
            const cred = await createUserWithEmailAndPassword(auth, email, pw);
            await ensureUserProfile(cred.user);
            // Fazer signOut imediatamente após criação para garantir autenticação explícita
            await signOut(auth);
            if (okBox) { okBox.textContent = 'Conta criada com sucesso! Faça login para continuar.'; okBox.classList.remove('hidden'); }
            // Limpar formulário de signup
            const formSignup = document.getElementById('form-signup');
            if (formSignup) formSignup.reset();
            // Redirecionar para tela de login após breve delay
            setTimeout(() => {
                const viewSignup = document.getElementById('view-signup');
                const viewLogin = document.getElementById('view-login');
                if (viewSignup) viewSignup.classList.add('hidden');
                if (viewLogin) viewLogin.classList.remove('hidden');
                // Pré-preencher email no login
                const loginEmail = document.getElementById('login-email');
                if (loginEmail) loginEmail.value = email;
                // Limpar mensagens de sucesso/erro
                if (okBox) okBox.classList.add('hidden');
                if (errBox) errBox.classList.add('hidden');
            }, 1500);
        } catch (e) {
            console.error(e);
            const code = (e && e.code) ? String(e.code) : '';
            let msg = 'Falha ao criar conta.';
            if (code.includes('auth/invalid-email')) msg = 'Email inválido.';
            else if (code.includes('auth/email-already-in-use')) {
                msg = 'Este email já está cadastrado. Faça login para acessar sua conta.';
            } else if (code.includes('auth/weak-password')) msg = 'A senha deve atender: mínimo 8, 1 letra, 1 número e 1 caractere especial.';
            else if (code.includes('auth/operation-not-allowed')) msg = 'Operação não permitida para criação de conta.';
            else if (code.includes('auth/network-request-failed')) msg = 'Falha de rede. Verifique sua conexão.';
            if (errBox) { errBox.textContent = msg; errBox.classList.remove('hidden'); }
            if (btn) { btn.disabled = false; btn.textContent = 'Criar conta'; }
        }
        if (btn) { btn.disabled = false; btn.textContent = 'Criar conta'; }
    });
    document.getElementById('btn-google').addEventListener('click', async () => {
        const errBox = document.getElementById('login-error');
        if (errBox) errBox.classList.add('hidden');
        try {
            const provider = new GoogleAuthProvider();
            const cred = await signInWithPopup(auth, provider);
            await ensureUserProfile(cred.user);
        } catch (e) {
            console.error(e);
            const code = (e && e.code) ? String(e.code) : '';
            // Trata caso de email já existir com outro provedor
            if (code.includes('auth/account-exists-with-different-credential')) {
                const email = e && e.customData && e.customData.email ? e.customData.email : '';
                const pendingCred = GoogleAuthProvider.credentialFromError ? GoogleAuthProvider.credentialFromError(e) : null;
                try {
                    if (!email) throw new Error('Email não disponível para resolver conflito de credenciais.');
                    const methods = await fetchSignInMethodsForEmail(auth, email);
                    if (methods && methods.includes('password')) {
                        // Opção 1: orientar login por senha
                        const desejaVincular = window.confirm('Já existe uma conta com este email usando senha.\nVocê deseja vincular sua conta Google a essa conta agora?');
                        if (!desejaVincular) {
                            if (errBox) {
                                errBox.textContent = 'Faça login com email e senha para acessar. Você poderá vincular o Google depois nas configurações.';
                                errBox.classList.remove('hidden');
                            }
                            return;
                        }
                        // Solicita a senha atual para autenticar e então vincular a credencial Google pendente
                        const pw = window.prompt('Para vincular, digite sua senha atual:');
                        if (!pw) {
                            if (errBox) {
                                errBox.textContent = 'Vinculação cancelada. Faça login com email e senha para continuar.';
                                errBox.classList.remove('hidden');
                            }
                            return;
                        }
                        await signInWithEmailAndPassword(auth, email, pw);
                        if (pendingCred) {
                            await linkWithCredential(auth.currentUser, pendingCred);
                        }
                        if (errBox) errBox.classList.add('hidden');
                        // Perfil garantido após linking
                        if (auth.currentUser) await ensureUserProfile(auth.currentUser);
                        return;
                    } else {
                        // Outro provedor: orientar usuário
                        if (errBox) {
                            errBox.textContent = 'Este email já está vinculado a outro provedor. Faça login com o provedor original e vincule o Google nas configurações.';
                            errBox.classList.remove('hidden');
                        }
                        return;
                    }
                } catch (resolveErr) {
                    console.error('Erro ao resolver conta existente:', resolveErr);
                    if (errBox) {
                        errBox.textContent = 'Não foi possível vincular sua conta Google. Faça login com email e senha e tente vincular nas configurações.';
                        errBox.classList.remove('hidden');
                    }
                    return;
                }
            }
            if (errBox) {
                errBox.textContent = 'Falha no login com Google.';
                errBox.classList.remove('hidden');
            }
        }
    });
    document.getElementById('btn-logout').addEventListener('click', async () => {
        try { await signOut(auth); } catch (e) { console.error(e); }
    });

    // Função auxiliar para mostrar mensagem de erro/sucesso
    const mostrarMensagemSettings = (mensagem, tipo = 'error') => {
        const msgDiv = document.getElementById('settings-message');
        msgDiv.className = tipo === 'error' 
            ? 'mb-4 p-3 rounded-lg text-sm bg-red-50 text-red-700 border border-red-200'
            : 'mb-4 p-3 rounded-lg text-sm bg-green-50 text-green-700 border border-green-200';
        msgDiv.textContent = mensagem;
        msgDiv.classList.remove('hidden');
        
        // Scroll para o topo do modal
        msgDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    const ocultarMensagemSettings = () => {
        document.getElementById('settings-message').classList.add('hidden');
    };

    // Função auxiliar para mostrar/ocultar erros de campo
    const mostrarErroCampo = (campoId, mensagem) => {
        const errorEl = document.getElementById(`${campoId}-error`);
        const campoEl = document.getElementById(campoId);
        if (errorEl && campoEl) {
            errorEl.textContent = mensagem;
            errorEl.classList.remove('hidden');
            campoEl.classList.add('border-red-500');
        }
    };

    const limparErroCampo = (campoId) => {
        const errorEl = document.getElementById(`${campoId}-error`);
        const campoEl = document.getElementById(campoId);
        if (errorEl) errorEl.classList.add('hidden');
        if (campoEl) campoEl.classList.remove('border-red-500');
    };

    const limparTodosErros = () => {
        ['settings-novo-email', 'settings-confirmar-email', 'settings-senha-email', 
         'settings-senha-atual', 'settings-nova-senha', 'settings-confirmar-senha'].forEach(limparErroCampo);
    };

    // Função para preencher campos do modal de configurações
    const preencherConfiguracoes = () => {
        if (!currentUser) return;
        
        // Preencher email atual
        const emailAtualInput = document.getElementById('settings-email-atual');
        if (emailAtualInput && currentUser.email) {
            emailAtualInput.value = currentUser.email;
        }
        
        // Preencher Time ID
        const teamIdInput = document.getElementById('settings-team-id');
        if (teamIdInput && currentUserProfile && currentUserProfile.teamId) {
            teamIdInput.value = currentUserProfile.teamId;
        } else if (teamIdInput) {
            teamIdInput.value = '';
        }
    };

    // 21. Settings modal
    document.getElementById('btn-open-settings').addEventListener('click', () => {
        if (!currentUserProfile) { alert('Faça login.'); return; }
        preencherConfiguracoes();
        limparTodosErros();
        ocultarMensagemSettings();
        // Limpar campos de email e senha
        document.getElementById('settings-novo-email').value = '';
        document.getElementById('settings-confirmar-email').value = '';
        document.getElementById('settings-senha-email').value = '';
        document.getElementById('settings-senha-atual').value = '';
        document.getElementById('settings-nova-senha').value = '';
        document.getElementById('settings-confirmar-senha').value = '';
        document.getElementById('modal-settings').classList.remove('hidden');
    });

    document.getElementById('btn-cancelar-settings').addEventListener('click', () => {
        document.getElementById('modal-settings').classList.add('hidden');
        limparTodosErros();
        ocultarMensagemSettings();
    });

    document.getElementById('btn-salvar-settings').addEventListener('click', async () => {
        if (!currentUser) return;
        
        const btnSalvar = document.getElementById('btn-salvar-settings');
        const loadingText = document.getElementById('settings-loading-text');
        const loadingSpinner = document.getElementById('settings-loading-spinner');
        
        // Desabilita botão e mostra loading
        btnSalvar.disabled = true;
        loadingText.classList.add('hidden');
        loadingSpinner.classList.remove('hidden');
        
        limparTodosErros();
        ocultarMensagemSettings();
        
        try {
            let alteracoesRealizadas = false;
            let erros = [];
            
            // Obter valores dos campos
            const novoEmail = document.getElementById('settings-novo-email').value.trim();
            const confirmacaoEmail = document.getElementById('settings-confirmar-email').value.trim();
            const senhaEmail = document.getElementById('settings-senha-email').value;
            const senhaAtual = document.getElementById('settings-senha-atual').value;
            const novaSenha = document.getElementById('settings-nova-senha').value;
            const confirmacaoSenha = document.getElementById('settings-confirmar-senha').value;
            const teamId = document.getElementById('settings-team-id').value.trim() || null;
            
            // Verificar se há alteração de email
            if (novoEmail || confirmacaoEmail || senhaEmail) {
                if (!novoEmail) {
                    mostrarErroCampo('settings-novo-email', 'Novo email é obrigatório');
                    erros.push('Novo email é obrigatório');
                } else if (!validarEmail(novoEmail)) {
                    mostrarErroCampo('settings-novo-email', 'Email inválido');
                    erros.push('Email inválido');
                }
                
                if (!confirmacaoEmail) {
                    mostrarErroCampo('settings-confirmar-email', 'Confirmação de email é obrigatória');
                    erros.push('Confirmação de email é obrigatória');
                } else if (!validarConfirmacaoEmail(novoEmail, confirmacaoEmail)) {
                    mostrarErroCampo('settings-confirmar-email', 'Os emails não coincidem');
                    erros.push('Os emails não coincidem');
                }
                
                if (!senhaEmail) {
                    mostrarErroCampo('settings-senha-email', 'Senha atual é obrigatória para alterar email');
                    erros.push('Senha atual é obrigatória para alterar email');
                }
                
                if (erros.length === 0 && novoEmail && confirmacaoEmail && senhaEmail) {
                    try {
                        await alterarEmail(novoEmail, confirmacaoEmail, senhaEmail);
                        alteracoesRealizadas = true;
                        // Limpar campos de email
                        document.getElementById('settings-novo-email').value = '';
                        document.getElementById('settings-confirmar-email').value = '';
                        document.getElementById('settings-senha-email').value = '';
                        // Atualizar email atual exibido
                        preencherConfiguracoes();
                    } catch (e) {
                        console.error('Erro ao alterar email:', e);
                        if (e.code === 'auth/email-already-in-use') {
                            mostrarErroCampo('settings-novo-email', 'Este email já está em uso');
                            erros.push('Este email já está em uso');
                        } else if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
                            mostrarErroCampo('settings-senha-email', 'Senha atual incorreta');
                            erros.push('Senha atual incorreta');
                        } else {
                            mostrarErroCampo('settings-novo-email', e.message || 'Erro ao alterar email');
                            erros.push(e.message || 'Erro ao alterar email');
                        }
                    }
                }
            }
            
            // Verificar se há alteração de senha
            if (novaSenha || confirmacaoSenha || senhaAtual) {
                if (!senhaAtual) {
                    mostrarErroCampo('settings-senha-atual', 'Senha atual é obrigatória');
                    erros.push('Senha atual é obrigatória');
                }
                
                if (!novaSenha) {
                    mostrarErroCampo('settings-nova-senha', 'Nova senha é obrigatória');
                    erros.push('Nova senha é obrigatória');
                } else if (!validarSenha(novaSenha)) {
                    mostrarErroCampo('settings-nova-senha', 'A senha deve ter pelo menos 6 caracteres');
                    erros.push('A senha deve ter pelo menos 6 caracteres');
                }
                
                if (!confirmacaoSenha) {
                    mostrarErroCampo('settings-confirmar-senha', 'Confirmação de senha é obrigatória');
                    erros.push('Confirmação de senha é obrigatória');
                } else if (!validarConfirmacaoSenha(novaSenha, confirmacaoSenha)) {
                    mostrarErroCampo('settings-confirmar-senha', 'As senhas não coincidem');
                    erros.push('As senhas não coincidem');
                }
                
                if (erros.length === 0 && novaSenha && confirmacaoSenha && senhaAtual) {
                    try {
                        await alterarSenha(novaSenha, confirmacaoSenha, senhaAtual);
                        alteracoesRealizadas = true;
                        // Limpar campos de senha
                        document.getElementById('settings-senha-atual').value = '';
                        document.getElementById('settings-nova-senha').value = '';
                        document.getElementById('settings-confirmar-senha').value = '';
                    } catch (e) {
                        console.error('Erro ao alterar senha:', e);
                        if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
                            mostrarErroCampo('settings-senha-atual', 'Senha atual incorreta');
                            erros.push('Senha atual incorreta');
                        } else if (e.code === 'auth/weak-password') {
                            mostrarErroCampo('settings-nova-senha', 'A senha é muito fraca');
                            erros.push('A senha é muito fraca');
                        } else {
                            mostrarErroCampo('settings-nova-senha', e.message || 'Erro ao alterar senha');
                            erros.push(e.message || 'Erro ao alterar senha');
                        }
                    }
                }
            }
            
            // Atualizar Time ID (se alterado)
            if (currentUserProfile && currentUserProfile.teamId !== teamId) {
                try {
                    await setDoc(doc(db, USERS_COLLECTION, currentUser.uid), {
                        ...currentUserProfile,
                        teamId
                    }, { merge: true });
                    await loadCurrentUserProfile();
                    alteracoesRealizadas = true;
                    // Reaplica filtro
                    renderizarUI();
                    if (!document.getElementById('view-dashboard').classList.contains('hidden')) {
                        renderizarDashboard();
                    }
                } catch (e) {
                    console.error('Erro ao atualizar Time ID:', e);
                    erros.push('Erro ao atualizar Time ID');
                }
            }
            
            // Feedback final
            if (erros.length > 0) {
                mostrarMensagemSettings(erros.join('. '), 'error');
            } else if (alteracoesRealizadas) {
                mostrarMensagemSettings('Configurações salvas com sucesso!', 'success');
                setTimeout(() => {
                    document.getElementById('modal-settings').classList.add('hidden');
                    limparTodosErros();
                    ocultarMensagemSettings();
                }, 2000);
            } else {
                mostrarMensagemSettings('Nenhuma alteração foi feita.', 'error');
            }
            
        } catch (e) {
            console.error('Erro ao salvar configurações:', e);
            mostrarMensagemSettings('Erro inesperado ao salvar configurações.', 'error');
        } finally {
            // Reabilita botão e esconde loading
            btnSalvar.disabled = false;
            loadingText.classList.remove('hidden');
            loadingSpinner.classList.add('hidden');
        }
    });

    // 22. Toggle mostrar senha (login)
    document.getElementById('btn-toggle-password').addEventListener('click', () => {
        const input = document.getElementById('login-password');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        document.getElementById('btn-toggle-password').textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
    // 23. Toggle mostrar senhas nas configurações
    document.getElementById('btn-toggle-senha-email').addEventListener('click', () => {
        const input = document.getElementById('settings-senha-email');
        const btn = document.getElementById('btn-toggle-senha-email');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        btn.textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
    document.getElementById('btn-toggle-senha-atual').addEventListener('click', () => {
        const input = document.getElementById('settings-senha-atual');
        const btn = document.getElementById('btn-toggle-senha-atual');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        btn.textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
    document.getElementById('btn-toggle-nova-senha').addEventListener('click', () => {
        const input = document.getElementById('settings-nova-senha');
        const btn = document.getElementById('btn-toggle-nova-senha');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        btn.textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
    document.getElementById('btn-toggle-confirmar-senha').addEventListener('click', () => {
        const input = document.getElementById('settings-confirmar-senha');
        const btn = document.getElementById('btn-toggle-confirmar-senha');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        btn.textContent = isPwd ? 'Ocultar' : 'Mostrar';
    });
    
    // 24. Validação em tempo real nos campos de configurações
    document.getElementById('settings-novo-email').addEventListener('blur', () => {
        const valor = document.getElementById('settings-novo-email').value.trim();
        if (valor && !validarEmail(valor)) {
            mostrarErroCampo('settings-novo-email', 'Email inválido');
        } else {
            limparErroCampo('settings-novo-email');
        }
    });
    
    document.getElementById('settings-confirmar-email').addEventListener('blur', () => {
        const novoEmail = document.getElementById('settings-novo-email').value.trim();
        const confirmacao = document.getElementById('settings-confirmar-email').value.trim();
        if (confirmacao && !validarConfirmacaoEmail(novoEmail, confirmacao)) {
            mostrarErroCampo('settings-confirmar-email', 'Os emails não coincidem');
        } else {
            limparErroCampo('settings-confirmar-email');
        }
    });
    
    document.getElementById('settings-nova-senha').addEventListener('blur', () => {
        const valor = document.getElementById('settings-nova-senha').value;
        if (valor && !validarSenha(valor)) {
            mostrarErroCampo('settings-nova-senha', 'A senha deve ter pelo menos 6 caracteres');
        } else {
            limparErroCampo('settings-nova-senha');
        }
    });
    
    document.getElementById('settings-confirmar-senha').addEventListener('blur', () => {
        const novaSenha = document.getElementById('settings-nova-senha').value;
        const confirmacao = document.getElementById('settings-confirmar-senha').value;
        if (confirmacao && !validarConfirmacaoSenha(novaSenha, confirmacao)) {
            mostrarErroCampo('settings-confirmar-senha', 'As senhas não coincidem');
        } else {
            limparErroCampo('settings-confirmar-senha');
        }
    });
    
});