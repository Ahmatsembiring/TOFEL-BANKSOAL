import { createClient } from "@supabase/supabase-js";
import type { State } from "./model";

export const online = import.meta.env.MODE === "online";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Supabase menghapus fragmen URL saat memulihkan sesi.
export const recoveryLink = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
export const client = online && url && key?.startsWith("sb_publishable_") ? createClient(url, key) : null;
// Telemetri tidak boleh menghalangi login, pemutaran audio, atau penyimpanan progres.
export function reportActivity(event_kind: "opened" | "load_error" | "save_error" | "audio_error") {
  if (!client) return;
  void client.rpc("toefl_report", { event_kind }).then(
    () => {},
    () => {},
  );
}

export type Access = "admin" | "approved" | "pending" | "rejected" | "revoked";
export type Member = {
  id: string;
  email: string;
  status: Exclude<Access, "admin">;
  verified: boolean;
  created: string;
};
export let admin = false;
export function mayEdit() {
  return !online || admin;
}

export async function access(): Promise<Access> {
  const { data, error } = await client!.rpc("toefl_access");
  if (error || !["admin", "approved", "pending", "rejected", "revoked"].includes(data))
    throw Error("Status akses belum bisa diperiksa. Coba lagi atau hubungi admin.");
  return data;
}

export async function members(member_id?: string, decision?: Member["status"]): Promise<Member[]> {
  const { data, error } = await client!.rpc("toefl_members", { member_id, decision });
  if (error?.message === "Akun belum terverifikasi atau tidak ditemukan" && decision === "approved")
    throw Error(
      "Perbarui daftar. Jika email belum terverifikasi, jalankan supabase/approval.sql di Supabase agar bisa menyetujui lebih dulu.",
    );
  if (error || !Array.isArray(data)) throw Error("Daftar pendaftar gagal diperbarui. Coba lagi.");
  return data;
}

let userId = "";
let materialRevision = 0;
export async function loadOnline(id: string, name: string, role: Access) {
  const [material, progress] = await Promise.all([
    client!.from("toefl_material").select("body,rev").eq("id", 1).single(),
    client!.from("toefl_progress").select("body,rev").eq("user_id", id).maybeSingle(),
  ]);
  if (material.error || progress.error || !material.data?.body.questions?.length) {
    reportActivity("load_error");
    throw Error("Data belajar belum bisa dibuka. Periksa koneksi atau hubungi admin.");
  }
  reportActivity("opened");
  userId = id;
  admin = role === "admin";
  materialRevision = material.data.rev;
  const personal = progress.data?.body || {};
  return {
    ...personal,
    ...material.data.body,
    rev: progress.data?.rev || 0,
    prefs: { name, ...personal.prefs, engine: "Browser" },
  };
}

export async function saveOnline(snapshot: State, patch: Partial<State>, rev: number) {
  const { questions, passages, files, topics, rev: _, ...personal } = snapshot;
  if (patch.questions || patch.passages) {
    if (!admin) throw Error("Hanya admin dapat mengubah bank soal.");
    const result = await client!
      .from("toefl_material")
      .update({ body: { questions, passages, files, topics }, rev: materialRevision + 1 })
      .eq("id", 1)
      .eq("rev", materialRevision)
      .select("rev")
      .single();
    if (result.error) throw Error("Bank soal gagal disimpan. Periksa koneksi atau muat ulang.");
    materialRevision = result.data.rev;
  }
  if (!Object.keys(patch).some((k) => Object.hasOwn(personal, k))) return rev;
  const table = client!.from("toefl_progress");
  const next = { user_id: userId, body: personal, rev: rev + 1 };
  const write = rev === 0 ? table.insert(next) : table.update(next).eq("user_id", userId).eq("rev", rev);
  const result = await write.select("rev").single();
  if (result.error || result.data?.rev !== next.rev)
    throw Error("Periksa koneksi, izin akses, atau perubahan di perangkat lain.");
  return result.data.rev;
}
