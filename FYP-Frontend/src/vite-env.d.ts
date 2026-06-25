/// <reference types="vite/client" />

// Allow CSS side-effect imports without TypeScript errors
declare module '*.css' {
  const content: string;
  export default content;
}

// Typed environment variables (all VITE_ prefixed vars go here)
interface ImportMetaEnv {
  readonly VITE_EMAILJS_SERVICE_ID: string;
  readonly VITE_EMAILJS_TEMPLATE_ID: string;
  readonly VITE_EMAILJS_OTP_TEMPLATE_ID: string;
  readonly VITE_EMAILJS_PUBLIC_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}