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

const STATUS_MAP = {
    'Pendente': { label: 'Pendente', color: 'bg-gray-400', text: 'text-gray-800', border: 'border-gray-500' },
    'Aprovado': { label: 'Aprovado', color: 'bg-green-500', text: 'text-green-800', border: 'border-green-500' },
    'Falhou':   { label: 'Falhou',   color: 'bg-red-500',   text: 'text-red-800',   border: 'border-red-500' },
};

let estado = []; // Array de Sprints sincronizado com o Firestore
let sprintSelecionadaId = null;
let tarefaSelecionadaId = null;
let tarefasViewMode = 'grid'; // 'grid' | 'list'
let currentUser = null;
let currentUserProfile = null; // { uid, displayName, email, teamId, roles[] }
let chartStatus = null;
let chartSprints = null;
let releaseEditor = null; // Instância do EasyMDE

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
        return;
    }

    if (!tarefaId) {
        console.error('Tarefa ID não informado');
        alert('Erro: Tarefa não selecionada.');
        return;
    }

    try {
        const tarefasAtualizadas = sprint.tarefas.map(tarefa => {
            if (tarefa.id !== tarefaId) return tarefa; // Retorna tarefa inalterada se não for a selecionada

            let cenariosAtualizados;
            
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
        newList.innerHTML = '<li class="p-3 text-gray-500 text-sm">Nenhuma sprint encontrada</li>';
        return;
    }

    estado.forEach(sprint => {
        const item = document.createElement('li');
        const isActive = sprint.id === sprintSelecionadaId;
        
        item.className = `p-3 rounded-lg cursor-pointer transition duration-150 text-gray-700 hover:bg-indigo-50 ${
            isActive ? 'bg-indigo-100 text-indigo-800 font-medium border-l-4 border-indigo-500 shadow-sm' : ''
        }`;
        item.textContent = sprint.nome;
        item.dataset.sprintId = sprint.id;
        newList.appendChild(item);
    });
};

const renderizarTarefas = () => {
    const grid = document.getElementById('grid-tarefas');
    const titulo = document.getElementById('titulo-sprint-selecionada');
    const btnAddTarefa = document.getElementById('btn-adicionar-tarefa');
    const btnExcluirSprint = document.getElementById('btn-excluir-sprint');
    const btnOpenRelease = document.getElementById('btn-open-release');
    grid.innerHTML = ''; 

    if (!sprintSelecionadaId) {
        titulo.textContent = 'Selecione uma Sprint para visualizar as Tarefas';
        btnAddTarefa.disabled = true;
        btnAddTarefa.classList.add('opacity-50');
        btnExcluirSprint.disabled = true;
        btnExcluirSprint.classList.add('opacity-50');
        btnOpenRelease.disabled = true;
        btnOpenRelease.classList.add('opacity-50');
        document.getElementById('resumo-sprint').classList.add('hidden');
        return;
    }

    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint) return;

    titulo.textContent = `Tarefas da Sprint: ${sprint.nome}`;
    btnAddTarefa.disabled = false;
    btnAddTarefa.classList.remove('opacity-50');
    btnExcluirSprint.disabled = false;
    btnExcluirSprint.classList.remove('opacity-50');
    btnOpenRelease.disabled = false;
    btnOpenRelease.classList.remove('opacity-50');
    
    let cenariosDaSprint = [];
    sprint.tarefas.forEach(t => cenariosDaSprint.push(...t.cenarios));
    const resumoSprint = calcularResumoStatus(cenariosDaSprint);
    renderizarGraficoResumo(resumoSprint);


    if (tarefasViewMode === 'list') {
        renderizarTarefasLista(sprint);
        return;
    }

    sprint.tarefas.forEach(tarefa => {
        const resumoTarefa = calcularResumoStatus(tarefa.cenarios);
        const total = resumoTarefa.total;

        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg shadow-md p-5 border-l-4 border-blue-500 cursor-pointer hover:shadow-lg transition duration-200';
        card.innerHTML = `
            <h4 class="font-bold text-lg mb-2 text-blue-700">${tarefa.titulo}</h4>
            <p class="text-sm text-gray-500 mb-3">ID: ${tarefa.id}</p>
            <div class="space-y-1 text-sm">
                <p><strong>Total Cenários:</strong> ${total}</p>
                <p class="text-green-600"><strong>Aprovados:</strong> ${resumoTarefa.counts['Aprovado']}</p>
                <p class="text-red-600"><strong>Falhas:</strong> ${resumoTarefa.counts['Falhou']}</p>
                <p class="text-gray-600"><strong>Pendentes:</strong> ${resumoTarefa.counts['Pendente']}</p>
            </div>
            <div class="mt-4 flex space-x-2">
                <button class="flex-1 text-center text-indigo-600 hover:text-indigo-800 font-medium text-sm" data-tarefa-id="${tarefa.id}">
                    Ver Cenários (${total}) →
                </button>
                <button class="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-xs" data-export-tarefa-id="${tarefa.id}" title="Exportar Cenários">
                    📥 Exportar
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

const renderizarTarefasLista = (sprint) => {
    const grid = document.getElementById('grid-tarefas');
    const container = document.createElement('div');
    container.className = 'bg-white rounded-lg shadow-md divide-y divide-gray-100 w-full';

    if (sprint.tarefas.length === 0) {
        grid.innerHTML = '<div class="text-gray-500">Nenhuma tarefa nesta Sprint.</div>';
        return;
    }

    sprint.tarefas.forEach(tarefa => {
        const resumoTarefa = calcularResumoStatus(tarefa.cenarios);
        const total = resumoTarefa.total;
        const row = document.createElement('div');
        row.className = 'p-4 hover:bg-gray-50 cursor-pointer';
        row.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex-1 cursor-pointer">
                    <div class="font-semibold text-gray-800">${tarefa.titulo}</div>
                    <div class="text-xs text-gray-500 mt-0.5">ID: ${tarefa.id}</div>
                </div>
                <div class="flex items-center space-x-4 text-sm">
                    <div>Total: ${total}</div>
                    <div class="text-green-600">Aprovados: ${resumoTarefa.counts['Aprovado']}</div>
                    <div class="text-red-600">Falhas: ${resumoTarefa.counts['Falhou']}</div>
                    <div class="text-gray-600">Pendentes: ${resumoTarefa.counts['Pendente']}</div>
                </div>
                <button class="ml-4 px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-xs" data-export-tarefa-list-id="${tarefa.id}" title="Exportar Cenários">
                    📥 Exportar
                </button>
            </div>
        `;
        row.querySelector('.flex-1').addEventListener('click', () => selecionarTarefa(tarefa.id, tarefa.titulo));
        row.querySelector('[data-export-tarefa-list-id]').addEventListener('click', (e) => {
            e.stopPropagation();
            exportarTarefa(sprint.id, tarefa.id);
        });
        container.appendChild(row);
    });

    grid.appendChild(container);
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
        item.className = 'bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition duration-150 cursor-pointer';
        item.innerHTML = `
            <div class="flex justify-between items-start">
                <p class="font-bold text-sm text-indigo-700">${cenario.id}</p>
                <div class="flex space-x-2 items-center">
                    <button data-id="${cenario.id}" class="btn-excluir-cenario-lista text-red-400 hover:text-red-600 transition" title="Excluir Cenário">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                    ${getStatusBadge(cenario.status)}
                </div>
            </div>
            <p class="mt-1 font-medium text-gray-800">${cenario.titulo}</p>
            <p class="text-xs text-gray-500 truncate mt-1">Funcionalidade: ${cenario.funcionalidade}</p>
            <button class="mt-2 text-xs text-blue-500 hover:text-blue-700 font-medium btn-detalhes-cenario" data-id="${cenario.id}">
                Detalhes/Editar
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
        list.innerHTML = '<div class="py-4 text-center text-gray-500">Nenhuma sprint ativa</div>';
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
        const row = document.createElement('div');
        row.className = 'py-3 flex items-center justify-between';
        row.innerHTML = `
            <div>
                <div class="font-medium text-gray-800">${s.nome}</div>
                <div class="text-xs text-gray-500">Tarefas: ${(s.tarefas||[]).length} • Cenários: ${cenTotal}</div>
            </div>
            <div class="flex items-center space-x-3 text-sm">
                <div class="text-green-600">Aprovados: ${cenOk}</div>
                <div class="text-red-600">Falhas: ${cenFail}</div>
                <div class="text-gray-600">Pendentes: ${cenPend}</div>
            </div>
        `;
        list.appendChild(row);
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
    const login = document.getElementById('view-login');
    const header = document.querySelector('header');
    if (!app || !dash || !login) return;
    const isAuthed = !!currentUser;
    if (!isAuthed) {
        // Sem autenticação, só login visível
        app.classList.add('hidden');
        dash.classList.add('hidden');
        login.classList.remove('hidden');
        if (header) header.classList.add('hidden');
        return;
    }
    // Autenticado: mostra header e a view solicitada
    if (header) header.classList.remove('hidden');
    app.classList.add('hidden');
    dash.classList.add('hidden');
    login.classList.add('hidden');
    if (view === 'app') app.classList.remove('hidden');
    if (view === 'dashboard') { dash.classList.remove('hidden'); renderizarDashboard(); }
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
    mostrarView('app');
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
    const modal = document.getElementById('modal-cenario');
    const form = document.getElementById('form-cenario');
    const btnExcluir = document.getElementById('btn-excluir-cenario');
    const previewDiv = document.getElementById('preview-evidencia');
    const imgPreview = document.getElementById('img-evidencia');
    
    form.reset();
    document.getElementById('cenario-id').value = '';
    document.getElementById('cenario-gherkin').value = ''; // Limpa campo Gherkin
    previewDiv.classList.add('hidden');
    imgPreview.src = '';
    btnExcluir.dataset.cenarioId = '';
    btnExcluir.classList.add('hidden');
    btnExcluir.disabled = true;


    if (cenarioId) {
        document.getElementById('modal-titulo').textContent = 'Editar Cenário de Teste';
        const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
        if (!cenario) return;

        document.getElementById('cenario-id').value = cenario.id;
        document.getElementById('cenario-funcionalidade').value = cenario.funcionalidade;
        document.getElementById('cenario-titulo').value = cenario.titulo;
        document.getElementById('cenario-passos').value = cenario.passos;
        document.getElementById('cenario-resultado').value = cenario.resultadoEsperado;
        document.getElementById('cenario-gherkin').value = cenario.gherkin || '';
        document.getElementById('cenario-status').value = cenario.status;
        document.getElementById('cenario-observacao').value = cenario.observacao;
        
        document.getElementById('cenario-evidencia-data').value = cenario.evidencia || '';
        if (cenario.evidencia) {
            const imgEl = document.getElementById('img-evidencia');
            const videoEl = document.getElementById('video-evidencia');
            // Detecta se é vídeo (base64 começa com data:video) ou imagem
            if (cenario.evidencia.startsWith('data:video/')) {
                imgEl.classList.add('hidden');
                videoEl.src = cenario.evidencia;
                videoEl.classList.remove('hidden');
            } else {
                videoEl.classList.add('hidden');
                imgEl.src = cenario.evidencia;
                imgEl.classList.remove('hidden');
            }
            previewDiv.classList.remove('hidden');
        }

        btnExcluir.dataset.cenarioId = cenario.id;
        btnExcluir.classList.remove('hidden');
        btnExcluir.disabled = false;

    } else {
        document.getElementById('modal-titulo').textContent = 'Criar Novo Cenário de Teste';
        document.getElementById('cenario-status').value = 'Pendente';
        // Define valor padrão para Gherkin ao criar novo cenário
        document.getElementById('cenario-gherkin').value = 'Feature: Nome da funcionalidade\nScenario: Nome do cenário\n  Given um contexto\n  When uma ação\n  Then um resultado esperado';
    }

    modal.classList.remove('hidden');
};

const fecharModalCenario = () => {
    document.getElementById('modal-cenario').classList.add('hidden');
    document.getElementById('cenario-evidencia-file').value = '';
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
// Manual de liberações (Markdown)
// ===============================
const abrirModalRelease = () => {
    const modal = document.getElementById('modal-release');
    const container = document.getElementById('release-md-editor-container');
    const sprint = getSprint(sprintSelecionadaId);
    const md = (sprint && sprint.releaseNotes) ? sprint.releaseNotes : '';
    
    // Limpa container se houver conteúdo anterior
    container.innerHTML = '<textarea></textarea>';
    
    // Inicializa EasyMDE se ainda não foi criado ou recria
    if (releaseEditor) {
        releaseEditor.toTextArea();
        releaseEditor = null;
    }
    
    releaseEditor = new EasyMDE({
        element: container.querySelector('textarea'),
        placeholder: '# Notas de versão\n\n## Sprint X\n\n- Item 1\n- Item 2',
        spellChecker: false,
        status: ['lines', 'words', 'cursor'],
        toolbar: ['bold', 'italic', 'strikethrough', '|',
                 'heading-1', 'heading-2', 'heading-3', '|',
                 'code', 'quote', 'unordered-list', 'ordered-list', '|',
                 'link', 'image', 'table', '|',
                 'preview', 'side-by-side', 'fullscreen', '|',
                 'guide'],
        minHeight: '400px',
        initialValue: md
    });
    
    modal.classList.remove('hidden');
};

const fecharModalRelease = () => {
    document.getElementById('modal-release').classList.add('hidden');
};

const salvarReleaseNotes = async () => {
    if (!releaseEditor) return;
    const md = releaseEditor.value();
    try {
        await updateDoc(doc(db, SPRINT_COLLECTION, sprintSelecionadaId), {
            releaseNotes: md
        });
        fecharModalRelease();
    } catch (e) {
        console.error('Erro ao salvar release notes:', e);
        alert('Não foi possível salvar o manual.');
    }
};

const exportarMarkdown = () => {
    if (!releaseEditor) return;
    const md = releaseEditor.value();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'release-notes.md';
    a.click();
    URL.revokeObjectURL(url);
};

const exportarPDF = () => {
    if (!releaseEditor) return;
    const md = releaseEditor.value();
    const html = window.marked ? window.marked.parse(md) : md.replace(/\n/g, '<br/>');
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Release Notes</title>
        <style>body{font-family: Arial, sans-serif; padding: 24px; max-width: 800px; margin: 0 auto;} h1,h2,h3{color:#1f2937}</style>
    </head><body>${html}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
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
        // Cria arquivo ZIP
        const zip = new JSZip();
        const folder = zip.folder('auditoria');

        // 1. Gera PDF com todos os cenários
        if (window.jspdf && window.jspdf.jsPDF) {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            let yPos = 20;
            const pageHeight = doc.internal.pageSize.height;

            doc.setFontSize(16);
            doc.text(`Auditoria - ${sprint.nome}`, 14, yPos);
            yPos += 10;
            doc.setFontSize(12);
            doc.text(`Tarefa: ${tarefa.titulo}`, 14, yPos);
            yPos += 5;
            doc.text(`Exportado em: ${new Date().toLocaleString('pt-BR')}`, 14, yPos);
            yPos += 10;

            tarefa.cenarios.forEach((c, idx) => {
                if (yPos > pageHeight - 30) {
                    doc.addPage();
                    yPos = 20;
                }
                doc.setFontSize(14);
                doc.text(`${idx + 1}. ${c.id} - ${c.titulo}`, 14, yPos);
                yPos += 7;
                doc.setFontSize(10);
                doc.text(`Funcionalidade: ${c.funcionalidade || 'N/A'}`, 14, yPos);
                yPos += 5;
                doc.text(`Status: ${c.status || 'Pendente'}`, 14, yPos);
                yPos += 5;
                
                if (c.passos) {
                    doc.text('Passos:', 14, yPos);
                    yPos += 5;
                    const passos = doc.splitTextToSize(c.passos, 180);
                    doc.text(passos, 14, yPos);
                    yPos += passos.length * 5;
                }
                
                if (c.resultadoEsperado) {
                    doc.text('Resultado Esperado:', 14, yPos);
                    yPos += 5;
                    const resultado = doc.splitTextToSize(c.resultadoEsperado, 180);
                    doc.text(resultado, 14, yPos);
                    yPos += resultado.length * 5;
                }
                
                if (c.gherkin) {
                    doc.text('Gherkin:', 14, yPos);
                    yPos += 5;
                    const gherkin = doc.splitTextToSize(c.gherkin, 180);
                    doc.text(gherkin, 14, yPos);
                    yPos += gherkin.length * 5;
                }
                
                if (c.observacao) {
                    doc.text(`Observação: ${c.observacao}`, 14, yPos);
                    yPos += 5;
                }
                
                if (c.evidencia) {
                    doc.text('✓ Evidência anexada', 14, yPos);
                    yPos += 5;
                }
                
                yPos += 5;
            });

            const pdfBlob = doc.output('blob');
            folder.file('relatorio-auditoria.pdf', pdfBlob);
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
        a.download = `auditoria-${sprint.nome.replace(/[^a-z0-9]/gi, '_')}-${tarefa.titulo.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.zip`;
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
    document.getElementById('form-cenario').addEventListener('submit', (e) => {
        e.preventDefault();

        const dadosCenario = {
            id: document.getElementById('cenario-id').value, 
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
            salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, dadosCenario).then(() => {
                fecharModalCenario();
            }).catch(e => {
                console.error('Erro ao salvar:', e);
            });
        } else {
            alert('Erro: Nenhuma Sprint ou Tarefa selecionada.');
        }
    });
    
    // 11. Evento: Cancelar Modal Cenário
    document.getElementById('btn-cancelar-cenario').addEventListener('click', fecharModalCenario);

    // 12. Evento: Submit Nova Sprint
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

    // 16. Toggle Grid/Lista
    document.getElementById('btn-view-grid').addEventListener('click', () => {
        tarefasViewMode = 'grid';
        renderizarTarefas();
    });
    document.getElementById('btn-view-list').addEventListener('click', () => {
        tarefasViewMode = 'list';
        renderizarTarefas();
    });

    // 17. Manual de liberações
    document.getElementById('btn-open-release').addEventListener('click', () => {
        if (!sprintSelecionadaId) return;
        abrirModalRelease();
    });

    // 18. Eventos do modal de release
    document.getElementById('btn-cancelar-release').addEventListener('click', fecharModalRelease);
    document.getElementById('btn-salvar-release').addEventListener('click', salvarReleaseNotes);
    document.getElementById('btn-export-md').addEventListener('click', (e) => { e.preventDefault(); exportarMarkdown(); });
    document.getElementById('btn-export-pdf').addEventListener('click', (e) => { e.preventDefault(); exportarPDF(); });

    // 19. Navegação App / Dashboard
    document.getElementById('btn-open-dashboard').addEventListener('click', () => mostrarView('dashboard'));
    document.getElementById('btn-open-app').addEventListener('click', () => mostrarView('app'));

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