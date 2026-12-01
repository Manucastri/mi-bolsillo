import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat("es-CO", {style:"currency",currency:"COP",maximumFractionDigits:0}).format(Number(n)||0);
const today = new Date();
let supabase, user, transactions=[], fixedExpenses=[], goals=[], signupMode=false;
const monthKey = (d) => { const x=new Date(d+"T12:00:00"); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}`; };
const currentMonth = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}`;
const monthName = today.toLocaleDateString("es-CO",{month:"long",year:"numeric"});
$("month-label").textContent = monthName.charAt(0).toUpperCase()+monthName.slice(1);
$("today-label").textContent = today.toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
$("tx-date").value = today.toISOString().slice(0,10);

function notify(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function setAuthMessage(msg){$("auth-message").textContent=msg}
function showAuth(){ $("auth-screen").classList.remove("hidden"); $("app").classList.add("hidden"); }
function showApp(){ $("auth-screen").classList.add("hidden"); $("app").classList.remove("hidden"); }
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

async function init(){
  if(!SUPABASE_URL.startsWith("http") || SUPABASE_ANON_KEY.startsWith("PEGA_")){
    setAuthMessage("Falta configurar Supabase. Sigue el archivo README.md para conectar tu base de datos.");
    $("auth-submit").disabled=true;
    return;
  }
  supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  const {data:{session}}=await supabase.auth.getSession();
  if(session){user=session.user;await loadData();showApp();}
  supabase.auth.onAuthStateChange(async(_event,session)=>{if(session){user=session.user;await loadData();showApp()}else{user=null;showAuth()}});
}
$("toggle-auth").addEventListener("click",()=>{signupMode=!signupMode;$("auth-submit").textContent=signupMode?"Crear cuenta":"Ingresar";$("toggle-auth").textContent=signupMode?"¿Ya tienes cuenta? Ingresar":"¿No tienes cuenta? Crear una cuenta";setAuthMessage("")});
$("auth-form").addEventListener("submit",async e=>{e.preventDefault();if(!supabase)return;const email=$("auth-email").value.trim(),password=$("auth-password").value;const fn=signupMode?supabase.auth.signUp({email,password}):supabase.auth.signInWithPassword({email,password});const {data,error}=await fn;if(error)return setAuthMessage(error.message);if(signupMode&&!data.session)setAuthMessage("Cuenta creada. Revisa tu correo para confirmar el registro y luego ingresa.");else setAuthMessage("Acceso correcto.")});
$("logout").addEventListener("click",()=>supabase?.auth.signOut());

async function loadData(){
  const [t,f,g]=await Promise.all([
    supabase.from("transactions").select("*").order("transaction_date",{ascending:false}),
    supabase.from("fixed_expenses").select("*").order("created_at",{ascending:false}),
    supabase.from("savings_goals").select("*").order("created_at",{ascending:false})
  ]);
  if(t.error||f.error||g.error){notify("No se pudieron cargar algunos datos. Revisa que ejecutaste el SQL de Supabase.");console.error(t.error,f.error,g.error)}
  transactions=t.data||[];fixedExpenses=f.data||[];goals=g.data||[];renderAll();
}
function monthTransactions(){return transactions.filter(x=>monthKey(x.transaction_date)===currentMonth)}
function totals(){
 const m=monthTransactions(),income=m.filter(x=>x.type==="income"&&x.status==="paid").reduce((a,x)=>a+Number(x.amount),0);
 const expense=m.filter(x=>x.type==="expense"&&x.status==="paid").reduce((a,x)=>a+Number(x.amount),0);
 const saved=goals.reduce((a,x)=>a+Number(x.saved_amount),0);
 return {income,expense,balance:income-expense,saved};
}
function txHTML(x){
 const isIncome=x.type==="income";
 return `<div class="transaction-item"><div class="tx-icon ${isIncome?"":"expense"}">${isIncome?"↗":"↘"}</div><div class="tx-info"><b>${escapeHtml(x.description)}</b><small>${escapeHtml(x.category)} · ${new Date(x.transaction_date+"T12:00:00").toLocaleDateString("es-CO",{day:"numeric",month:"short"})} · ${x.status==="pending"?"Pendiente":isIncome?"Recibido":"Pagado"}</small></div><span class="tx-amount ${isIncome?"positive":"negative"}">${isIncome?"+":"−"}${money(x.amount)}</span><button class="small-btn" data-delete-tx="${x.id}" title="Eliminar">×</button></div>`;
}
function goalHTML(g,compact=false){
 const pct=Math.min(100,Math.round(Number(g.saved_amount)/Number(g.target_amount)*100));
 return `<div class="goal-item"><div class="goal-head"><span>${escapeHtml(g.name)}</span><small>${pct}%</small></div><div class="progress"><span style="width:${pct}%"></span></div><div class="goal-foot"><span>${money(g.saved_amount)} ahorrados</span><span>${money(g.target_amount)}</span></div>${compact?"":`<div class="goal-actions"><button class="small-btn" data-contribute="${g.id}">＋ Añadir ahorro</button><button class="small-btn" data-delete-goal="${g.id}">Eliminar</button></div>`}</div>`;
}
function renderAll(){
 const t=totals();$("total-income").textContent=money(t.income);$("total-expenses").textContent=money(t.expense);$("available-balance").textContent=money(t.balance);$("total-saved").textContent=money(t.saved);
 $("recent-list").innerHTML=transactions.length?transactions.slice(0,5).map(txHTML).join(""):`<div class="empty-state">Todavía no tienes movimientos. Registra el primero.</div>`;
 $("all-transactions").innerHTML=transactions.length?transactions.map(txHTML).join(""):`<div class="empty-state">No hay movimientos registrados.</div>`;
 $("home-goals").innerHTML=goals.length?goals.slice(0,4).map(g=>goalHTML(g,true)).join(""):`<div class="empty-state">Crea una meta para empezar a ahorrar.</div>`;
 $("all-goals").innerHTML=goals.length?goals.map(g=>`<article class="goal-card">${goalHTML(g)}<div class="goal-number">${money(g.target_amount)}</div><small class="muted">Meta total${g.target_date?" · Fecha objetivo: "+new Date(g.target_date+"T12:00:00").toLocaleDateString("es-CO"):""}</small></article>`).join(""):`<div class="empty-state">Todavía no tienes metas.</div>`;
 $("fixed-list").innerHTML=fixedExpenses.length?fixedExpenses.map(f=>`<article class="fixed-card"><div class="fixed-card-top"><h3>${escapeHtml(f.name)}</h3><span class="tag ${f.necessity==="optional"?"yellow":""}">${f.necessity==="essential"?"Esencial":f.necessity==="useful"?"Útil":"Prescindible"}</span></div><div class="amount">${money(f.monthly_amount)}<small>/ mes</small></div><small>${escapeHtml(f.category)} · Día ${f.payment_day} · ${f.active?"Activo":"Pausado"}</small><div class="card-actions"><button class="small-btn" data-toggle-fixed="${f.id}">${f.active?"Pausar":"Reactivar"}</button><button class="small-btn" data-delete-fixed="${f.id}">Eliminar</button></div></article>`).join(""):`<div class="empty-state">Aún no has añadido gastos fijos.</div>`;
 const pct=t.income?Math.round(t.expense/t.income*100):0;$("spent-percent").textContent=pct+"%";$("fixed-monthly").textContent=money(fixedExpenses.filter(f=>f.active).reduce((a,f)=>a+Number(f.monthly_amount),0));
 const cats={};monthTransactions().filter(x=>x.type==="expense"&&x.status==="paid").forEach(x=>cats[x.category]=(cats[x.category]||0)+Number(x.amount));
 const entries=Object.entries(cats).sort((a,b)=>b[1]-a[1]);$("category-breakdown").innerHTML=entries.length?entries.map(([name,val])=>`<div class="category-row"><b>${escapeHtml(name)}</b><div class="category-track"><span style="width:${t.expense?val/t.expense*100:0}%"></span></div><span class="category-value">${money(val)}</span></div>`).join(""):`<div class="empty-state">Registra gastos para ver el análisis.</div>`;
 $("expense-review-list").innerHTML=fixedExpenses.length?fixedExpenses.map(f=>{let score=(f.necessity==="optional"?2:0)+(f.usage_frequency==="rarely"?2:f.usage_frequency==="sometimes"?1:0);let rec=score>=3?"Considera cancelarlo":score>=1?"Revisa si lo necesitas":"Parece razonable mantenerlo";return `<div class="review-item"><b>${escapeHtml(f.name)} · ${money(f.monthly_amount)}/mes</b><small>${money(Number(f.monthly_amount)*12)} al año · Uso: ${f.usage_frequency==="often"?"frecuente":f.usage_frequency==="sometimes"?"ocasional":"poco frecuente"}</small><br><span class="recommendation">${rec}</span></div>`}).join(""):`<div class="empty-state">Añade gastos fijos para evaluarlos.</div>`;
 const months=[...new Set(transactions.map(x=>monthKey(x.transaction_date)))].sort().reverse();$("filter-month").innerHTML='<option value="all">Todos los meses</option>'+months.map(m=>`<option value="${m}">${m}</option>`).join("");
}
document.addEventListener("click",async e=>{
 const nav=e.target.closest("[data-view]");if(nav){showView(nav.dataset.view);return}
 const go=e.target.closest("[data-go]");if(go){showView(go.dataset.go);return}
 const open=e.target.closest("[data-open]");if(open){$(open.dataset.open).showModal();return}
 if(e.target.matches("[data-close]")){e.target.closest("dialog").close();return}
 const delTx=e.target.closest("[data-delete-tx]");if(delTx&&confirm("¿Eliminar este movimiento?")){const {error}=await supabase.from("transactions").delete().eq("id",delTx.dataset.deleteTx);if(error)notify(error.message);else{transactions=transactions.filter(x=>x.id!==delTx.dataset.deleteTx);renderAll();notify("Movimiento eliminado")}}
 const delGoal=e.target.closest("[data-delete-goal]");if(delGoal&&confirm("¿Eliminar esta meta?")){const {error}=await supabase.from("savings_goals").delete().eq("id",delGoal.dataset.deleteGoal);if(error)notify(error.message);else{goals=goals.filter(x=>x.id!==delGoal.dataset.deleteGoal);renderAll();notify("Meta eliminada")}}
 const cont=e.target.closest("[data-contribute]");if(cont){$("contribute-goal-id").value=cont.dataset.contribute;$("contribute-modal").showModal()}
 const toggle=e.target.closest("[data-toggle-fixed]");if(toggle){const f=fixedExpenses.find(x=>x.id===toggle.dataset.toggleFixed);const {error}=await supabase.from("fixed_expenses").update({active:!f.active}).eq("id",f.id);if(error)notify(error.message);else{f.active=!f.active;renderAll()}}
 const delFixed=e.target.closest("[data-delete-fixed]");if(delFixed&&confirm("¿Eliminar este gasto fijo?")){const {error}=await supabase.from("fixed_expenses").delete().eq("id",delFixed.dataset.deleteFixed);if(error)notify(error.message);else{fixedExpenses=fixedExpenses.filter(x=>x.id!==delFixed.dataset.deleteFixed);renderAll();notify("Gasto fijo eliminado")}}
});
function showView(view){document.querySelectorAll(".view").forEach(x=>x.classList.add("hidden"));$("view-"+view).classList.remove("hidden");document.querySelectorAll(".nav-link[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===view));const titles={inicio:"Hola, vamos a organizar tu dinero",movimientos:"Tus movimientos",gastos:"Tus gastos fijos",metas:"Tus metas de ahorro",analisis:"Entiende tus finanzas"};$("page-title").textContent=titles[view]}
$("filter-month").addEventListener("change",filterTransactions);$("filter-type").addEventListener("change",filterTransactions);
function filterTransactions(){const m=$("filter-month").value,ty=$("filter-type").value;const rows=transactions.filter(x=>(m==="all"||monthKey(x.transaction_date)===m)&&(ty==="all"||x.type===ty));$("all-transactions").innerHTML=rows.length?rows.map(txHTML).join(""):`<div class="empty-state">No hay movimientos para este filtro.</div>`}
$("transaction-form").addEventListener("submit",async e=>{e.preventDefault();const payload={user_id:user.id,type:$("tx-type").value,description:$("tx-description").value.trim(),amount:Number($("tx-amount").value),transaction_date:$("tx-date").value,category:$("tx-category").value,status:$("tx-status").value};const {data,error}=await supabase.from("transactions").insert(payload).select().single();if(error){$("tx-message").textContent=error.message;return}transactions.unshift(data);renderAll();$("transaction-form").reset();$("tx-date").value=today.toISOString().slice(0,10);$("transaction-modal").close();notify("Movimiento guardado")});
$("fixed-form").addEventListener("submit",async e=>{e.preventDefault();const payload={user_id:user.id,name:$("fixed-name").value.trim(),monthly_amount:Number($("fixed-amount").value),payment_day:Number($("fixed-day").value),category:$("fixed-category").value,necessity:$("fixed-need").value,usage_frequency:$("fixed-use").value,active:true};const {data,error}=await supabase.from("fixed_expenses").insert(payload).select().single();if(error){$("fixed-message").textContent=error.message;return}fixedExpenses.unshift(data);renderAll();$("fixed-form").reset();$("fixed-modal").close();notify("Gasto fijo guardado")});
$("goal-form").addEventListener("submit",async e=>{e.preventDefault();const payload={user_id:user.id,name:$("goal-name").value.trim(),target_amount:Number($("goal-target").value),saved_amount:Number($("goal-saved").value||0),target_date:$("goal-date").value||null};const {data,error}=await supabase.from("savings_goals").insert(payload).select().single();if(error){$("goal-message").textContent=error.message;return}goals.unshift(data);renderAll();$("goal-form").reset();$("goal-saved").value=0;$("goal-modal").close();notify("Meta creada")});
$("contribute-form").addEventListener("submit",async e=>{e.preventDefault();const id=$("contribute-goal-id").value,g=goals.find(x=>x.id===id),newAmount=Number(g.saved_amount)+Number($("contribute-amount").value);const {data,error}=await supabase.from("savings_goals").update({saved_amount:newAmount}).eq("id",id).select().single();if(error){$("contribute-message").textContent=error.message;return}goals=goals.map(x=>x.id===id?data:x);renderAll();$("contribute-form").reset();$("contribute-modal").close();notify("Aporte registrado")});
init();
