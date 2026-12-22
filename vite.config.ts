import { fileURLToPath, URL } from 'node:url'
import { join, parse, resolve } from 'node:path'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// import VueDevTools from 'vite-plugin-vue-devtools'
import autoprefixer from 'autoprefixer'
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

function isLocalhost(url: string): boolean {
  try {
    const { hostname } = new URL(url)
    return hostname === 'localhost' || hostname === '127.0.0.1'
  } catch {
    return false
  }
}

export default ({ mode }: { mode: string }) => {
  const env = loadEnv(mode, process.cwd())
  console.log('mode', mode)
  if (mode === 'development') {
    console.log(env)
  }
  const SocketIoProxyPath = `^${env.VITE_MIDDLELAYER_API_SOCKET_PATH}`
  const DatalabContentProxyPath = `^${env.VITE_DATALAB_CONTENT_API_PATH}`
  const AssetsProxyPath = `^${env.VITE_ASSETS_PATH}`

  const ApiIiifProxyPath = [
    '^',
    // String(env.VITE_MIDDLELAYER_API_PATH).replace(/\/+$/, ''),
    '/media/iiif/'
  ].join('')
  const ApiAudioProxyPath = '^/media/audio/'
  const WebAppBaseUrl: string = env.VITE_APP_BASE_URL ?? '/'
  const WebAppHost: string = env.VITE_APP_HOST ?? 'http://localhost:5173'
  const WidgetBaseUrl: string = env.VITE_WIDGET_BASE_URL ?? '/widget/'
  const InstitutionsAccessBaseUrl: string =
    env.VITE_INSTITUTIONS_ACCESS_BASE_URL ?? '/institutions-access/'
  if (mode === 'development') {
    console.log('SocketIoProxyPath', SocketIoProxyPath)
    console.log('ApiIiifProxyPath', ApiIiifProxyPath)
    console.log('ApiAudioProxyPath', ApiAudioProxyPath)
    console.log('DatalabContentProxyPath', DatalabContentProxyPath)
    console.log('AssetsProxyPath', AssetsProxyPath)
    console.log('WebAppBaseUrl', WebAppBaseUrl)
    console.log('WidgetBaseUrl', WidgetBaseUrl)
    console.log('InstitutionsAccessBaseUrl', InstitutionsAccessBaseUrl)
    console.log('WebAppHost', WebAppHost)
  }

  // https://vitejs.dev/config/
  return defineConfig({
    base: '/',
    plugins: [
      {
        name: 'escape-dripicons',
        apply: 'build',
        generateBundle(_, bundle) {
          // Minification turns CSS escapes into literal private-use characters.
          // Keep them ASCII-safe even when CSS is served with a legacy charset.
          for (const asset of Object.values(bundle)) {
            if (asset.type !== 'asset' || !asset.fileName.endsWith('.css')) continue
            const css = Buffer.from(asset.source).toString('utf8')
            if (!css.includes('.dripicons-')) continue
            asset.source = css.replace(/[\uE000-\uF8FF]/g, char =>
              '\\' + char.charCodeAt(0).toString(16).padStart(6, '0')
            )
          }
        }
      },
      {
        name: 'widget-rewriter',
        enforce: 'pre', // Ensures this runs before Vite's internal HTML middleware
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url?.split('?')[0] || ''

            // 1. Check if the request is for the widget area
            // 2. Ensure we aren't intercepting actual files (js, css, png, etc.)
            if (url.startsWith(WidgetBaseUrl) && !url.includes('.')) {
              console.log(`[Vite MPA] Intercepted: ${url} -> Serving: /widget/index.html`)

              req.url = '/widget/index.html'
            }
            next()
          })
        }
      },
      {
        name: 'institutions-access-rewriter',
        enforce: 'pre', // Ensures this runs before Vite's internal HTML middleware
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url?.split('?')[0] || ''

            // 1. Check if the request is for the institutions-access area
            // 2. Ensure we aren't intercepting actual files (js, css, png, etc.)
            if (url.startsWith(InstitutionsAccessBaseUrl) && !url.includes('.')) {
              console.log(
                `[Vite MPA] Intercepted: ${url} -> Serving: /institutions-access/index.html`
              )

              req.url = '/institutions-access/index.html'
            }
            next()
          })
        }
      },
      vue(),
      vueJsx(),
      // VueDevTools(),
      VueI18nPlugin({
        compositionOnly: false,
        strictMessage: false,
        escapeHtml: false
      }),
      process.env.HTTPS ? basicSsl() : undefined
    ],
    css: {
      postcss: {
        plugins: [autoprefixer()]
      }
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '.storybook': fileURLToPath(new URL('./.storybook', import.meta.url))
      }
    },
    server: {
      proxy: {
        [SocketIoProxyPath]: {
          target: env.VITE_MIDDLELAYER_API,
          ws: true,
          secure: false,
          // not changing origin on localhost to allow iiif proxy get the address of the web app instead of the downstream service
          changeOrigin: !isLocalhost(env.VITE_MIDDLELAYER_API)
        },
        [DatalabContentProxyPath]: {
          target: env.VITE_DATALAB_CONTENT_API_HOST,
          ws: false,
          secure: false,
          changeOrigin: true
        },
        [AssetsProxyPath]: {
          target: env.VITE_PROJECT_ASSETS_HOST,
          ws: false,
          secure: false,
          changeOrigin: true
        },
        [AssetsProxyPath]: {
          target: env.VITE_ASSETS_HOST,
          ws: false,
          changeOrigin: true
        },
        // this is from IIIF stored in the database, thsy usually contain /api/proxy
        [ApiIiifProxyPath]: {
          target: env.VITE_MIDDLELAYER_API,
          ws: false,
          secure: false,
          // not changing origin on localhost to allow iiif proxy get the address of the web app instead of the downstream service
          changeOrigin: true
          // !isLocalhost(env.VITE_MIDDLELAYER_API)
        },
        [ApiAudioProxyPath]: {
          target: env.VITE_MIDDLELAYER_API,
          ws: false,
          secure: false,
          changeOrigin: true
        }
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: id => {
            // Give the escaped stylesheet its own URL, separate from cached app CSS.
            if (id.includes('/dripicons/webfont/')) return 'dripicons'
            if (id.includes('openseadragon')) return 'openseadragon'
            if (id.includes('d3')) return 'd3'
            if (id.includes('protobuf')) return 'protobuf'
            // 'buffer', 'base64-js', 'ieee754' must be in the same chunk to
            // avoid initialization order errors in the production build
            if (id.includes('base64-js') || id.includes('ieee754') || id.includes('buffer'))
              return 'buffer'
          }
        },
        input: entryPoints('index.html', 'widget/index.html', 'institutions-access/index.html')
      }
    }
  })
}

function entryPoints(...paths: string[]) {
  const entries = paths.map(parse).map(entry => {
    const { dir, base, name } = entry
    const key = join(dir, name)
    const path = resolve(import.meta.dirname, dir, base)
    return [key, path]
  })

  const config = Object.fromEntries(entries)
  return config
}
