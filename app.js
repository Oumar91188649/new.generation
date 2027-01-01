// Après déploiement du backend, remplace cette adresse par l'URL HTTPS de ton API FastAPI.
const API_BASE = "http://127.0.0.1:8000/api";
let adminToken = sessionStorage.getItem("ng_admin_token") || "";

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(path, options={}) {
  const headers = new Headers(options.headers || {});
  if (adminToken) headers.set("Authorization", `Bearer ${adminToken}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type","application/json");
  const response = await fetch(`${API_BASE}${path}`, {...options, headers});
  const data = response.status === 204 ? null : await response.json().catch(()=>({detail:"Réponse invalide du serveur"}));
  if (!response.ok) throw new Error(data?.detail || "Une erreur est survenue.");
  return data;
}
function mediaURL(path){ if(!path) return ""; return path.startsWith("http") ? path : `${API_BASE.replace("/api","")}${path}`; }
function youtubeEmbed(url){
  try { const u=new URL(url); let id=""; if(u.hostname.includes("youtu.be")) id=u.pathname.slice(1); else if(u.hostname.includes("youtube.com")) id=u.searchParams.get("v") || u.pathname.split("/").pop(); return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : ""; } catch{return "";}
}
function setFeedback(id,msg){const el=document.getElementById(id);if(el)el.textContent=msg;}

async function loadPublic(){
  try{
    const [players,videos,trainings,messages]=await Promise.all([api("/players"),api("/videos"),api("/trainings"),api("/messages")]);
    $("#playersGrid").innerHTML=players.length?players.map(p=>`<article class="player-card"><img src="${mediaURL(p.photo_url)}" alt="Photo de ${escapeHTML(p.name)}"><div class="player-info"><small>${escapeHTML(p.position||"JOUEUR")} ${p.number?` · N° ${p.number}`:""}</small><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.bio||"Membre de NEW GENERATION")}</p></div></article>`).join(""):'<div class="empty-state">Aucun joueur publié pour le moment.</div>';
    $("#videosGrid").innerHTML=videos.length?videos.map(v=>{const embed=youtubeEmbed(v.url);return `<article class="video-card"><div class="video-frame">${embed?`<iframe src="${embed}" title="${escapeHTML(v.title)}" allowfullscreen loading="lazy"></iframe>`:`<a href="${escapeHTML(v.url)}" target="_blank" rel="noopener">▶</a>`}</div><div><h3>${escapeHTML(v.title)}</h3><p>${escapeHTML(v.description||"Vidéo du club")}</p><a class="video-share" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(v.title+" "+v.url)}">Partager sur WhatsApp ↗</a></div></article>`}).join(""):'<div class="empty-state dark-empty">Aucune vidéo publiée pour le moment.</div>';
    $("#trainingList").innerHTML=trainings.length?trainings.map((t,i)=>`<article class="training-card"><span class="day">${String(i+1).padStart(2,"0")}</span><div><h3>${escapeHTML(t.title)}</h3><p>${escapeHTML(t.details)}</p><small>${escapeHTML(t.schedule||"Programme du club")}</small></div></article>`).join(""): '<div class="empty-state">Aucune séance publiée pour le moment.</div>';
    $("#messagesList").innerHTML=messages.length?messages.map(m=>`<article class="message-card"><small>${escapeHTML(m.audience||"COMMUNICATION DU CLUB")} · ${new Date(m.created_at).toLocaleDateString("fr-FR")}</small><p>${escapeHTML(m.content)}</p></article>`).join(""):'<div class="empty-state">Aucune communication publiée pour le moment.</div>';
    if(adminToken) await loadAdminLists();
  }catch(error){console.warn(error);["playersGrid","videosGrid","trainingList","messagesList"].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML='<div class="empty-state">Le serveur n’est pas encore connecté. Lance FastAPI pour afficher les données.</div>';});}
}
function openModal(){ $("#adminModal").classList.add("open"); $("#adminModal").setAttribute("aria-hidden","false"); }
function closeModal(){ $("#adminModal").classList.remove("open"); $("#adminModal").setAttribute("aria-hidden","true"); }
function showDashboard(){ $("#loginPanel").hidden=true; $("#dashboardPanel").hidden=false; }
function showLogin(){ $("#loginPanel").hidden=false; $("#dashboardPanel").hidden=true; }
async function loadAdminLists(){
  try{
    const [p,v,t,m]=await Promise.all([api("/players"),api("/videos"),api("/trainings"),api("/messages")]);
    const render=(items,container,type)=>{const el=document.getElementById(container);el.innerHTML=items.map(x=>`<div class="admin-item"><span>${escapeHTML(x.name||x.title||x.content.slice(0,65))}</span><button data-delete="${type}" data-id="${x.id}">Supprimer</button></div>`).join("")||"<small>Aucun élément.</small>";};
    render(p,"adminPlayers","players");render(v,"adminVideos","videos");render(t,"adminTrainings","trainings");render(m,"adminMessages","messages");
  }catch(e){console.error(e);}
}
$("#openAdmin").addEventListener("click",openModal); $("#closeAdmin").addEventListener("click",closeModal);
$("#adminModal").addEventListener("click",e=>{if(e.target.id==="adminModal")closeModal();});
$("#menuToggle").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
$("#shareClub").addEventListener("click",()=>{const url=location.href;window.open(`https://wa.me/?text=${encodeURIComponent("Découvre NEW GENERATION, notre club sportif de football : "+url)}`,"_blank","noopener");});
$("#loginForm").addEventListener("submit",async e=>{e.preventDefault();setFeedback("loginFeedback","Connexion…");try{const result=await api("/admin/login",{method:"POST",body:JSON.stringify({password:$("#adminPassword").value})});adminToken=result.access_token;sessionStorage.setItem("ng_admin_token",adminToken);showDashboard();await loadAdminLists();setFeedback("loginFeedback","");}catch(err){setFeedback("loginFeedback",err.message);}});
$("#logoutBtn").addEventListener("click",()=>{adminToken="";sessionStorage.removeItem("ng_admin_token");showLogin();$("#adminPassword").value="";});
document.querySelectorAll(".admin-tabs button").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".admin-tabs button").forEach(b=>b.classList.remove("active"));document.querySelectorAll(".admin-pane").forEach(p=>p.classList.remove("active"));btn.classList.add("active");$("#"+btn.dataset.tab).classList.add("active");}));
async function submitForm(formId,endpoint,feedbackId,makeBody){
  const form=document.getElementById(formId);form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector("button[type=submit],button:not([type])");button.disabled=true;setFeedback(feedbackId,"Enregistrement…");try{await api(endpoint,{method:"POST",body:makeBody(new FormData(form))});form.reset();setFeedback(feedbackId,"Publication réussie.");await loadPublic();await loadAdminLists();}catch(err){setFeedback(feedbackId,err.message);}finally{button.disabled=false;}});
}
submitForm("playerForm","/players","playerFeedback",fd=>{const body=new FormData();["name","position","number","bio"].forEach(k=>body.append(k,fd.get(k)||""));body.append("photo",fd.get("photo"));return body;});
submitForm("videoForm","/videos","videoFeedback",fd=>JSON.stringify(Object.fromEntries(fd)));
submitForm("trainingForm","/trainings","trainingFeedback",fd=>JSON.stringify(Object.fromEntries(fd)));
submitForm("messageForm","/messages","messageFeedback",fd=>JSON.stringify(Object.fromEntries(fd)));
document.addEventListener("click",async e=>{const btn=e.target.closest("[data-delete]");if(!btn)return;if(!confirm("Supprimer cet élément ?"))return;try{await api(`/${btn.dataset.delete}/${btn.dataset.id}`,{method:"DELETE"});await loadPublic();await loadAdminLists();}catch(err){alert(err.message);}});
$("#year").textContent=new Date().getFullYear();
if(adminToken) {showDashboard();}
loadPublic();
