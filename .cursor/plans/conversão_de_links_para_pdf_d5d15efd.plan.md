---
name: Conversão de Links para PDF
overview: Implementar funcionalidade para baixar imagens e vídeos de links do Google Drive e outros serviços de armazenamento, convertê-los e incluí-los na exportação de PDF. Também criar uma nova exportação de PDF dedicada apenas para evidências de teste, onde cada evidência é exibida com seu título junto à imagem.
todos:
  - id: criar-funcoes-deteccao
    content: Criar funções de detecção de serviços (Google Drive, OneDrive, etc.) e conversão de URLs para download
    status: pending
  - id: criar-funcao-download
    content: Criar função baixarArquivoDeLink com suporte a frontend e preparação para backend
    status: pending
    dependencies:
      - criar-funcoes-deteccao
  - id: criar-funcao-video-frame
    content: Criar função videoToImage para converter vídeos em frames (reutilizar lógica do plano existente)
    status: pending
  - id: criar-processar-links
    content: Criar função processarLinksParaImagens que orquestra download e conversão de links
    status: pending
    dependencies:
      - criar-funcao-download
      - criar-funcao-video-frame
  - id: modificar-exportar-tarefa-pdf
    content: Modificar exportarTarefaPDF para processar links e adicionar imagens ao PDF
    status: pending
    dependencies:
      - criar-processar-links
  - id: modificar-exportar-cenario-pdf
    content: Modificar exportarCenarioPDF para processar links e adicionar imagens ao PDF
    status: pending
    dependencies:
      - criar-processar-links
  - id: adicionar-tratamento-erros
    content: Adicionar tratamento robusto de erros (CORS, timeout, links inválidos) com fallback para texto
    status: pending
    dependencies:
      - modificar-exportar-tarefa-pdf
      - modificar-exportar-cenario-pdf
  - id: adicionar-indicador-progresso
    content: Adicionar modal de progresso durante processamento de links (opcional, mas recomendado)
    status: pending
    dependencies:
      - modificar-exportar-tarefa-pdf
  - id: criar-funcao-processar-arquivos
    content: Criar função processarArquivosParaImagens para processar evidências de arquivo (base64) e converter vídeos em frames
    status: pending
    dependencies:
      - criar-funcao-video-frame
  - id: criar-exportar-evidencias-pdf
    content: Criar função exportarEvidenciasPDF que exporta apenas evidências (links e arquivos) com título de cada imagem
    status: pending
    dependencies:
      - criar-processar-links
      - criar-funcao-processar-arquivos
  - id: adicionar-botao-exportar-evidencias
    content: Adicionar botão na interface para exportar apenas evidências em PDF
    status: pending
    dependencies:
      - criar-exportar-evidencias-pdf
---

# Con

versão de Links de Driver para Imagens/Vídeos no PDF

## Objetivo

1. Permitir que links de evidências (Google Drive, OneDrive, Dropbox, links diretos) sejam automaticamente baixados, convertidos e incluídos como imagens no PDF exportado, melhorando a visualização das evidências no documento.
2. Criar uma nova funcionalidade de exportação de PDF dedicada exclusivamente para evidências de teste, onde cada evidência (tanto de links quanto de arquivos) é exibida com seu título junto à imagem, facilitando a visualização e organização das evidências de teste.

## Contexto Atual

- O sistema já suporta evidências do tipo `'link'` que são apenas exibidas como texto no PDF
- Existe função `exportarTarefaPDF` em [script.js](script.js) (linha 10428) que processa links de evidência
- Existe função `exportarCenarioPDF` em [script.js](script.js) (linha 14848) que também processa links
- Há planos pendentes para incluir evidências de arquivo (base64) no PDF
- A função `normalizarEvidencias` (linha 9939) já normaliza o formato das evidências

## Arquitetura da Solução

