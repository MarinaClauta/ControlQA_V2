---
name: Conversão de Vídeos para Imagens no PDF
overview: Implementar conversão automática de vídeos de evidências de teste em imagens (frames) e adicioná-las na exportação de PDF, permitindo que todos os vídeos sejam visualizados no documento PDF exportado.
todos:
  - id: criar-funcao-video-to-image
    content: Criar função videoToImage que converte data URL de vídeo em data URL de imagem capturando um frame do vídeo
    status: pending
  - id: modificar-exportar-tarefa-pdf
    content: Modificar função exportarTarefaPDF para processar evidências de arquivo, convertendo vídeos para imagens e adicionando todas as imagens ao PDF
    status: pending
    dependencies:
      - criar-funcao-video-to-image
  - id: adicionar-tratamento-erros
    content: Adicionar tratamento de erros robusto para falhas na conversão de vídeos e carregamento de imagens
    status: pending
    dependencies:
      - modificar-exportar-tarefa-pdf
  - id: otimizar-dimensionamento-imagens
    content: Implementar redimensionamento inteligente de imagens para caber no PDF mantendo proporções e limitando tamanho do arquivo
    status: pending
    dependencies:
      - modificar-exportar-tarefa-pdf
---

# Plano

: Conversão de Vídeos para Imagens na Exportação de PDF

## Objetivo

Converter automaticamente todos os vídeos adicionados nas evidências de teste em imagens (frames) e incluí-los na exportação de PDF, garantindo que o conteúdo visual dos vídeos seja preservado no documento.

## Contexto Atual

- As evidências podem ser do tipo `'arquivo'` (imagens ou vídeos) ou `'link'`
- Vídeos são armazenados como data URLs (`data:video/mp4;base64,...`)
- A função `exportarTarefaPDF` em [script.js](script.js) atualmente processa apenas links de evidência (linhas 10745-10814)
- Evidências de arquivo não são adicionadas ao PDF, apenas ao ZIP na função `exportarTarefa`
- A estrutura de evidências é normalizada pela função `normalizarEvidencias` (linha 9939)

## Implementação

### 1. Criar Função de Conversão de Vídeo para Imagem

**Arquivo:** [script.js](script.js)Criar função `videoToImage` que:

- Recebe um data URL de vídeo
- Cria um elemento `<video>` temporário
- Carrega o vídeo e captura um frame (preferencialmente no início ou em um momento específico)
- Converte o frame em canvas e retorna como data URL de imagem
- Trata erros de carregamento e timeout
```javascript
async function videoToImage(videoDataURL, frameTime = 0) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.preload = 'auto';
        
        video.onloadedmetadata = () => {
            video.currentTime = frameTime;
        };
        
        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);
            const imageDataURL = canvas.toDataURL('image/png');
            resolve(imageDataURL);
        };
        
        video.onerror = (e) => reject(new Error('Erro ao carregar vídeo'));
        video.src = videoDataURL;
    });
}
```




### 2. Modificar Função `exportarTarefaPDF`

**Arquivo:** [script.js](script.js) - Função `exportarTarefaPDF` (linha 10428)Adicionar processamento de evidências de arquivo após o processamento de links:**2.1. Processar Evidências de Arquivo**

- Após processar links de evidência (após linha 10814)
- Filtrar evidências do tipo `'arquivo'` da lista normalizada
- Para cada evidência de arquivo:
- Se for vídeo (`tipoArquivo === 'video'`): converter para imagem usando `videoToImage`
- Se for imagem: usar diretamente o data URL
- Adicionar seção "Evidence Images:" no PDF
- Inserir imagens no PDF usando `doc.addImage()` com dimensionamento apropriado

**2.2. Considerações de Layout**

- Verificar espaço disponível na página antes de adicionar cada imagem
- Redimensionar imagens se necessário para caber na largura do conteúdo
- Adicionar nova página se a imagem não couber
- Adicionar legenda com nome do arquivo (se disponível)
- Manter proporção das imagens ao redimensionar

### 3. Tratamento de Erros

- Adicionar try-catch para conversão de vídeos
- Se a conversão falhar, adicionar mensagem no PDF indicando que o vídeo não pôde ser processado
- Logar erros no console para debug
- Continuar processamento mesmo se uma evidência falhar

### 4. Otimizações

- Limitar tamanho máximo das imagens no PDF para evitar arquivos muito grandes
- Considerar compressão de qualidade para imagens grandes
- Processar conversões de vídeo em paralelo quando possível (usar Promise.all com limite)

## Estrutura de Código

A modificação será feita na função `exportarTarefaPDF`, adicionando uma nova seção após o processamento de links:

```javascript
// Após linha 10814 - Links de Evidência

// Evidências de Arquivo (Imagens e Vídeos convertidos)
const evidenciasArquivo = evidencias.filter(e => e.tipo === 'arquivo');
if (evidenciasArquivo.length > 0) {
    // Processar cada evidência de arquivo
    // Converter vídeos para imagens
    // Adicionar imagens ao PDF
}
```



## Arquivos a Modificar

- [script.js](script.js): Adicionar função `videoToImage` e modificar `exportarTarefaPDF`

## Dependências

- jsPDF (já está sendo usado no projeto)
- Canvas API do navegador (nativo)
- Video API do navegador (nativo)

## Testes Necessários

- Testar com vídeos de diferentes formatos (MP4)
- Testar com vídeos de diferentes tamanhos