---
name: Melhorias no Suporte a Imagens
overview: Implementar melhorias abrangentes no suporte a imagens, incluindo migração para Firebase Storage, otimização automática no upload, visualizador de imagens em tela cheia, sistema de thumbnails, e integração das funções de otimização existentes no fluxo de upload.
todos:
  - id: create-image-storage-service
    content: Criar ImageStorageService.js com funções de upload/download para Firebase Storage, geração de thumbnails e múltiplos tamanhos
    status: pending
  - id: integrate-optimization-upload
    content: Integrar funções de otimização (compressImage, optimizeImage) nos event listeners de upload de evidências em script.js
    status: pending
    dependencies:
      - create-image-storage-service
  - id: create-image-gallery
    content: Criar componente ImageGallery.js com visualizador em tela cheia, zoom, navegação e download
    status: pending
  - id: create-image-thumbnail
    content: Criar componente ImageThumbnail.js para exibir thumbnails com placeholder e fallback
    status: pending
  - id: update-render-evidencias
    content: Atualizar função renderizarListaEvidencias() para usar thumbnails, lazy loading e integrar visualizador
    status: pending
    dependencies:
      - create-image-gallery
      - create-image-thumbnail
  - id: implement-lazy-loading
    content: Aplicar lazy loading nas imagens usando setupLazyImages() e lazyLoadImage() nas listas de evidências
    status: pending
    dependencies:
      - update-render-evidencias
  - id: extend-image-optimizer
    content: Estender image-optimizer.js com funções para múltiplos tamanhos, srcset e melhor detecção WebP
    status: pending
  - id: update-firestore-rules
    content: Atualizar firestore.rules e adicionar regras de Storage se necessário para segurança
    status: pending
    dependencies:
      - create-image-storage-service
---

# Melhorias no Suporte a Imagens

## Objetivo

Melhorar significativamente o suporte a imagens no projeto, incluindo armazenamento eficiente, otimização automática, visualização aprimorada e melhor experiência do usuário.

## Contexto Atual

- **Armazenamento**: Imagens são armazenadas como data URLs diretamente no Firestore (ineficiente para grandes arquivos)
- **Otimização**: Funções de otimização existem (`js/utils/image-optimizer.js`) mas não estão integradas no fluxo de upload
- **Visualização**: Imagens são exibidas diretamente com tags `<img>` sem visualizador avançado
- **Thumbnails**: Função de geração existe mas não está sendo usada na UI
- **Lazy Loading**: Função existe mas não está sendo aplicada nas evidências

## Implementação

### 1. Migração para Firebase Storage

**Arquivo**: `js/services/ImageStorageService.js` (novo)Criar serviço para gerenciar upload e download de imagens no Firebase Storage:

- Upload de imagens com otimização automática
- Geração e armazenamento de thumbnails
- Download de imagens com cache
- Limpeza de imagens órfãs
- Suporte a múltiplos tamanhos (original, medium, thumbnail)

**Estrutura no Storage**:

```javascript
evidencias/
  {cenarioId}/
    original/
      {imageId}.jpg
    medium/
      {imageId}.jpg
    thumbnail/
      {imageId}.jpg
```



### 2. Integração de Otimização no Upload

**Arquivos**:

- `script.js` (linhas 11763-11790 e 11966-11992)
- `js/utils/image-optimizer.js` (já existe)

Modificar os event listeners de upload de evidências para:

- Usar `optimizeImage()` antes de fazer upload
- Comprimir imagens automaticamente (max 1920x1080, qualidade 80%)
- Gerar thumbnails para preview
- Mostrar progresso de otimização ao usuário
- Manter compatibilidade com data URLs para imagens pequenas (< 100KB)

### 3. Visualizador de Imagens em Tela Cheia

**Arquivo**: `js/components/ImageGallery.js` (novo)Criar componente de galeria de imagens com:

- Visualização em tela cheia (lightbox)
- Navegação entre imagens (setas, teclado)
- Zoom in/out (pinch, scroll)
- Download de imagem
- Informações da imagem (nome, tamanho, dimensões)
- Suporte a múltiplas imagens em galeria
- Transições suaves

