# Extração de Evidências de Links para PDF

## Objetivo

Implementar funcionalidade para extrair imagens de links de evidências e incluí-las automaticamente no PDF exportado, em vez de apenas exibir o texto do link.

## Problema Atual

Atualmente, quando há evidências do tipo "link" (URLs), o sistema apenas exibe o texto do link no PDF. O usuário quer que, se o link apontar para uma imagem, essa imagem seja baixada e incluída no PDF junto com as outras evidências.

## Solução Proposta

### 1. Detectar Links que são Imagens

- Verificar se a URL aponta para uma imagem (extensões: .jpg, .jpeg, .png, .gif, .webp)
- Verificar Content-Type da resposta HTTP
- Suportar URLs diretas de imagens e URLs de serviços (Imgur, Google Drive, etc.)

### 2. Baixar Imagens dos Links

- Fazer requisição HTTP para baixar a imagem
- Tratar CORS (usar proxy se necessário ou permitir CORS no servidor)
- Converter resposta para Data URL ou Blob
- Validar que é realmente uma imagem

### 3. Incluir no PDF

- Processar links de evidências antes de gerar PDF
- Baixar imagens em paralelo (Promise.all)
- Converter para formato compatível com jsPDF
- Incluir nas páginas de evidências junto com imagens locais

### 4. Tratamento de Erros

- Links inválidos ou inacessíveis
- CORS bloqueado
- Timeout de requisição
- URLs que não são imagens
- Fallback: exibir link como texto se não conseguir baixar

## Arquitetura da Solução

```
┌─────────────────┐
│  Exportar PDF   │
└────────┬────────┘
         │
         ├─► Filtrar evidências tipo "link"
         │
         ├─► Para cada link:
         │   ├─► Verificar se é imagem
         │   ├─► Baixar imagem (fetch)
         │   ├─► Converter para Data URL
         │   └─► Adicionar à lista de imagens
         │
         └─► Incluir imagens baixadas no PDF
             └─► Usar adicionarPaginasEvidenciaImagens()
```

## Implementação

### 1. Função para Detectar se URL é Imagem

Criar função `isImageUrl(url)`:
- Verificar extensão do arquivo
- Verificar padrões de URL conhecidos (Imgur, Google Drive, etc.)
- Opcional: fazer HEAD request para verificar Content-Type

### 2. Função para Baixar Imagem de URL

Criar função `downloadImageFromUrl(url)`:
- Fazer fetch da URL
- Tratar CORS (usar proxy ou configurar CORS)
- Converter resposta para Blob
- Converter Blob para Data URL
- Retornar objeto no formato de evidência

### 3. Modificar Funções de Exportação PDF

**Arquivos a modificar:**
- `exportarCenarioPDF`: Processar links antes de gerar PDF
- `exportarTarefaPDF`: Processar links de todos os cenários
- `exportarTarefa` (ZIP): Processar links antes de gerar PDF

**Fluxo:**
1. Coletar todos os links de evidências
2. Baixar imagens em paralelo (com timeout)
3. Filtrar apenas sucessos
4. Adicionar às evidências de imagem
5. Gerar PDF normalmente

### 4. Tratamento de CORS

**Opções:**
- **Opção 1**: Usar proxy CORS (cors-anywhere, allorigins.win)
- **Opção 2**: Configurar servidor para permitir CORS
- **Opção 3**: Usar extensão do navegador (apenas desenvolvimento)
- **Opção 4**: Mostrar aviso se CORS bloquear

**Recomendação**: Usar proxy CORS público gratuito como fallback, mas tentar direto primeiro.

### 5. Estrutura de Dados

**Evidência de Link (antes):**
```javascript
{
  tipo: 'link',
  dados: 'https://exemplo.com/imagem.jpg',
  titulo: 'Evidência do bug'
}
```

**Após download (convertido para imagem):**
```javascript
{
  tipo: 'arquivo',
  dados: 'data:image/jpeg;base64,/9j/4AAQ...',
  nome: 'evidencia.jpg',
  tipoArquivo: 'imagem',
  origem: 'link', // Indica que veio de um link
  urlOriginal: 'https://exemplo.com/imagem.jpg' // Preserva URL original
}
```

## Arquivos a Criar/Modificar

