// =================================================================
// SERVICE WORKER - Progressive Web App
// =================================================================

const CACHE_NAME = 'controlqa-v2-1.0.1';
const RUNTIME_CACHE = 'controlqa-runtime-1.0.1';

// Recursos para cache na instalação
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/dist/output.css',
  '/js/main.js',
  '/js/app.js',
  '/2.svg'
];

// Instalação do Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Precaching recursos');
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => {
        return self.skipWaiting(); // Ativa imediatamente
      })
      .catch((error) => {
        console.error('[Service Worker] Erro ao precachear:', error);
      })
  );
});

// Ativação do Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Remove caches antigos
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            console.log('[Service Worker] Removendo cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      return self.clients.claim(); // Assume controle imediato
    })
  );
});

// Estratégia: Cache First, Network Fallback
self.addEventListener('fetch', (event) => {
  // Ignora requisições não-GET
  if (event.request.method !== 'GET') {
    return;
  }

  // Ignora requisições do Firebase (devem sempre ir para rede)
  if (event.request.url.includes('firebase') || 
      event.request.url.includes('googleapis.com') ||
      event.request.url.includes('gstatic.com')) {
    return;
  }

  const isNavigationRequest = event.request.mode === 'navigate' ||
    (event.request.headers.get('accept') || '').includes('text/html');

  // Para HTML/navegação, sempre tenta a rede primeiro para evitar HTML antigo
  if (isNavigationRequest) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const responseToCache = response.clone();
          caches.open(RUNTIME_CACHE)
            .then((cache) => {
              cache.put('/index.html', responseToCache);
            });
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Retorna cache se disponível
        if (cachedResponse) {
          return cachedResponse;
        }

        // Busca na rede
        return fetch(event.request)
          .then((response) => {
            // Não cacheia respostas inválidas
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clona resposta para cache
            const responseToCache = response.clone();

            // Armazena em cache runtime
            caches.open(RUNTIME_CACHE)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          });
      })
  );
});

// Mensagens do cliente
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.delete(CACHE_NAME);
    caches.delete(RUNTIME_CACHE);
  }
});

// Sincronização em background (quando disponível)
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Implementar sincronização de dados offline
      Promise.resolve()
    );
  }
});

// Notificações push (quando disponível)
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'Nova notificação',
    icon: '/2.svg',
    badge: '/2.svg',
    vibrate: [200, 100, 200],
    tag: 'controlqa-notification'
  };

  event.waitUntil(
    self.registration.showNotification('Control QA', options)
  );
});

// Clique em notificação
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow('/')
  );
});

