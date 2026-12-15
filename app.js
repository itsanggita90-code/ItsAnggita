(() => {
  const $ = (id) => document.getElementById(id);
  const cfgOk = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("PROJECT-REF") && !window.SUPABASE_ANON_KEY.includes("YOUR_");
  let sb = null, currentUser = null, profile = null;
  if (cfgOk && window.supabase) sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

  function notice(msg, error=false){ $("notice").textContent=msg; $("notice").style.color=error?"#ff9cba":"#d8baff"; }
  function openAccount(mode="login"){
    $("account-area").classList.remove("hidden");
    setMode(mode);
    $("account-area").scrollIntoView({behavior:"smooth",block:"center"});
  }
  function setMode(mode){
    $("login-form").classList.toggle("hidden",mode!=="login");
    $("register-form").classList.toggle("hidden",mode!=="register");
    $("tab-login").classList.toggle("active",mode==="login");
    $("tab-register").classList.toggle("active",mode==="register");
    $("account-title").textContent=mode==="login"?"Login anggota":"Daftar anggota";
  }
  function ready(){
    if(!sb){notice("Konfigurasi Supabase belum diisi. Ikuti README untuk menghubungkan database.",true);return false;}
    return true;
  }
  async function loadProfile(){
    const {data,error}=await sb.from("profiles").select("id,username,status,role").eq("id",currentUser.id).single();
    if(error){notice("Profil belum tersedia. Coba refresh atau periksa SQL Supabase.",true);return;}
    profile=data;
    $("auth-panel").classList.add("hidden"); $("member-panel").classList.remove("hidden");
    if(profile.role==="admin"){
      $("member-status").textContent="Login sebagai admin.";
      $("admin-tools").classList.remove("hidden"); $("gallery-panel").classList.remove("hidden");
      await loadPending(); await loadGallery();
    } else if(profile.status==="approved"){
      $("member-status").textContent="Akun disetujui. Selamat datang, "+profile.username+".";
      $("gallery-panel").classList.remove("hidden"); await loadGallery();
    } else if(profile.status==="rejected"){
      $("member-status").textContent="Pendaftaran belum disetujui. Hubungi admin jika ada pertanyaan.";
    } else {
      $("member-status").textContent="Pendaftaran diterima dan sedang menunggu persetujuan admin. Konten privat belum bisa dibuka.";
    }
  }
  async function loadPending(){
    const {data,error}=await sb.from("profiles").select("id,username,created_at").eq("status","pending").neq("role","admin").order("created_at");
    if(error){$("pending-list").textContent="Tidak dapat memuat anggota.";return;}
    const box=$("pending-list"); box.innerHTML="";
    if(!data.length){box.textContent="Tidak ada pendaftaran yang menunggu.";return;}
    data.forEach(p=>{
      const row=document.createElement("div");row.className="pending-row";
      const info=document.createElement("div");info.innerHTML="<strong></strong><small></small>";
      info.querySelector("strong").textContent=p.username||"Tanpa username";
      info.querySelector("small").textContent=p.id;
      const actions=document.createElement("div");
      const approve=document.createElement("button");approve.className="btn btn-primary";approve.textContent="Setujui";
      approve.onclick=()=>updateStatus(p.id,"approved");
      const reject=document.createElement("button");reject.className="btn btn-outline";reject.textContent="Tolak";
      reject.onclick=()=>updateStatus(p.id,"rejected");
      actions.append(approve,reject);row.append(info,actions);box.append(row);
    });
  }
  async function updateStatus(id,status){
    const {error}=await sb.from("profiles").update({status}).eq("id",id);
    if(error){notice("Gagal mengubah status: "+error.message,true);return;}
    notice("Status anggota diperbarui.");await loadPending();
  }
  async function loadGallery(){
    const {data,error}=await sb.from("media_items").select("id,title,object_path,media_type,created_at").order("created_at",{ascending:false});
    if(error){notice("Galeri belum dapat dimuat. Pastikan tabel dan policy sudah dibuat.",true);return;}
    const box=$("gallery");box.innerHTML="";
    if(!data.length){box.textContent="Belum ada konten. Admin dapat menambahkan file melalui Supabase Storage dan tabel media_items.";return;}
    for(const item of data){
      const {data:file,error:fileError}=await sb.storage.from("private-media").createSignedUrl(item.object_path,300);
      if(fileError) continue;
      const card=document.createElement("article");card.className="media-card";
      const media=document.createElement(item.media_type==="video"?"video":"img");
      media.src=file.signedUrl;
      if(item.media_type==="video"){media.controls=true;media.playsInline=true;} else {media.alt=item.title||"Foto privat";}
      const title=document.createElement("p");title.textContent=item.title||"Konten privat";
      card.append(media,title);box.append(card);
    }
  }
  $("open-login").onclick=()=>openAccount("login");
  $("hero-login").onclick=()=>openAccount("login");
  $("open-register").onclick=()=>openAccount("register");
  $("close-account").onclick=()=>$("account-area").classList.add("hidden");
  $("tab-login").onclick=()=>setMode("login");
  $("tab-register").onclick=()=>setMode("register");
  $("register-form").onsubmit=async e=>{
    e.preventDefault();if(!ready())return;
    const username=$("register-username").value.trim(),email=$("register-email").value.trim(),password=$("register-password").value;
    if(!/^[a-zA-Z0-9_.-]{3,24}$/.test(username)){notice("Username 3–24 karakter: huruf, angka, titik, garis bawah atau minus.",true);return;}
    const {error}=await sb.auth.signUp({email,password,options:{data:{username}}});
    if(error){notice(error.message,true);return;}
    notice("Pendaftaran dikirim. Periksa Gmail untuk verifikasi jika diminta. Setelah itu tunggu admin menyetujui akun.");
    $("register-form").reset();
  };
  $("login-form").onsubmit=async e=>{
    e.preventDefault();if(!ready())return;
    const {data,error}=await sb.auth.signInWithPassword({email:$("login-email").value.trim(),password:$("login-password").value});
    if(error){notice(error.message,true);return;}
    currentUser=data.user;await loadProfile();
  };
  $("logout").onclick=async()=>{await sb.auth.signOut();currentUser=null;profile=null;$("member-panel").classList.add("hidden");$("auth-panel").classList.remove("hidden");notice("Kamu sudah keluar.");};
  if(sb){
    sb.auth.getSession().then(async({data})=>{if(data.session){currentUser=data.session.user;await loadProfile();}});
    sb.auth.onAuthStateChange(async(_event,session)=>{if(session&&(!currentUser||currentUser.id!==session.user.id)){currentUser=session.user;await loadProfile();}});
  } else {
    $("notice").textContent="Website siap ditautkan ke Supabase. Buka README untuk langkah konfigurasi.";
  }
})();
