// Identifiant anonyme stocké dans le navigateur. Jamais dans l'URL.
export function getAnonId(): string {
  try {
    let id = localStorage.getItem("yac_anon");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("yac_anon", id); }
    return id;
  } catch { return "00000000-0000-4000-8000-000000000000"; }
}
