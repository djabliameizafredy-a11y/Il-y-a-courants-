"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Composer, PostCard, PostDetail } from "@/components/Feed";
import { Header } from "@/components/ui";
import { useApp } from "@/components/store";
import { api } from "@/lib/api";
import { fr } from "@/lib/fr";
import type { NewPost, Post, PostKind } from "@/types";

// Fil d'actualités sans fin : on charge la suite quand le bas approche. Publier : bouton en haut.
export default function News() {
  const { zones, say } = useApp();
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [compose, setCompose] = useState<PostKind | null>(null);
  const [detail, setDetail] = useState<Post | null>(null);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const load = useCallback(async (c: string | null) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await api.listPosts(c);
      setItems((cur) => (c === null ? r.items : [...cur, ...r.items]));
      setCursor(r.nextCursor);
      if (!r.nextCursor) setDone(true);
    } catch { say(fr.error); } finally { busy.current = false; }
  }, [say]);

  useEffect(() => { load(null); }, [load]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || done || !cursor) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) load(cursor); }, { rootMargin: "700px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, done, load, items.length]); // items.length : on se ré-abonne après chaque page, au cas où le bas serait déjà visible

  const like = async (p: Post) => {
    const l = !p.liked;
    setItems((cur) => cur.map((x) => (x.id === p.id ? { ...x, liked: l, likes: x.likes + (l ? 1 : -1) } : x)));
    try { await api.likePost(p.id, l); } catch { setItems((cur) => cur.map((x) => (x.id === p.id ? p : x))); say(fr.error); }
  };
  const publish = async (np: NewPost) => {
    const p = await api.createPost(np);
    setItems((cur) => [p, ...cur]);
    say("Publié ✓");
  };

  return (
    <>
      <Header title="Actualités" plus="Publier" items={[
        { label: "Actualité", sub: "Une nouvelle pour ton quartier", go: () => setCompose("news") },
        { label: "Publicité", sub: "Fais connaître ton offre", go: () => setCompose("ad") },
        { label: "Info", sub: "Une info utile à partager", go: () => setCompose("info") },
      ]} />
      <button type="button" className="compose glass" onClick={() => setCompose("news")}>
        <span className="av" style={{ background: "var(--btn)", color: "var(--btnt)" }} aria-hidden="true">+</span>
        <span>Quoi de neuf dans ton quartier ?</span>
        <b className="btn sm">Publier</b>
      </button>
      {items.map((p) => <PostCard key={p.id} p={p} zones={zones} onLike={like} onMore={setDetail} />)}
      {!done && <div ref={sentinel} className="sentinel" role="status" aria-label="Chargement"><i className="spin" /></div>}
      {compose && <Composer zones={zones} kind={compose} onClose={() => setCompose(null)} onPublish={publish} />}
      {detail && <PostDetail p={detail} zones={zones} onClose={() => setDetail(null)} />}
    </>
  );
}