**Integração**: Modificar `renderizarListaEvidencias()` para usar o visualizador

### 4. Sistema de Thumbnails na UI

**Arquivos**:

- `script.js` (função `renderizarListaEvidencias`, linha 9490)
- `js/components/ImageThumbnail.js` (novo)

Implementar:

- Exibir thumbnails nas listas de evidências
- Carregar imagem completa ao clicar
- Placeholder durante carregamento
- Fallback para imagens que falharem ao carregar
- Indicador de tipo de arquivo (imagem/vídeo)

### 5. Lazy Loading de Imagens

**Arquivo**: `script.js` e `js/utils/lazy-image.js` (já existe)Aplicar lazy loading:

- Usar `setupLazyImages()` nas listas de evidências
- Usar `lazyLoadImage()` para imagens individuais
- Adicionar atributo `data-src` nas imagens renderizadas
- Placeholder durante carregamento

### 6. Imagens Responsivas

**Arquivo**: `js/utils/image-optimizer.js` (estender)Adicionar suporte a:

- Geração de múltiplos tamanhos (thumbnail, small, medium, large)
- Atributos `srcset` e `sizes` para imagens responsivas
- Detecção de densidade de pixel (retina displays)
- WebP automático quando suportado

### 7. Melhorias na Renderização

**Arquivo**: `script.js` (função `renderizarListaEvidencias`)Melhorar renderização de evidências:

- Cards de imagem mais informativos
- Preview maior e mais claro
- Indicadores de carregamento
- Tratamento de erros visual
- Animações suaves

### 8. Migração de Dados Existentes

**Arquivo**: `scripts/migrate-images-to-storage.js` (novo)Script opcional para migrar imagens existentes:

- Detectar imagens armazenadas como data URLs
- Converter e fazer upload para Firebase Storage
- Atualizar referências no Firestore
- Manter compatibilidade durante migração

## Arquivos a Criar

1. `js/services/ImageStorageService.js` - Serviço de armazenamento
2. `js/components/ImageGallery.js` - Visualizador de imagens
3. `js/components/ImageThumbnail.js` - Componente de thumbnail
4. `scripts/migrate-images-to-storage.js` - Script de migração (opcional)

## Arquivos a Modificar

1. `script.js`:

- Linhas 11763-11790: Upload de evidências (criar cenário)
- Linhas 11966-11992: Upload de evidências (visualizar/editar)
- Linha 9490: Função `renderizarListaEvidencias()`
- Integrar ImageStorageService
- Integrar ImageGallery

2. `js/utils/image-optimizer.js`:

- Adicionar função para múltiplos tamanhos
- Melhorar detecção de WebP
- Adicionar função para gerar srcset

3. `firestore.rules`:

- Adicionar regras para Firebase Storage (se necessário)

## Fluxo de Upload Melhorado

```mermaid
flowchart TD
    A[Usuário seleciona imagem] --> B[Validar arquivo]
    B --> C{Otimizar?}
    C -->|Sim| D[Comprimir imagem]
    C -->|Não| E[Usar original]
    D --> F[Gerar thumbnail]
    E --> F
    F --> G{Arquivo > 100KB?}
    G -->|Sim| H[Upload para Firebase Storage]
    G -->|Não| I[Converter para data URL]
    H --> J[Salvar URLs no Firestore]
    I --> J
    J --> K[Exibir preview com thumbnail]
```



## Benefícios

- **Performance**: Redução de tamanho de arquivos (até 80%)
- **Escalabilidade**: Firebase Storage é mais eficiente que data URLs
- **UX**: Visualizador de imagens profissional
- **Carregamento**: Lazy loading melhora tempo de carregamento inicial
- **Responsividade**: Imagens adaptadas a diferentes dispositivos
- **Custo**: Redução de custos de armazenamento no Firestore

## Compatibilidade

- Manter suporte a data URLs para imagens pequenas
- Migração gradual possível (não quebra dados existentes)
- Fallback para navegadores antigos

## Testes Necessários

- Upload de imagens de diferentes tamanhos
- Visualização em tela cheia
- Navegação entre múltiplas imagens
- Lazy loading funcionando
- Thumbnails sendo gerados e exibidos