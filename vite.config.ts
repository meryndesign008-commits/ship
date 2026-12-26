import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const plugins = [react(), tailwindcss()];
  try {
    const m = await import('./.vite-source-tags.js' as string);
    plugins.push(m.sourceTags());
  } catch { /* The source-tag helper is only available in the preview workspace. */ }

  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins: [...plugins, {
      name: 'shipping-landing-pages',
      enforce: 'post',
      generateBundle(_, bundle) {
        const html = bundle['index.html'];
        if (html?.type !== 'asset') this.error('Missing landing page template');
        for (const [slug, name] of Object.entries({
          'uk-to-ghana': 'UK to Ghana Shipping by Sea &amp; Air', 'ghana-to-uk': 'Ghana to UK Shipping by Sea &amp; Air',
          'instant-quote': 'Instant quote demo', 'sea-freight': 'Sea freight guide', 'air-freight': 'Air freight guide',
          'shipment-tracking': 'Shipment tracking', 'customer-dashboard': 'Customer dashboard',
          'sign-in': 'Sign in', 'create-account': 'Create account', account: 'My account',
          'my-shipments': 'My shipments', 'new-shipment': 'New shipment',
          'packing-guide': 'Packing guide', 'help-centre': 'Help centre',
        })) {
          this.emitFile({
            type: 'asset', fileName: `${slug}/index.html`,
            source: String(html.source).replace(/<title>.*?<\/title>/, `<link rel="canonical" href="/${slug}" />\n    <title>${name} | AquaShipping</title>`),
          });
        }
      },
    } satisfies Plugin],
    server: { host: true, allowedHosts: true as const },
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: processEnvDefines,
  };
})