```mermaid
flowchart TD
    A[Exportar PDF] --> B[Processar Evidências]
    B --> C{Tipo de Evidência?}
    C -->|Link| D[Detectar Serviço]
    C -->|Arquivo| E[Usar Base64 Direto]
    D --> F{Google Drive?}
    D --> G{OneDrive?}
    D --> H{Link Direto?}
    F --> I[Converter para Download]
    G --> J[Converter para Download]
    H --> K[Usar URL Direta]
    I --> L[Tentar Download Frontend]
    J --> L
    K --> L
    L --> M{Sucesso?}
    M -->|Sim| N{Tipo Arquivo?}
    M -->|Não| O[Fallback Backend]
    O --> N
    N -->|Imagem| P[Adicionar ao PDF]
    N -->|Vídeo| Q[Converter para Frame]
    Q --> P
    E --> P
    P --> R[Finalizar PDF]
```



## Implementação

### 1. Criar Funções Utilitárias de Detecção e Conversão de Links

**Arquivo:** [script.js](script.js) - Após a função `normalizarEvidencias` (após linha 9960)Criar funções para:

- Detectar tipo de serviço (Google Drive, OneDrive, Dropbox, link direto)
- Converter links de visualização para links de download
- Detectar tipo de arquivo (imagem/vídeo) pela URL ou extensão
```javascript
/**
                * Detecta o tipo de serviço de armazenamento baseado na URL
                * @param {string} url - URL a ser analisada
                * @returns {string} Tipo do serviço: 'google_drive', 'onedrive', 'dropbox', 'direct'
 */
function detectarTipoServico(url) {
    if (url.includes('drive.google.com')) return 'google_drive';
    if (url.includes('onedrive.live.com') || url.includes('1drv.ms')) return 'onedrive';
    if (url.includes('dropbox.com')) return 'dropbox';
    return 'direct';
}

/**
                * Converte link do Google Drive para link de download direto
                * @param {string} url - URL do Google Drive
                * @returns {string} URL de download direto
 */
function converterGoogleDriveParaDownload(url) {
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match) {
        return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
    return url;
}

/**
                * Converte link do OneDrive para link de download direto
                * @param {string} url - URL do OneDrive
                * @returns {string} URL de download direto
 */
function converterOneDriveParaDownload(url) {
    // OneDrive requer conversão específica
    if (url.includes('1drv.ms')) {
        // Link curto precisa ser expandido primeiro
        return url; // Será tratado no download
    }
    if (url.includes('onedrive.live.com')) {
        // Converter link de visualização para download
        return url.replace('/redir?', '/download?');
    }
    return url;
}

/**
                * Detecta se a URL aponta para imagem ou vídeo
                * @param {string} url - URL a ser analisada
                * @returns {string} 'imagem', 'video' ou 'desconhecido'
 */
function detectarTipoArquivo(url) {
    const extensoesImagem = /\.(jpg|jpeg|png|gif|bmp|webp|svg)(\?|$)/i;
    const extensoesVideo = /\.(mp4|webm|ogg|mov|avi)(\?|$)/i;
    
    if (extensoesImagem.test(url)) return 'imagem';
    if (extensoesVideo.test(url)) return 'video';
    
    // Tentar detectar pelo Content-Type se disponível
    return 'desconhecido';
}
```




### 2. Criar Função de Download de Arquivos

**Arquivo:** [script.js](script.js) - Após as funções de detecçãoCriar função assíncrona que:

