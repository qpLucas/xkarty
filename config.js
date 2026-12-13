/* =====================================================================
   NASTAVENÍ WEBU – jediný soubor, který kdy budeš upravovat ručně.
   Karty už nepřidáváš sem, ale přes admin.html.
   ===================================================================== */
window.KONFIG = {

  /* --- Supabase (najdeš v Supabase: Project Settings → API) ---
     Dokud jsou prázdné, web i admin běží v ukázkovém režimu
     s ukázkovými kartami a nic se neukládá. */
  supabaseUrl: "https://iumqrycwiqnqzqzqdttc.supabase.co",          // např. "https://abcdefgh.supabase.co"
  supabaseKey: "sb_publishable_nlxZAPZR-be2jVqMtvsqOQ_fAfbd0Gy",          // "anon public" klíč (může být veřejně, je to bezpečné)
  bucket: "karty",          // název úložiště fotek (nech tak)
  adminEmail: "karty-admin@example.com",           // vymyšlený e-mail admina ze Supabase, např. "karty-admin@example.com" (viz návod)

  profil: {
    jmeno: "Lukas Charvat",
    overeny: true,          // modrá fajfka vedle jména
    handle: "@lucascharvat",
    popis: "Sbírám hokejové karty z devadesátek a přelomu tisíciletí. Sbírám převážně nostalgii, na hodnotu nehledím.",
    avatar: "avatar.jpg",
    xOdkaz: "https://x.com/lucascharvat",
    fbOdkaz: "https://www.facebook.com/profile.php?id=100003076097786",
    // e-mail je rozdělený na dvě části, aby ho roboti nenašli v kódu stránky
    mailJmeno: "luk.charvat",
    mailDomena: "seznam.cz"
  },

  // Hráči s vlastní podzáložkou v Moje sbírka (jméno musí sedět přesně jako u karet)
  hlavniHraci: ["Martin Brodeur", "Pavel Bure"]
};