1. **`js/utils/image-downloader.js`** (novo):
   - `isImageUrl(url)`: Verifica se URL é imagem
   - `downloadImageFromUrl(url, options)`: Baixa imagem de URL
   - `downloadImagesFromUrls(urls)`: Baixa múltiplas imagens em paralelo
   - Tratamento de CORS e erros

2. **`script.js`**: 
   - Modificar `exportarCenarioPDF` para processar links
   - Modificar `exportarTarefaPDF` para processar links
   - Modificar `exportarTarefa` (ZIP) para processar links
   - Adicionar função auxiliar `processarLinksEvidencia(links)`

## Passos de Implementação

1. Criar `js/utils/image-downloader.js` com funções de download
2. Implementar detecção de URLs de imagem
3. Implementar download de imagens com tratamento de CORS
4. Modificar `exportarCenarioPDF` para processar links
5. Modificar `exportarTarefaPDF` para processar links
6. Modificar `exportarTarefa` (ZIP) para processar links
7. Adicionar tratamento de erros e fallbacks
8. Adicionar indicador de progresso durante download
9. Testar com diferentes tipos de URLs

## Detalhes Técnicos

### Detecção de Imagens

```javascript
function isImageUrl(url) {
  const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i;
  const imagePatterns = [
    /imgur\.com\/.*\.(jpg|jpeg|png|gif)/i,
    /google.*\/drive\/.*\/view/i,
    /drive\.google\.com\/file\/d\//i
  ];
  
  return imageExtensions.test(url) || 
         imagePatterns.some(pattern => pattern.test(url));
}
```

### Download com Tratamento de CORS

```javascript
async function downloadImageFromUrl(url, options = {}) {
  const { timeout = 10000, useProxy = false } = options;
  
  try {
    // Tenta download direto primeiro
    const response = await fetch(url, { 
      mode: 'cors',
      signal: AbortSignal.timeout(timeout)
    });
    
    if (!response.ok) throw new Error('Failed to fetch');
    
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) {
      throw new Error('URL does not point to an image');
    }
    
    return await blobToDataUrl(blob);
  } catch (error) {
    // Se CORS falhar, tenta com proxy
    if (useProxy && error.name === 'TypeError') {
      return downloadWithProxy(url);
    }
    throw error;
  }
}
```

### Processamento em Paralelo

```javascript
async function processarLinksEvidencia(links) {
  const imageLinks = links.filter(link => isImageUrl(link.dados));
  
  const downloadPromises = imageLinks.map(async (link) => {
    try {
      const dataUrl = await downloadImageFromUrl(link.dados);
      return {
        tipo: 'arquivo',
        dados: dataUrl,
        nome: link.titulo || 'evidencia.jpg',
        tipoArquivo: 'imagem',
        origem: 'link',
        urlOriginal: link.dados
      };
    } catch (error) {
      console.warn('Falha ao baixar imagem do link:', link.dados, error);
      return null; // Retorna null para links que falharam
    }
  });
  
  const resultados = await Promise.all(downloadPromises);
  return resultados.filter(Boolean); // Remove nulls (falhas)
}
```

## Benefícios

- ✅ PDFs mais completos com imagens de links incluídas
- ✅ Não precisa abrir links externos para ver evidências
- ✅ PDFs podem ser compartilhados offline
- ✅ Melhor experiência do usuário
- ✅ Mantém compatibilidade com links que não são imagens

## Limitações e Considerações

### CORS
- Alguns servidores bloqueiam CORS
- Solução: Usar proxy CORS ou configurar servidor
- Fallback: Exibir link como texto se não conseguir baixar

### Performance
- Download de múltiplas imagens pode ser lento
- Solução: Processar em paralelo com Promise.all
- Adicionar indicador de progresso

### Tamanho
- Imagens baixadas podem ser grandes
- Solução: Aplicar compressão antes de incluir no PDF

### Segurança
- Validar URLs antes de fazer fetch
- Não permitir URLs de localhost/private networks
- Timeout para evitar requisições infinitas

## Notas Importantes

- Manter fallback: se não conseguir baixar, exibir link como texto
- Adicionar timeout para evitar travamentos
- Validar que resposta é realmente uma imagem
- Considerar cache de imagens baixadas (localStorage/IndexedDB)
- Adicionar opção para usuário escolher se quer baixar imagens ou não