- Tenta baixar no frontend primeiro
- Tem fallback para backend/proxy se disponível
- Trata erros de CORS
- Converte blob para data URL
```javascript
/**
                * Baixa arquivo de uma URL e converte para data URL
                * @param {string} url - URL do arquivo
                * @param {string} tipoServico - Tipo do serviço detectado
                * @returns {Promise<{dados: string, tipo: string, nome: string}>} Objeto com data URL, tipo e nome
 */
async function baixarArquivoDeLink(url, tipoServico) {
    try {
        // Converter URL para download se necessário
        let downloadUrl = url;
        if (tipoServico === 'google_drive') {
            downloadUrl = converterGoogleDriveParaDownload(url);
        } else if (tipoServico === 'onedrive') {
            downloadUrl = converterOneDriveParaDownload(url);
        }
        
        // Tentar download no frontend
        try {
            const response = await fetch(downloadUrl, {
                mode: 'cors',
                credentials: 'omit'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const blob = await response.blob();
            const tipoArquivo = detectarTipoArquivo(url) || 
                               (blob.type.startsWith('image/') ? 'imagem' : 
                                blob.type.startsWith('video/') ? 'video' : 'desconhecido');
            
            // Converter blob para data URL
            const dataUrl = await blobParaDataURL(blob);
            
            return {
                dados: dataUrl,
                tipo: tipoArquivo,
                nome: obterNomeArquivo(url) || `arquivo.${tipoArquivo === 'imagem' ? 'jpg' : 'mp4'}`
            };
        } catch (frontendError) {
            // Se falhar no frontend, tentar backend (se configurado)
            console.warn('Falha no download frontend, tentando backend:', frontendError);
            
            // TODO: Implementar chamada para backend/proxy se disponível
            // const backendUrl = `/api/download?url=${encodeURIComponent(url)}`;
            // const response = await fetch(backendUrl);
            
            throw frontendError; // Por enquanto, apenas propaga o erro
        }
    } catch (error) {
        console.error('Erro ao baixar arquivo:', error);
        return null;
    }
}

/**
                * Converte Blob para Data URL
                * @param {Blob} blob - Blob a ser convertido
                * @returns {Promise<string>} Data URL
 */
function blobParaDataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

/**
                * Extrai nome do arquivo da URL
                * @param {string} url - URL do arquivo
                * @returns {string} Nome do arquivo ou string vazia
 */
function obterNomeArquivo(url) {
    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname;
        const nome = pathname.split('/').pop();
        return nome || '';
    } catch {
        return '';
    }
}
```




### 3. Criar Função de Conversão de Vídeo para Frame

**Arquivo:** [script.js](script.js) - Após função de downloadReutilizar lógica do plano existente para converter vídeos em frames:

```javascript
/**
                * Converte vídeo (data URL) em imagem (frame)
                * @param {string} videoDataURL - Data URL do vídeo
                * @param {number} frameTime - Tempo do frame em segundos (padrão: 0)
                * @returns {Promise<string>} Data URL da imagem
 */
async function videoToImage(videoDataURL, frameTime = 0) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.preload = 'auto';
        video.muted = true; // Necessário para autoplay em alguns navegadores
        
        const timeout = setTimeout(() => {
            reject(new Error('Timeout ao carregar vídeo'));
        }, 30000); // 30 segundos
        
        video.onloadedmetadata = () => {
            video.currentTime = Math.min(frameTime, video.duration || 0);
        };
        
        video.onseeked = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0);
                const imageDataURL = canvas.toDataURL('image/png');
                clearTimeout(timeout);
                resolve(imageDataURL);
            } catch (error) {
                clearTimeout(timeout);
                reject(error);
            }
        };
        
        video.onerror = (e) => {
            clearTimeout(timeout);
            reject(new Error('Erro ao carregar vídeo'));
        };
        
        video.src = videoDataURL;
    });
}
```



### 4. Criar Função para Processar Evidências de Link e Converter em Imagens

**Arquivo:** [script.js](script.js) - Após função de conversão de vídeoCriar função que processa links e retorna imagens prontas para PDF:

