/// <reference types="astro/client" />

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Person } from './lib/pipeline-auth';
import type { BarData, TabData } from './lib/bar-data';

declare global {
  namespace App {
    interface Locals {
      /** Set by src/middleware.ts on authenticated /pipeline requests. */
      supabase: SupabaseClient;
      person: Person;
      /** Top-bar and tab counts, already on their way (page views only). */
      bar?: Promise<BarData>;
      tabs?: Promise<TabData>;
    }
  }
}

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly SMTP_HOST?: string;
  readonly SMTP_USER?: string;
  readonly SMTP_PASS?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
