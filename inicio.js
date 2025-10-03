/* carregar entregas do localStorage ou iniciar vazio */
let entregas = JSON.parse(localStorage.getItem("entregas")) || [];

/* elementos DOM */
const lista = document.getElementById("listaEntregas");
const modalOverlay = document.getElementById("modalOverlay");
const novaEntregaBtn = document.getElementById("novaEntregaBtn");
const closeModal = document.getElementById("closeModal");
const closeModal2 = document.getElementById("closeModal2");
const form = document.getElementById("novaEntregaForm");

const filtroNome = document.getElementById("filtroNome");
const filtroStatus = document.getElementById("filtroStatus");
const filtroApto = document.getElementById("filtroApto");

/* inputs do modal */
const aptoInput = document.getElementById("aptoInput");
const moradorInput = document.getElementById("moradorInput");
const remetenteInput = document.getElementById("remetenteInput");
const descricaoInput = document.getElementById("descricaoInput");
const observacoesInput = document.getElementById("observacoesInput");

/* delivery type buttons */
const tiposBtns = document.querySelectorAll(".delivery-type .tipo");

/* abrir modal */
novaEntregaBtn.addEventListener("click", () => {
  modalOverlay.style.display = "flex";
  modalOverlay.setAttribute("aria-hidden", "false");
});

/* fechar modal por botão */
closeModal.addEventListener("click", closeModalFn);
closeModal2.addEventListener("click", closeModalFn);

/* fechar clicando no overlay (fora da modal) */
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModalFn();
});

function closeModalFn() {
  modalOverlay.style.display = "none";
  modalOverlay.setAttribute("aria-hidden", "true");
  form.reset();
  tiposBtns.forEach(b => b.classList.remove('ativo'));
  tiposBtns[0].classList.add('ativo');
}

/* seleção de tipo */
tiposBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    tiposBtns.forEach(b => b.classList.remove("ativo"));
    btn.classList.add("ativo");
  });
});

/* renderizar entregas */
function renderEntregas() {
  lista.innerHTML = "";
  const nome = filtroNome.value.trim().toLowerCase();
  const statusFiltro = filtroStatus.value;
  const aptoFiltro = filtroApto.value.trim();

  entregas.forEach(ent => {
    if((!nome || ent.morador.toLowerCase().includes(nome) || ent.desc.toLowerCase().includes(nome)) &&
       (!statusFiltro || ent.status === statusFiltro) &&
       (!aptoFiltro || ent.apto === aptoFiltro)) {

      const card = document.createElement("div");
      card.className = "entrega-card";

      card.innerHTML = `
      <div class="entrega-header">
        <div class="entrega-info">
          <h3>${escapeHtml(ent.tipo)}</h3>
          <p class="ent-desc">${escapeHtml(ent.desc)}</p>
        </div>
        <span class="status ${escapeHtml(ent.status)}">${capitalize(ent.status)}</span>
      </div>
    
      <div class="entrega-body">
        <div class="ent-item"><b>Apartamento: ${escapeHtml(ent.apto)}</b></div>
        <div class="ent-item"><b>Morador: ${escapeHtml(ent.morador)}</b></div>
        <div class="ent-item">Data: ${escapeHtml(ent.data)}</div>
        <div class="ent-item remetente">Remetente: ${escapeHtml(ent.remetente)}</div>
      </div>
    `;
    

      if(ent.status === "pendente"){
        let btn = document.createElement("button");
        btn.className = "btn btn-azul";
        btn.innerText = "Notificar Morador";
        btn.onclick = () => atualizarStatus(ent.id, "notificado");
        card.appendChild(btn);
      }
      if(ent.status === "notificado"){
        let btn = document.createElement("button");
        btn.className = "btn btn-verde";
        btn.innerText = "Marcar como Retirado";
        btn.onclick = () => atualizarStatus(ent.id, "retirado");
        card.appendChild(btn);
      }

      lista.appendChild(card);
    }
  });

  atualizarDashboard();
}

/* atualizar status */
function atualizarStatus(id, nStatus) {
  if (nStatus === "retirado") {
    const [removida] = entregas.filter(e => e.id === id);
    entregas = entregas.filter(e => e.id !== id); // remove do atual
    const historico = JSON.parse(localStorage.getItem('historicoRetiradas')||'[]');
    historico.unshift(removida);
    localStorage.setItem('historicoRetiradas', JSON.stringify(historico));
  } else {
    const ent = entregas.find(e => e.id === id);
    if (ent) ent.status = nStatus;
  }
  salvar();
  renderEntregas();
}


/* atualizar cards do topo */
function atualizarDashboard() {
  document.getElementById("total").innerText = entregas.length;
  document.getElementById("pendentes").innerText = entregas.filter(e => e.status === "pendente").length;
  document.getElementById("notificados").innerText = entregas.filter(e => e.status === "notificado").length;
  document.getElementById("retirados").innerText = entregas.filter(e => e.status === "retirado").length;
}

/* util */
function capitalize(s) {
  if(!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function escapeHtml(text) {
  if(!text) return "";
  return text.replace(/[&<>"']/g, function(m){ return {"&":"&amp;","<":"&lt;","&gt;":"&gt;","\"":"&quot;","'":"&#39;"}[m]; });
}

/* filtros */
filtroNome.addEventListener("input", renderEntregas);
filtroStatus.addEventListener("change", renderEntregas);
filtroApto.addEventListener("input", renderEntregas);

/* submit do formulário: cria nova entrega */
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const apto = aptoInput.value.trim();
  const morador = moradorInput.value.trim();
  const remetente = remetenteInput.value.trim();
  const desc = descricaoInput.value.trim();
  const obs = observacoesInput.value.trim();

  if(!apto || !morador || !remetente || !desc) {
    alert("Preencha os campos obrigatórios (apartamento, morador, remetente, descrição).");
    return;
  }

  const tipoBtn = document.querySelector(".delivery-type .tipo.ativo");
  const tipo = tipoBtn ? tipoBtn.textContent.trim() : "Encomenda";

  const newId = entregas.length ? Math.max(...entregas.map(x => x.id)) + 1 : 1;

  const now = new Date();
  const pad = n => String(n).padStart(2,'0');
  const dataStr = `${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const nova = {
    id: newId,
    tipo: tipo,
    desc: desc + (obs ? ` — ${obs}` : ""),
    apto: apto,
    morador: morador,
    remetente: remetente,
    data: dataStr,
    status: "pendente"
  };

  entregas.unshift(nova);
  salvar();
  renderEntregas();
  closeModalFn();
});

/* salvar no localStorage */
function salvar() {
  localStorage.setItem("entregas", JSON.stringify(entregas));
}

/* inicial */
renderEntregas();