```javascript
/**
                * Processa evidências de link e converte em imagens para PDF
                * @param {Array} linksEvidencia - Array de evidências do tipo 'link'
                * @returns {Promise<Array>} Array de objetos {imagem: dataURL, titulo: string, erro: string|null}
 */
async function processarLinksParaImagens(linksEvidencia) {
    const resultados = [];
    
    for (const link of linksEvidencia) {
        const url = link.dados || link.url || link.link || '';
        if (!url) continue;
        
        const titulo = link.titulo || link.nome || 'Evidência';
        const tipoServico = detectarTipoServico(url);
        const tipoArquivoEsperado = detectarTipoArquivo(url);
        
        // Pular se não for imagem ou vídeo conhecido
        if (tipoArquivoEsperado === 'desconhecido') {
            resultados.push({
                imagem: null,
                titulo: titulo,
                erro: 'Tipo de arquivo não suportado',
                url: url
            });
            continue;
        }
        
        try {
            const arquivo = await baixarArquivoDeLink(url, tipoServico);
            
            if (!arquivo) {
                resultados.push({
                    imagem: null,
                    titulo: titulo,
                    erro: 'Não foi possível baixar o arquivo',
                    url: url
                });
                continue;
            }
            
            let imagemDataURL = arquivo.dados;
            
            // Se for vídeo, converter para frame
            if (arquivo.tipo === 'video' || tipoArquivoEsperado === 'video') {
                try {
                    imagemDataURL = await videoToImage(arquivo.dados);
                } catch (videoError) {
                    console.error('Erro ao converter vídeo:', videoError);
                    resultados.push({
                        imagem: null,
                        titulo: titulo,
                        erro: 'Erro ao converter vídeo para imagem',
                        url: url
                    });
                    continue;
                }
            }
            
            resultados.push({
                imagem: imagemDataURL,
                titulo: titulo,
                erro: null,
                url: url
            });
        } catch (error) {
            console.error(`Erro ao processar link ${url}:`, error);
            resultados.push({
                imagem: null,
                titulo: titulo,
                erro: error.message || 'Erro desconhecido',
                url: url
            });
        }
    }
    
    return resultados;
}
```



### 5. Modificar Função `exportarTarefaPDF`

**Arquivo:** [script.js](script.js) - Função `exportarTarefaPDF` (linha 10428)Modificar para processar links e adicionar imagens ao PDF:

1. Após processar links de evidência (após linha 10814)
2. Chamar `processarLinksParaImagens` para converter links em imagens
3. Adicionar seção "Evidence Images from Links:" no PDF
4. Inserir imagens usando `doc.addImage()` com redimensionamento apropriado
5. Tratar erros e mostrar mensagens quando não for possível baixar
```javascript
// Após linha 10814 - Links de Evidência

// Processar links e converter em imagens
const linksProcessados = await processarLinksParaImagens(linksEvidencia);
const imagensValidas = linksProcessados.filter(r => r.imagem && !r.erro);

if (imagensValidas.length > 0) {
    currentY += 3;
    if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 20;
    }
    
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text('Evidence Images from Links:', margin + 8, currentY);
    doc.setFont(undefined, 'normal');
    currentY += 6;
    
    for (const resultado of imagensValidas) {
        // Verificar espaço na página
        if (currentY > pageHeight - 100) {
            doc.addPage();
            currentY = 20;
        }
        
        // Título da imagem
        doc.setFontSize(8);
        doc.setFont(undefined, 'bold');
        doc.text(resultado.titulo + ':', margin + 10, currentY);
        currentY += 5;
        
        // Adicionar imagem ao PDF com redimensionamento
        try {
            const maxWidth = contentWidth - 20;
            const maxHeight = 150; // Altura máxima por imagem
            
            // Carregar imagem para obter dimensões
            const img = new Image();
            img.src = resultado.imagem;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });
            
            let imgWidth = img.width;
            let imgHeight = img.height;
            const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight, 1);
            imgWidth *= ratio;
            imgHeight *= ratio;
            
            // Verificar se precisa de nova página
            if (currentY + imgHeight > pageHeight - margin) {
                doc.addPage();
                currentY = 20;
            }
            
            doc.addImage(resultado.imagem, 'PNG', margin + 10, currentY, imgWidth, imgHeight);
            currentY += imgHeight + 5;
        } catch (imgError) {
            console.error('Erro ao adicionar imagem ao PDF:', imgError);
            doc.setFontSize(8);
            doc.setTextColor(colors.danger[0], colors.danger[1], colors.danger[2]);
            doc.text('(Erro ao carregar imagem)', margin + 10, currentY);
            currentY += 5;
        }
    }
}

// Mostrar links que falharam
const linksComErro = linksProcessados.filter(r => r.erro);
if (linksComErro.length > 0) {
    currentY += 3;
    if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 20;
    }
    
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(colors.danger[0], colors.danger[1], colors.danger[2]);
    doc.text('Links não processados:', margin + 8, currentY);
    currentY += 5;
    
    linksComErro.forEach(link => {
        if (currentY > pageHeight - 40) {
            doc.addPage();
            currentY = 20;
        }
        doc.setFont(undefined, 'normal');
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        doc.text(`${link.titulo}: ${link.erro}`, margin + 10, currentY);
        currentY += 4;
    });
}
```




