---
name: Incluir Imagens em PDF
overview: Adicionar funcionalidade para incluir imagens e vídeos (convertidos para frames) das evidências de teste nas exportações de PDF, tanto na exportação de tarefa completa quanto na exportação de cenário individual.
todos:
  - id: criar-funcao-video-to-image
    content: Criar função videoToImage que converte data URL de vídeo em data URL de imagem capturando um frame do vídeo
    status: pending
  - id: criar-funcao-redimensionar-imagem
    content: Criar função redimensionarImagemParaPDF que redimensiona imagens mantendo proporção para caber no PDF
    status: pending
  - id: criar-funcao-adicionar-evidencia-arquivo
    content: Criar função adicionarEvidenciasArquivoAoPDF que processa evidências de arquivo e adiciona ao PDF
    status: pending
    dependencies:
      - criar-funcao-video-to-image
      - criar-funcao-redimensionar-imagem
  - id: modificar-exportar-tarefa-pdf
    content: Modificar exportarTarefaPDF para incluir evidências de arquivo (imagens e vídeos) no PDF
    status: pending
    dependencies:
      - criar-funcao-adicionar-evidencia-arquivo
  - id: modificar-exportar-cenario-pdf
    content: Modificar exportarCenarioPDF para incluir evidências de arquivo (imagens e vídeos) no PDF
    status: pending
    dependencies:
      - criar-funcao-adicionar-evidencia-arquivo
  - id: adicionar-calculo-altura-evidencias
    content: Adicionar cálculo de altura estimada para evidências de arquivo no cálculo inicial de altura em ambas as funções
    status: pending
    dependencies:
      - criar-funcao-adicionar-evidencia-arquivo
---

# Incluir Ima

gens de Evidências no PDF

## Objetivo

Adicionar imagens e vídeos (convertidos para frames) das evidências de teste nas exportações de PDF, permitindo que todo o conteúdo visual das evidências seja visualizado diretamente no documento PDF.

## Contexto Atual

- As evidências podem ser do tipo `'arquivo'` (imagens/vídeos em base64) ou `'link'`
- Atualmente, apenas links de evidência são incluídos no PDF
- Evidências de arquivo são apenas adicionadas ao ZIP, não ao PDF
- Existem duas funções de exportação PDF:
- `exportarTarefaPDF` (linha 10428): exporta todos os cenários de uma tarefa
- `exportarCenarioPDF` (linha 14848): exporta um cenário individual
- A função `normalizarEvidencias` (linha 9939) já normaliza o formato das evidências

## Implementação

### 1. Criar Função Auxiliar para Converter Vídeo para Imagem

**Arquivo:** [script.js](script.js)Criar função `videoToImage` que:

- Recebe um data URL de vídeo
- Cria elemento `<video>` temporário
- Captura um frame do vídeo (no início, frameTime = 0)
- Converte para canvas e retorna como data URL de imagem
- Trata erros e timeout
```javascript
async function videoToImage(videoDataURL, frameTime = 0) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.preload = 'auto';
        video.muted = true; // Necessário para autoplay em alguns navegadores
        
        const timeout = setTimeout(() => {
            reject(new Error('Timeout ao carregar vídeo'));
        }, 10000); // 10 segundos timeout
        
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




### 2. Criar Função Auxiliar para Redimensionar Imagem

**Arquivo:** [script.js](script.js)Criar função `redimensionarImagemParaPDF` que:

- Recebe data URL da imagem e dimensões máximas
- Redimensiona mantendo proporção
- Retorna data URL da imagem redimensionada
- Limita tamanho para evitar PDFs muito grandes
```javascript
function redimensionarImagemParaPDF(imageDataURL, maxWidth, maxHeight) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            let width = img.width;
            let height = img.height;
            
            // Calcula proporção mantendo aspect ratio
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width = width * ratio;
                height = height * ratio;
            }
            
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            resolve(canvas.toDataURL('image/jpeg', 0.85)); // JPEG com qualidade 85%
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        img.src = imageDataURL;
    });
}
```




### 3. Criar Função para Processar Evidências de Arquivo no PDF

**Arquivo:** [script.js](script.js)Criar função `adicionarEvidenciasArquivoAoPDF` que:

- Recebe doc (jsPDF), evidencias, currentY, pageHeight, margin, contentWidth
- Processa evidências do tipo `'arquivo'`
- Converte vídeos para imagens
- Redimensiona imagens para caber no PDF
- Adiciona imagens ao PDF com `doc.addImage()`
- Retorna nova posição Y após adicionar evidências

### 4. Modificar `exportarTarefaPDF`

**Arquivo:** [script.js](script.js) - Função `exportarTarefaPDF` (linha 10428)**Mudanças:**

- Após processar links de evidência (após linha 10814)
- Adicionar processamento de evidências de arquivo usando a função auxiliar
- Incluir cálculo de altura estimada para evidências de arquivo no cálculo inicial (após linha 10584)
- Adicionar seção "Evidence Images:" antes das imagens

**Localização:** Após linha 10814, antes de `yPos = currentY + 10;`

### 5. Modificar `exportarCenarioPDF`

**Arquivo:** [script.js](script.js) - Função `exportarCenarioPDF` (linha 14848)**Mudanças:**

- Após processar links de evidência (após linha 15228)
- Adicionar processamento de evidências de arquivo usando a função auxiliar
- Incluir cálculo de altura estimada para evidências de arquivo no cálculo inicial (após linha 15002)
- Adicionar seção "Evidence Images:" antes das imagens

**Localização:** Após linha 15228, antes de salvar o PDF

## Detalhes de Implementação

### Layout das Imagens no PDF

- Título da seção: "Evidence Images:" (mesmo estilo de "Evidence Links:")
- Cada imagem deve ter:
- Legenda com nome do arquivo (se disponível)
- Espaçamento adequado entre imagens
- Verificação de quebra de página antes de adicionar cada imagem
- Redimensionamento para caber na largura do conteúdo (contentWidth - 20)
- Altura máxima por imagem: 100mm (para não ocupar página inteira)

### Tratamento de Erros

- Se conversão de vídeo falhar: adicionar mensagem no PDF "(Video could not be processed)"
- Se carregamento de imagem falhar: adicionar mensagem "(Image could not be loaded)"
- Continuar processamento mesmo se uma evidência falhar
- Logar erros no console para debug

### Otimizações

- Limitar largura máxima das imagens: contentWidth - 20
- Limitar altura máxima: 100mm por imagem
- Usar JPEG com qualidade 85% para reduzir tamanho do PDF
- Processar conversões de vídeo de forma assíncrona (await)

## Arquivos a Modificar

- [script.js](script.js): 
- Adicionar funções auxiliares `videoToImage` e `redimensionarImagemParaPDF`
- Adicionar função `adicionarEvidenciasArquivoAoPDF`
- Modificar `exportarTarefaPDF` (linha 10428)
- Modificar `exportarCenarioPDF` (linha 14848)

## Dependências

- jsPDF (já está sendo usado no projeto)
- Canvas API do navegador (nativo)
- Video API do navegador (nativo)

## Testes Necessários

- Testar com imagens de diferentes formatos (PNG, JPEG)
- Testar com vídeos de diferentes formatos (MP4)
- Testar com múltiplas imagens no mesmo cenário
- Testar com cenários que têm apenas imagens
- Testar com cenários que têm apenas vídeos