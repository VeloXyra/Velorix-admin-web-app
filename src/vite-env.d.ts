/// <reference types="vite/client" />

declare const __FIREBASE_WEB_API_KEY__: string;

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
