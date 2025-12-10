// Eldocity POS Service Worker - Chrome Fixed
const CACHE_NAME = 'eldocity-pos-v3';
const CACHE_VERSION = '3.0.0';

// Only cache static assets to avoid redirect issues
const STATIC_CACHE_URLS = [
  '/manifest.json',
  '/favicon.ico'
];

// Install event - only cache static assets
self.addEventListener('install', function(event) {
  console.log('SW: Installing service worker version', CACHE_VERSION);
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('SW: Opened cache:', CACHE_NAME);
        
        // Only cache static assets that won't redirect
        return Promise.allSettled(
          STATIC_CACHE_URLS.map(url => 
            fetch(url, { redirect: 'follow' })
              .then(response => {
                if (response.ok && response.type !== 'opaqueredirect') {
                  return cache.put(url, response);
                } else {
                  console.warn('SW: Skipping cache for:', url, 'Status:', response.status);
                  return null;
                }
              })
              .catch(err => {
                console.warn('SW: Failed to fetch for caching:', url, err);
                return null;
              })
          )
        );
      })
      .then(function(results) {
        const successful = results.filter(r => r.status === 'fulfilled' && r.value !== null).length;
        console.log(`SW: Successfully cached ${successful}/${STATIC_CACHE_URLS.length} static resources`);
      })
      .catch(function(error) {
        console.error('SW: Cache installation failed:', error);
      })
  );
  
  // Skip waiting for immediate activation
  self.skipWaiting();
});

// Activate event - cleanup old caches
self.addEventListener('activate', function(event) {
  console.log('SW: Activating service worker version', CACHE_VERSION);
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(function(cacheNames) {
        return Promise.all(
          cacheNames.map(function(cacheName) {
            if (cacheName !== CACHE_NAME && cacheName.startsWith('eldocity-pos-')) {
              console.log('SW: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      // Claim all clients immediately
      self.clients.claim()
    ])
  );
});

// Fetch event - minimal intervention to avoid redirect issues
self.addEventListener('fetch', function(event) {
  const request = event.request;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other protocols
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  // Skip different origins
  if (url.origin !== location.origin) {
    return;
  }
  
  // Skip API routes and dynamic content
  if (url.pathname.startsWith('/api/') || 
      url.pathname.startsWith('/_next/webpack-hmr') ||
      url.pathname.includes('hot-update')) {
    return;
  }

  // Skip navigation requests that might redirect
  if (request.mode === 'navigate') {
    return;
  }

  // Only handle static assets
  if (url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|json)$/)) {
    event.respondWith(handleStaticAsset(request));
  }
});

// Handle static assets only
async function handleStaticAsset(request) {
  try {
    // Try cache first for static assets
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Fetch from network with proper redirect handling
    const networkResponse = await fetch(request, {
      redirect: 'follow',
      mode: 'cors'
    });
    
    // Only cache successful responses that are not redirects
    if (networkResponse.ok && 
        networkResponse.type !== 'opaqueredirect' && 
        networkResponse.status === 200) {
      
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, networkResponse.clone());
      } catch (cacheError) {
        console.warn('SW: Failed to cache response:', cacheError);
      }
    }
    
    return networkResponse;
    
  } catch (error) {
    console.error('SW: Fetch failed for static asset:', request.url, error);
    
    // Try to return cached version as fallback
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // If no cache, let the browser handle it
    throw error;
  }
}

// Handle messages from the main thread
self.addEventListener('message', function(event) {
  if (event.data && event.data.type) {
    switch (event.data.type) {
      case 'SKIP_WAITING':
        self.skipWaiting();
        break;
      case 'GET_VERSION':
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({
            version: CACHE_VERSION,
            cacheName: CACHE_NAME
          });
        }
        break;
      case 'CLEAR_CACHE':
        clearAllCaches().then(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ success: true });
          }
        }).catch(err => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ success: false, error: err.message });
          }
        });
        break;
      default:
        console.log('SW: Unknown message type:', event.data.type);
    }
  }
});

// Clear all caches function
async function clearAllCaches() {
  try {
    const cacheNames = await caches.keys();
    const results = await Promise.allSettled(
      cacheNames.map(cacheName => {
        console.log('SW: Clearing cache:', cacheName);
        return caches.delete(cacheName);
      })
    );
    
    const successful = results.filter(r => r.status === 'fulfilled').length;
    console.log(`SW: Cleared ${successful}/${cacheNames.length} caches`);
    
    return results;
  } catch (error) {
    console.error('SW: Error clearing caches:', error);
    throw error;
  }
}

// Handle errors gracefully
self.addEventListener('error', function(event) {
  console.error('SW: Service worker error:', event.error);
});

// Handle unhandled promise rejections
self.addEventListener('unhandledrejection', function(event) {
  console.error('SW: Unhandled promise rejection:', event.reason);
  event.preventDefault();
});

// Minimal push notification handler (if needed)
self.addEventListener('push', function(event) {
  if (event.data) {
    try {
      const data = event.data.json();
      
      event.waitUntil(
        self.registration.showNotification(data.title || 'Eldocity POS', {
          body: data.body || 'New notification',
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: 'eldocity-notification',
          data: data
        })
      );
    } catch (error) {
      console.error('SW: Push notification error:', error);
    }
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.openWindow('/dashboard').catch(err => {
        console.error('SW: Failed to open window:', err);
      })
    );
  }
});

console.log('SW: Service worker script loaded, version:', CACHE_VERSION);