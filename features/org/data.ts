import { db } from "@/lib/supabase";

export type Org = {
  name: string;
  description: string;
  address: string;
  contact: string;
  footer_note: string;
  prepared_by: string;
  noted_by: string;
};

export const DEFAULT_ORG: Org = {
  name: "GatePass",
  description: "QR attendance for school and organization events",
  address: "",
  contact: "",
  footer_note: "This document was generated from GatePass records.",
  prepared_by: "",
  noted_by: "",
};

export async function fetchOrg(): Promise<Org> {
  const { data } = await db
    .from("org_settings")
    .select("name,description,address,contact,footer_note,prepared_by,noted_by")
    .maybeSingle();
  return { ...DEFAULT_ORG, ...(data as Partial<Org> | null) };
}

export async function saveOrg(org: Org) {
  const { data, error } = await db.from("org_settings").update(org).eq("id", true).select("id");
  return !error && data.length > 0;
}
