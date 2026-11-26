/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the API lives. Defaults to "/api" (same domain, or the Vite proxy locally). */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
