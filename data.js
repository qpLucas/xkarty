/* Datová vrstva – sdílí ji web (index.html) i admin (admin.html).
   S vyplněnými Supabase klíči čte a ukládá do Supabase,
   bez nich běží v ukázkovém režimu (data jen v paměti prohlížeče). */
window.Data = (() => {
  const K = window.KONFIG;
  const live = !!(K.supabaseUrl && K.supabaseKey && window.supabase);
  const sb = live ? window.supabase.createClient(K.supabaseUrl, K.supabaseKey) : null;

  const DEMO = [
    ["sbirka","Martin Brodeur","1990-91","O-Pee-Chee Premier","Základní"],
    ["sbirka","Martin Brodeur","1992-93","Upper Deck","Základní"],
    ["sbirka","Martin Brodeur","1995-96","Upper Deck","Electric Ice"],
    ["sbirka","Martin Brodeur","1997-98","SP Authentic","Základní"],
    ["sbirka","Martin Brodeur","1998-99","Pacific","Ice Blue"],
    ["sbirka","Martin Brodeur","1998-99","Pacific","Základní"],
    ["sbirka","Pavel Bure","1991-92","Upper Deck","Základní"],
    ["sbirka","Pavel Bure","1991-92","Pro Set","Základní"],
    ["sbirka","Pavel Bure","1994-95","Pinnacle","Artist's Proof"],
    ["sbirka","Pavel Bure","1997-98","Upper Deck","Základní"],
    ["sbirka","Pavel Bure","1998-99","Pacific","Ice Blue"],
    ["sbirka","Dominik Hašek","1992-93","Upper Deck","Základní"],
    ["sbirka","Jaromír Jágr","1990-91","Upper Deck","Základní"],
    ["sbirka","Patrick Roy","1997-98","SP Authentic","Základní"],
    ["wishlist","Martin Brodeur","1996-97","Select Certified","Mirror Gold"],
    ["wishlist","Pavel Bure","1992-93","Upper Deck","Gordie Howe Selects"],
    ["wishlist","Martin Brodeur","1999-00","SP Authentic","Sign of the Times"],
    ["wishlist","Pavel Bure","1995-96","Upper Deck","Electric Ice Gold"],
    ["prodej","Teemu Selänne","1992-93","Upper Deck","Základní","150 Kč",""],
    ["prodej","Pavel Bure","1993-94","Leaf","Základní","80 Kč",""],
    ["prodej","Martin Brodeur","1997-98","Pacific","Copper","350 Kč","rezervováno"],
    ["prodej","Joe Sakic","1996-97","Fleer Ultra","Základní","60 Kč",""]
  ].map(([sekce,hrac,rok,set,typ,cena="",stav=""], i) => ({ id:"demo"+i, sekce, hrac, rok, set, typ, cena, stav, foto:"", foto_cesta:"" }));
  let demo = DEMO.slice();

  // DB používá sloupec "sada" (slovo "set" je v SQL vyhrazené)
  const fromRow = r => ({ id:r.id, sekce:r.sekce, hrac:r.hrac||"", rok:r.rok||"", set:r.sada||"", typ:r.typ||"",
    cena:r.cena||"", stav:r.stav||"", foto: /^https:\/\//.test(r.foto||"") ? r.foto : "", foto_cesta:r.foto_cesta||"", wide: /-w\.jpg$/.test(r.foto_cesta||""),
    poradi: typeof r.poradi === "number" ? r.poradi : null });
  const toRow = k => ({ sekce:k.sekce, hrac:k.hrac, rok:k.rok, sada:k.set, typ:k.typ,
    cena:k.cena||null, stav:k.stav||null, foto:k.foto||null, foto_cesta:k.foto_cesta||null, poradi:k.poradi ?? null });
  const bezPoradi = e => (e && /poradi/.test(e.message||"")) ? new Error("V databázi chybí sloupec pro pořadí karet. Spusť v Supabase SQL příkaz z návodu (alter table … poradi).") : e;

  // zmenší fotku na max. 1400 px a uloží jako JPEG – šetří místo i data návštěvníků
  async function zmensit(file, max = 1400){
    const img = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const wide = c.width > c.height;   // karta na šířku
    return new Promise((ok, err) => c.toBlob(b => b ? ok({ blob:b, wide }) : err(new Error("Fotku se nepodařilo zpracovat.")), "image/jpeg", 0.85));
  }

  async function nahrat(sekce, file){
    const { blob, wide } = await zmensit(file);
    const nahled = (await zmensit(file, 560)).blob;   // malý náhled do mřížky, velká fotka až po kliknutí
    if (!live) return { foto: URL.createObjectURL(blob), foto_cesta: "", wide };
    // karta na šířku má v názvu souboru "-w", web podle toho ví, jak ji zobrazit
    const cesta = `${sekce}/${Date.now()}-${Math.random().toString(36).slice(2,8)}${wide ? "-w" : ""}.jpg`;
    const { error } = await sb.storage.from(K.bucket).upload(cesta, blob, { contentType:"image/jpeg" });
    if (error) throw error;
    // náhled se jmenuje stejně, jen s koncovkou "-t.jpg"
    await sb.storage.from(K.bucket).upload(cesta.replace(/\.jpg$/, "-t.jpg"), nahled, { contentType:"image/jpeg" }).catch(() => {});
    return { foto: sb.storage.from(K.bucket).getPublicUrl(cesta).data.publicUrl, foto_cesta: cesta, wide };
  }
  async function smazatFoto(cesta){
    if (live && cesta) await sb.storage.from(K.bucket).remove([cesta, cesta.replace(/\.jpg$/, "-t.jpg")]);
  }

  return {
    live,
    async list(){
      if (!live) return demo.slice();
      const { data, error } = await sb.from("karty").select("*");
      if (error) throw error;
      return data.map(fromRow);
    },
    // k = karta; file = nová fotka (nepovinné); vrací uloženou kartu
    async save(k, file){
      const old = k.foto_cesta;
      if (file) Object.assign(k, await nahrat(k.sekce, file));
      if (!live){
        if (k.id) demo = demo.map(d => d.id===k.id ? {...k} : d);
        else { k.id = "demo" + Date.now(); demo.push({...k}); }
        return k;
      }
      const q = k.id ? sb.from("karty").update(toRow(k)).eq("id", k.id) : sb.from("karty").insert(toRow(k));
      const { data, error } = await q.select().single();
      if (error){ if (file) await smazatFoto(k.foto_cesta); throw bezPoradi(error); }
      if (file && old && old !== k.foto_cesta) await smazatFoto(old).catch(()=>{});
      return fromRow(data);
    },
    // uloží nové pořadí karet: [{id, poradi}]
    async setPoradi(list){
      if (!live){ for (const x of list) demo = demo.map(d => d.id===x.id ? {...d, poradi:x.poradi} : d); return; }
      for (const x of list){
        const { error } = await sb.from("karty").update({ poradi:x.poradi }).eq("id", x.id);
        if (error) throw bezPoradi(error);
      }
    },
    async remove(k){
      if (!live){ demo = demo.filter(d => d.id !== k.id); return; }
      const { error } = await sb.from("karty").delete().eq("id", k.id);
      if (error) throw error;
      await smazatFoto(k.foto_cesta).catch(()=>{});
    },
    // doplní malý náhled ke kartě nahrané dřív (stáhne velkou fotku a zmenší ji)
    // vrací "ok" = vytvořeno, "skip" = náhled už existuje / karta nemá fotku
    async doplnNahled(k){
      if (!live || !k.foto || !k.foto_cesta) return "skip";
      const cesta = k.foto_cesta.replace(/\.jpg$/, "-t.jpg");
      const r = await fetch(k.foto, { cache:"no-store" });
      if (!r.ok) throw new Error("Fotku se nepodařilo stáhnout (" + r.status + ").");
      const { blob } = await zmensit(await r.blob(), 560);
      const { error } = await sb.storage.from(K.bucket).upload(cesta, blob, { contentType:"image/jpeg", upsert:false });
      if (error){ if (/exist|duplicate/i.test(error.message || "")) return "skip"; throw error; }
      return "ok";
    },
    async session(){
      if (!live) return { demo:true };
      return (await sb.auth.getSession()).data.session;
    },
    async login(email, heslo){
      const { error } = await sb.auth.signInWithPassword({ email, password: heslo });
      if (error) throw error;
    },
    async logout(){ if (live) await sb.auth.signOut(); }
  };
})();

