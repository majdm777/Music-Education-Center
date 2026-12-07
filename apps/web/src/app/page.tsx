import { LandingPage } from '@/components/landing/landing-page';

/**
 * Public landing page. Arabic is rendered on the server; the language toggle
 * takes over in the browser. See `LandingPage` for the `initialLang` test hook.
 */
export default function HomePage() {
  return <LandingPage />;
}