### 6. Modificar Função `exportarCenarioPDF`

**Arquivo:** [script.js](script.js) - Função `exportarCenarioPDF` (linha 14848)Aplicar as mesmas modificações da função `exportarTarefaPDF`:

- Após processar links de evidência (após linha 15227)
- Adicionar processamento de links para imagens
- Incluir imagens no PDF com mesmo tratamento de erros

### 7. Criar Função para Processar Evidências de Arquivo

**Arquivo:** [script.js](script.js) - Após função `processarLinksParaImagens`Criar função que processa evidências do tipo `'arquivo'` (base64) e converte vídeos em frames:

```javascript
/**
    * Processa evidências de arquivo (base64) e converte em imagens para PDF
    * @param {Array} arquivosEvidencia - Array de evidências do tipo 'arquivo'
    * @returns {Promise<Array>} Array de objetos {imagem: dataURL, titulo: string, erro: string|null}
 */
async function processarArquivosParaImagens(arquivosEvidencia) {
    const resultados = [];
    
    for (const arquivo of arquivosEvidencia) {
        const titulo = arquivo.titulo || arquivo.nome || 'Evidência';
        const dados = arquivo.dados || '';
        
        if (!dados) {
            resultados.push({
                imagem: null,
                titulo: titulo,
                erro: 'Dados do arquivo não disponíveis'
            });
            continue;
        }
        
        try {
            // Verificar se é vídeo ou imagem
            const isVideo = arquivo.tipoArquivo === 'video' || dados.startsWith('data:video/');
            
            if (isVideo) {
                // Converter vídeo para frame
                try {
                    const imagemDataURL = await videoToImage(dados);
                    resultados.push({
                        imagem: imagemDataURL,
                        titulo: titulo,
                        erro: null
                    });
                } catch (videoError) {
                    console.error('Erro ao converter vídeo:', videoError);
                    resultados.push({
                        imagem: null,
                        titulo: titulo,
                        erro: 'Erro ao converter vídeo para imagem'
                    });
                }
            } else {
                // Usar imagem diretamente
                resultados.push({
                    imagem: dados,
                    titulo: titulo,
                    erro: null
                });
            }
        } catch (error) {
            console.error(`Erro ao processar arquivo ${titulo}:`, error);
            resultados.push({
                imagem: null,
                titulo: titulo,
                erro: error.message || 'Erro desconhecido'
            });
        }
    }
    
    return resultados;
}
```



### 8. Criar Função `exportarEvidenciasPDF`

**Arquivo:** [script.js](script.js) - Após função `exportarCenarioPDF`Criar nova função que exporta apenas evidências em PDF, focada exclusivamente nas imagens com seus títulos:

