// lib/supabase-client.ts
// Use this in "use client" components only

import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";

export const createClient = () => createClientComponentClient();