/* Společné pomůcky */
window.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// řazení: ročník → set → tvoje pořadí (z adminu) → jméno hráče
const por = k => typeof k.poradi === "number" ? k.poradi : Infinity;
window.byYearSet = (a,b) => a.rok.localeCompare(b.rok) || a.set.localeCompare(b.set,"cs") || (por(a) - por(b) || 0) || a.hrac.localeCompare(b.hrac,"cs");
// zástupný obrázek karty, když chybí fotka
window.ph = k => {
  const hues = [205,350,30,140,265,190,10,45];
  let h = 0; for (const ch of k.set) h = (h*31 + ch.charCodeAt(0)) >>> 0;
  const hue = hues[h % hues.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 38%)"/><stop offset="1" stop-color="hsl(${hue} 70% 18%)"/></linearGradient></defs><rect width="250" height="350" rx="10" fill="url(#a)"/><rect x="12" y="12" width="226" height="326" rx="6" fill="none" stroke="#ffffff66" stroke-width="2"/><text x="125" y="44" text-anchor="middle" font-family="Arial Narrow,Arial" font-weight="700" font-size="17" fill="#fff">${esc(k.set.toUpperCase())}</text><circle cx="125" cy="150" r="52" fill="#ffffff22"/><text x="125" y="166" text-anchor="middle" font-family="Arial" font-size="44" font-weight="700" fill="#ffffffcc">${esc(k.hrac.split(" ").map(w=>w[0]).join(""))}</text><text x="125" y="250" text-anchor="middle" font-family="Arial" font-weight="700" font-size="19" fill="#fff">${esc(k.hrac)}</text><text x="125" y="276" text-anchor="middle" font-family="Arial" font-size="14" fill="#ffffffcc">${esc(k.typ)}</text><text x="125" y="318" text-anchor="middle" font-family="Arial" font-size="15" fill="#ffffffaa">${esc(k.rok)}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};