```javascript
/**
    * Exporta apenas evidências de teste em PDF
    * @param {string} sprintId - ID da sprint
    * @param {string} tarefaId - ID da tarefa (opcional, se não fornecido exporta de todos os cenários da tarefa)
    * @param {string} cenarioId - ID do cenário (opcional, se fornecido exporta apenas desse cenário)
 */
const exportarEvidenciasPDF = async (sprintId, tarefaId = null, cenarioId = null) => {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }

    // Verifica se jsPDF está disponível
    if (!window.jspdf || !window.jspdf.jsPDF) {
        mostrarModalErro('Biblioteca jsPDF não carregada. Não é possível exportar PDF.', 'Erro ao exportar');
        return;
    }

    try {
        // Coletar todas as evidências
        const todasEvidencias = [];
        
        if (cenarioId && tarefaId) {
            // Exportar apenas de um cenário específico
            const tarefa = getTarefa(sprintId, tarefaId);
            if (!tarefa) {
                mostrarModalErro('Tarefa não encontrada.');
                return;
            }
            const cenario = tarefa.cenarios?.find(c => c.id === cenarioId);
            if (!cenario) {
                mostrarModalErro('Cenário não encontrado.');
                return;
            }
            const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
            evidencias.forEach(ev => {
                todasEvidencias.push({
                    ...ev,
                    cenarioTitulo: cenario.titulo || 'Sem título',
                    tarefaTitulo: tarefa.titulo || 'Sem título'
                });
            });
        } else if (tarefaId) {
            // Exportar de todos os cenários de uma tarefa
            const tarefa = getTarefa(sprintId, tarefaId);
            if (!tarefa || !tarefa.cenarios) {
                mostrarModalErro('Tarefa não encontrada ou sem cenários.');
                return;
            }
            tarefa.cenarios.forEach(cenario => {
                const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
                evidencias.forEach(ev => {
                    todasEvidencias.push({
                        ...ev,
                        cenarioTitulo: cenario.titulo || 'Sem título',
                        tarefaTitulo: tarefa.titulo || 'Sem título'
                    });
                });
            });
        } else {
            // Exportar de todos os cenários de todas as tarefas da sprint
            sprint.tarefas.forEach(tarefa => {
                if (tarefa.cenarios) {
                    tarefa.cenarios.forEach(cenario => {
                        const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
                        evidencias.forEach(ev => {
                            todasEvidencias.push({
                                ...ev,
                                cenarioTitulo: cenario.titulo || 'Sem título',
                                tarefaTitulo: tarefa.titulo || 'Sem título'
                            });
                        });
                    });
                }
            });
        }

        if (todasEvidencias.length === 0) {
            mostrarModalAviso('Nenhuma evidência encontrada para exportar.', 'Sem evidências');
            return;
        }

        // Separar evidências por tipo
        const linksEvidencia = todasEvidencias.filter(e => e.tipo === 'link');
        const arquivosEvidencia = todasEvidencias.filter(e => e.tipo === 'arquivo');

        // Processar todas as evidências
        const [linksProcessados, arquivosProcessados] = await Promise.all([
            processarLinksParaImagens(linksEvidencia),
            processarArquivosParaImagens(arquivosEvidencia)
        ]);

        // Combinar resultados
        const todasImagens = [
            ...linksProcessados.filter(r => r.imagem && !r.erro),
            ...arquivosProcessados.filter(r => r.imagem && !r.erro)
        ];

        if (todasImagens.length === 0) {
            mostrarModalAviso('Nenhuma evidência pôde ser processada para exportação.', 'Erro ao processar');
            return;
        }

        // Criar PDF
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        const margin = 14;
        const contentWidth = pageWidth - (margin * 2);

        // Cores do tema
        const colors = {
            primary: [79, 70, 229],
            gray: [107, 114, 128],
            dark: [31, 41, 55],
            danger: [239, 68, 68]
        };

        // Cabeçalho
        doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.rect(0, 0, pageWidth, 50, 'F');
        
        doc.setFontSize(20);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text('Test Evidence', pageWidth / 2, 20, { align: 'center' });
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.text(`Sprint: ${sprint.nome}`, pageWidth / 2, 35, { align: 'center' });
        
        if (tarefaId) {
            const tarefa = getTarefa(sprintId, tarefaId);
            if (tarefa) {
                doc.text(`Task: ${tarefa.titulo}`, pageWidth / 2, 42, { align: 'center' });
            }
        }

        doc.setTextColor(0, 0, 0);
        
        // Linha divisória
        doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.setLineWidth(1);
        doc.line(margin, 55, pageWidth - margin, 55);

        let currentY = 65;

        // Informações da exportação
        doc.setFontSize(9);
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        doc.text(`Exported on: ${new Date().toLocaleString('en-US')}`, margin, currentY);
        doc.text(`Total evidence: ${todasImagens.length}`, margin, currentY + 5);
        currentY += 15;

        // Adicionar cada evidência com seu título
        for (let i = 0; i < todasImagens.length; i++) {
            const evidencia = todasImagens[i];
            
            // Verificar se precisa de nova página
            if (currentY > pageHeight - 120) {
                doc.addPage();
                currentY = 20;
            }

            // Título da evidência (em destaque)
            doc.setFontSize(11);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
            doc.text(`${i + 1}. ${evidencia.titulo}`, margin + 8, currentY);
            currentY += 8;

            // Informações adicionais (se disponíveis)
            if (evidencia.cenarioTitulo || evidencia.tarefaTitulo) {
                doc.setFontSize(8);
                doc.setFont(undefined, 'normal');
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                let infoText = '';
                if (evidencia.tarefaTitulo) infoText += `Task: ${evidencia.tarefaTitulo}`;
                if (evidencia.cenarioTitulo) {
                    if (infoText) infoText += ' | ';
                    infoText += `Scenario: ${evidencia.cenarioTitulo}`;
                }
                doc.text(infoText, margin + 8, currentY);
                currentY += 5;
            }

            // Adicionar imagem
            try {
                const maxWidth = contentWidth - 16;
                const maxHeight = 200; // Altura máxima por imagem

                // Carregar imagem para obter dimensões
                const img = new Image();
                img.src = evidencia.imagem;
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                });

                let imgWidth = img.width;
                let imgHeight = img.height;
                const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight, 1);
                imgWidth *= ratio;
                imgHeight *= ratio;

                // Verificar se precisa de nova página para a imagem
                if (currentY + imgHeight > pageHeight - margin) {
                    doc.addPage();
                    currentY = 20;
                }

                doc.addImage(evidencia.imagem, 'PNG', margin + 8, currentY, imgWidth, imgHeight);
                currentY += imgHeight + 10;
            } catch (imgError) {
                console.error('Erro ao adicionar imagem ao PDF:', imgError);
                doc.setFontSize(8);
                doc.setTextColor(colors.danger[0], colors.danger[1], colors.danger[2]);
                doc.text('(Erro ao carregar imagem)', margin + 8, currentY);
                currentY += 10;
            }
        }

        // Adicionar numeração de páginas
        const totalPages = doc.internal.pages.length - 1;
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(
                `Page ${i} of ${totalPages}`,
                pageWidth / 2,
                pageHeight - 10,
                { align: 'center' }
            );
        }

        // Salvar PDF
        let fileName = `Evidencias-Teste-${sanitizeFileName(sprint.nome)}`;
        if (tarefaId) {
            const tarefa = getTarefa(sprintId, tarefaId);
            if (tarefa) {
                fileName += `-${sanitizeFileName(tarefa.titulo)}`;
            }
        }
        if (cenarioId) {
            fileName += `-Cenario-${cenarioId}`;
        }
        fileName += '.pdf';
        
        doc.save(fileName);
        mostrarModalSucesso(`PDF de evidências exportado com sucesso!\n\n${todasImagens.length} evidência(s) exportada(s).`, 'Exportação Concluída');
    } catch (error) {
        console.error('Erro ao exportar PDF de evidências:', error);
        mostrarModalErro('Não foi possível exportar o PDF de evidências. Verifique a console para mais detalhes.');
    }
};
```



