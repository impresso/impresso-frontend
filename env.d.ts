/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAINTENANCE?: string
  readonly VITE_ENABLE_TEXT_REUSE: string
  readonly VITE_ENABLE_VIEW_PLANS: string
  readonly VITE_ENABLE_FEEDBACK: string
  readonly VITE_ANNOUNCEMENT_MD_URL?: string
}