### 9. Adicionar Botão na Interface

**Arquivo:** [index.html](index.html)Adicionar botão para exportar apenas evidências:

1. **Na view de cenário** (sidebar, próximo ao botão "Exportar PDF"):

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Adicionar botão `btn-exportar-evidencias-pdf` após o botão de exportar PDF do cenário (após linha 2149)

2. **Na view de tarefa** (header, próximo aos outros botões de exportação):

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Adicionar botão `btn-exportar-evidencias-tarefa-pdf` após o botão de exportar PDF da tarefa (após linha 1225)

**Arquivo:** [script.js](script.js)Adicionar event listeners:

```javascript
// Event listener para exportar evidências do cenário
const btnExportarEvidenciasCenario = document.getElementById('btn-exportar-evidencias-pdf');
if (btnExportarEvidenciasCenario) {
    btnExportarEvidenciasCenario.addEventListener('click', () => {
        const sprintId = document.getElementById('sprint-selecionada-id')?.value;
        const tarefaId = document.getElementById('tarefa-selecionada-id')?.value;
        const cenarioId = document.getElementById('cenario-id-view')?.value;
        
        if (sprintId && tarefaId && cenarioId) {
            exportarEvidenciasPDF(sprintId, tarefaId, cenarioId);
        } else {
            mostrarModalErro('Informações do cenário não encontradas.');
        }
    });
}

// Event listener para exportar evidências da tarefa
const btnExportarEvidenciasTarefa = document.getElementById('btn-exportar-evidencias-tarefa-pdf');
if (btnExportarEvidenciasTarefa) {
    btnExportarEvidenciasTarefa.addEventListener('click', () => {
        const sprintId = document.getElementById('sprint-selecionada-id')?.value;
        const tarefaId = document.getElementById('tarefa-selecionada-id')?.value;
        
        if (sprintId && tarefaId) {
            exportarEvidenciasPDF(sprintId, tarefaId);
        } else {
            mostrarModalErro('Informações da tarefa não encontradas.');
        }
    });
}
```



### 10. Adicionar Indicador de Progresso

**Arquivo:** [script.js](script.js)Adicionar feedback visual durante o processamento de links:

- Mostrar modal de progresso ao iniciar exportação
- Atualizar progresso conforme links são processados
- Fechar modal ao concluir

## Tratamento de Erros

- Erros de CORS: Mostrar mensagem clara e manter link como texto
- Timeout de download: Limite de 30 segundos por arquivo
- Vídeos grandes: Limitar tamanho ou usar frame específico
- Links inválidos: Validar URL antes de tentar download
- Falhas de conversão: Manter link original como fallback

## Limitações Conhecidas

1. **CORS**: Alguns serviços podem bloquear requisições diretas do navegador
2. **Links privados**: Requerem autenticação que não está implementada
3. **Tamanho de arquivo**: Arquivos muito grandes podem causar problemas de memória
4. **Backend proxy**: Não está implementado inicialmente, apenas estrutura preparada

## Testes Necessários

- Testar com links do Google Drive (públicos e privados)
- Testar com links do OneDrive
- Testar com links diretos de imagens/vídeos
- Testar com vídeos de diferentes formatos e tamanhos
- Testar tratamento de erros (CORS, timeout, links inválidos)
- Verificar redimensionamento de imagens no PDF
- Validar quebra de páginas quando há muitas imagens
- Testar exportação de evidências apenas (função `exportarEvidenciasPDF`)
- Verificar se títulos das evidências aparecem corretamente no PDF
- Testar exportação de evidências de um cenário específico
- Testar exportação de evidências de uma tarefa completa
- Testar exportação de evidências de todos os cenários de uma sprint
- Validar que evidências de arquivo (base64) são processadas corretamente
- Verificar que vídeos de arquivo são convertidos em frames

## Próximos Passos (Opcional)

- Implementar backend/proxy para contornar CORS
- Adicionar suporte a autenticação OAuth para links privados
- Implementar cache de downloads para evitar re-downloads
- Adicionar opção para escolher frame específico de vídeos