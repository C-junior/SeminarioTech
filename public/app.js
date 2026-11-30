const state = {
  token: localStorage.getItem("sgt_token") || "",
  user: JSON.parse(localStorage.getItem("sgt_user") || "null"),
  section: "planos",
  planos: [],
  metas: [],
  servidores: [],
  parametros: [],
};

const PERFIS_CHEFIA = new Set(["CHEFIA_IMEDIATA", "GESTOR_ESTRATEGICO"]);

const STATUS_PLANO_BADGE = {
  ATIVO: "badge-green",
  RASCUNHO: "badge-amber",
  ENCERRADO: "badge-slate",
};

const STATUS_META_BADGE = {
  A_FAZER: "badge-slate",
  EM_ANDAMENTO: "badge-blue",
  CONCLUIDA: "badge-green",
  ATRASADA: "badge-red",
};

const STATUS_META_LABEL = {
  A_FAZER: "A fazer",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Concluída",
  ATRASADA: "Atrasada",
};

const COMPLEXIDADE_BADGE = {
  BAIXA: "badge-slate",
  MEDIA: "badge-blue",
  ALTA: "badge-amber",
};

const ICONS = {
  edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  clone: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
};

const $ = (id) => document.getElementById(id);

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isChefia() {
  return Boolean(state.user && PERFIS_CHEFIA.has(state.user.perfilRbac));
}

let toastTimer;
function showToast(message, isError = false) {
  const el = $("toast");
  el.textContent = message;
  el.classList.toggle("error", isError);
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3400);
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }

  const res = await fetch(path, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && state.token && !path.startsWith("/auth/")) {
    logout("Sessão expirada. Faça login novamente.");
    throw new Error(data.erro || "Não autorizado.");
  }

  if (!res.ok) {
    const detalhe = data.detalhes?.[0]?.mensagem;
    throw new Error(detalhe || data.erro || "Erro ao processar requisição.");
  }

  return data;
}

function setSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem("sgt_token", token);
  localStorage.setItem("sgt_user", JSON.stringify(user));
}

function logout(message) {
  state.token = "";
  state.user = null;
  state.planos = [];
  state.metas = [];
  localStorage.removeItem("sgt_token");
  localStorage.removeItem("sgt_user");
  renderScreen();
  if (message) showToast(message, true);
}

function switchAuthTab(tab) {
  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.authTab === tab);
  });
  $("form-login").classList.toggle("hidden", tab !== "login");
  $("form-register").classList.toggle("hidden", tab !== "register");
  $("panel-reset").classList.toggle("hidden", tab !== "reset");
}

function switchSection(section) {
  state.section = section;
  document.querySelectorAll("[data-section]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === section);
  });
  $("section-planos").classList.toggle("hidden", section !== "planos");
  $("section-metas").classList.toggle("hidden", section !== "metas");
}

function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}

function formatCompetencia(mes, ano) {
  return `${String(mes).padStart(2, "0")}/${ano}`;
}

function formatData(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function updateKpis() {
  $("kpi-planos").textContent = state.planos.length;
  $("kpi-ativos").textContent = state.planos.filter((p) => p.status === "ATIVO").length;
  $("kpi-metas-ok").textContent = state.metas.filter((m) => m.statusExecucao === "CONCLUIDA").length;
}

function populateSelects() {
  const servidorSelect = $("plano-servidor");
  servidorSelect.innerHTML = state.servidores
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.nomeCompleto)}</option>`)
    .join("");

  const compSelect = $("meta-complexidade");
  compSelect.innerHTML = state.parametros
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}">${escapeHtml(p.faixaNome)} (${p.horasMin}–${p.horasMax}h)</option>`
    )
    .join("");

  const planoOptions = state.planos
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}">${formatCompetencia(p.mesCompetencia, p.anoCompetencia)} · ${escapeHtml(
          p.servidor?.nomeCompleto || "Servidor"
        )}</option>`
    )
    .join("");

  $("meta-plano").innerHTML = planoOptions;

  const currentFilter = $("filter-meta-plano").value;
  $("filter-meta-plano").innerHTML = `<option value="">Todos os planos</option>${planoOptions}`;
  if (currentFilter) $("filter-meta-plano").value = currentFilter;
}

function renderPlanos() {
  const statusFiltro = $("filter-plano-status").value;
  const lista = statusFiltro
    ? state.planos.filter((p) => p.status === statusFiltro)
    : state.planos;

  const tbody = $("tbody-planos");
  const empty = $("empty-planos");

  if (!lista.length) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  const podeEditar = isChefia();

  tbody.innerHTML = lista
    .map((p) => {
      const comp = formatCompetencia(p.mesCompetencia, p.anoCompetencia);
      const qtdMetas = p.metas?.length || 0;
      const badgeClass = STATUS_PLANO_BADGE[p.status] || "badge-slate";

      const acoesChefia = podeEditar
        ? `
          <button type="button" class="icon-btn" title="Editar" data-edit-plano="${escapeHtml(p.id)}">${ICONS.edit}</button>
          <button type="button" class="icon-btn" title="Clonar" data-clone-plano="${escapeHtml(p.id)}">${ICONS.clone}</button>
          <button type="button" class="icon-btn danger" title="Excluir" data-delete-plano="${escapeHtml(p.id)}">${ICONS.trash}</button>
        `
        : `<span class="muted-xs">—</span>`;

      return `
        <tr>
          <td><strong>${comp}</strong><span class="sub-text">v${p.versao}</span></td>
          <td>${escapeHtml(p.servidor?.nomeCompleto)}<span class="sub-text">${escapeHtml(p.servidor?.matricula || "")}</span></td>
          <td>${escapeHtml(p.modalidade)}</td>
          <td>${p.horasPresenciais}h pres · ${p.horasTeletrabalho}h tele</td>
          <td><button type="button" class="link-pill" data-open-metas="${escapeHtml(p.id)}">${qtdMetas} ${qtdMetas === 1 ? "meta" : "metas"}</button></td>
          <td><span class="badge ${badgeClass}">${escapeHtml(p.status)}</span></td>
          <td class="col-actions"><div class="action-group">${acoesChefia}</div></td>
        </tr>
      `;
    })
    .join("");
}

function renderMetas() {
  const planoFiltro = $("filter-meta-plano").value;
  const statusFiltro = $("filter-meta-status").value;

  const lista = state.metas.filter((m) => {
    if (planoFiltro && m.planoId !== planoFiltro) return false;
    if (statusFiltro && m.statusExecucao !== statusFiltro) return false;
    return true;
  });

  const tbody = $("tbody-metas");
  const empty = $("empty-metas");

  if (!lista.length) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");

  tbody.innerHTML = lista
    .map((m) => {
      const comp = m.plano
        ? formatCompetencia(m.plano.mesCompetencia, m.plano.anoCompetencia)
        : "—";
      const faixa = m.parametroComplexidade?.faixaNome || "—";
      const compBadge = COMPLEXIDADE_BADGE[faixa] || "badge-slate";
      const stBadge = STATUS_META_BADGE[m.statusExecucao] || "badge-slate";
      const stLabel = STATUS_META_LABEL[m.statusExecucao] || m.statusExecucao;

      return `
        <tr>
          <td><strong>${escapeHtml(m.tituloMeta)}</strong><span class="sub-text">${escapeHtml(m.descricaoEntrega)}</span></td>
          <td>${comp}<span class="sub-text">${escapeHtml(m.plano?.servidor?.nomeCompleto || "")}</span></td>
          <td><span class="badge ${compBadge}">${escapeHtml(faixa)}</span></td>
          <td>${m.horasEstimadas}h</td>
          <td>${formatData(m.dataPrazo)}</td>
          <td><span class="badge ${stBadge}">${escapeHtml(stLabel)}</span></td>
          <td class="col-actions">
            <div class="action-group">
              <button type="button" class="icon-btn" title="Editar" data-edit-meta="${escapeHtml(m.id)}">${ICONS.edit}</button>
              <button type="button" class="icon-btn danger" title="Excluir" data-delete-meta="${escapeHtml(m.id)}">${ICONS.trash}</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function loadDashboardData() {
  try {
    const [planosRes, metasRes, servidoresRes, paramRes] = await Promise.all([
      api("/planos"),
      api("/metas"),
      api("/servidores"),
      api("/parametros-complexidade"),
    ]);

    state.planos = planosRes.planos || [];
    state.metas = metasRes.metas || [];
    state.servidores = servidoresRes.servidores || [];
    state.parametros = paramRes.parametros || [];

    populateSelects();
    updateKpis();
    renderPlanos();
    renderMetas();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderScreen() {
  const autenticado = Boolean(state.token && state.user);
  $("auth-view").classList.toggle("hidden", autenticado);
  $("app-view").classList.toggle("hidden", !autenticado);

  if (!autenticado) return;

  $("user-name").textContent = state.user.nomeCompleto;
  const roleEl = $("user-role");
  roleEl.textContent = state.user.perfilRbac;
  roleEl.className = `badge ${isChefia() ? "badge-blue" : "badge-slate"}`;

  $("btn-novo-plano").classList.toggle("hidden", !isChefia());
  $("readonly-badge").classList.toggle("hidden", isChefia());

  switchSection(state.section);
  loadDashboardData();
}

/* EVENTOS DE AUTENTICAÇÃO */
document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
  btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
});

$("fill-chefia").addEventListener("click", () => {
  $("login-email").value = "chefia@ati.to.gov.br";
  $("login-senha").value = "Senha@123";
});

$("fill-servidor").addEventListener("click", () => {
  $("login-email").value = "servidor@ati.to.gov.br";
  $("login-senha").value = "Senha@123";
});

$("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const res = await api("/auth/login", {
      method: "POST",
      body: {
        email: $("login-email").value.trim(),
        senha: $("login-senha").value,
      },
    });
    setSession(res.token, res.usuario);
    showToast("Sessão iniciada.");
    renderScreen();
  } catch (err) {
    showToast(err.message, true);
  }
});

$("form-register").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const email = $("reg-email").value.trim();
    const senha = $("reg-senha").value;
    await api("/auth/register", {
      method: "POST",
      body: {
        nomeCompleto: $("reg-nome").value.trim(),
        email,
        senha,
        perfilRbac: $("reg-perfil").value,
      },
    });
    const loginRes = await api("/auth/login", {
      method: "POST",
      body: { email, senha },
    });
    setSession(loginRes.token, loginRes.usuario);
    showToast("Conta criada com sucesso.");
    renderScreen();
  } catch (err) {
    showToast(err.message, true);
  }
});

$("form-forgot").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const res = await api("/auth/forgot-password", {
      method: "POST",
      body: { email: $("forgot-email").value.trim() },
    });
    $("reset-token-preview").textContent = res.token;
    $("reset-token-box").classList.remove("hidden");
    $("reset-token").value = res.token;
    showToast("Token gerado.");
  } catch (err) {
    showToast(err.message, true);
  }
});

$("form-reset").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/auth/reset-password", {
      method: "POST",
      body: {
        token: $("reset-token").value.trim(),
        novaSenha: $("reset-nova-senha").value,
      },
    });
    showToast("Senha redefinida. Faça login.");
    $("form-reset").reset();
    $("reset-token-box").classList.add("hidden");
    switchAuthTab("login");
  } catch (err) {
    showToast(err.message, true);
  }
});

/* EVENTOS DO PAINEL */
document.querySelectorAll("[data-section]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

$("btn-logout").addEventListener("click", () => logout());

$("filter-plano-status").addEventListener("change", renderPlanos);
$("filter-meta-plano").addEventListener("change", renderMetas);
$("filter-meta-status").addEventListener("change", renderMetas);

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal(backdrop.id);
  });
});

/* MODAL PLANO */
$("btn-novo-plano").addEventListener("click", () => {
  const agora = new Date();
  $("modal-plano-title").textContent = "Novo Plano de Trabalho";
  $("plano-id").value = "";
  $("plano-servidor").disabled = false;
  $("plano-mes").value = agora.getMonth() + 1;
  $("plano-ano").value = agora.getFullYear();
  $("plano-modalidade").value = "PARCIAL";
  $("plano-status").value = "RASCUNHO";
  $("plano-horas-pres").value = 40;
  $("plano-horas-tele").value = 120;
  $("plano-aceite-chefia").checked = true;
  $("plano-aceite-servidor").checked = false;
  openModal("modal-plano");
});

$("form-plano").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("plano-id").value;
  const body = {
    anoCompetencia: Number($("plano-ano").value),
    mesCompetencia: Number($("plano-mes").value),
    modalidade: $("plano-modalidade").value,
    horasPresenciais: Number($("plano-horas-pres").value),
    horasTeletrabalho: Number($("plano-horas-tele").value),
    status: $("plano-status").value,
    aceiteChefia: $("plano-aceite-chefia").checked,
    aceiteServidor: $("plano-aceite-servidor").checked,
  };

  if (!id) {
    body.servidorId = $("plano-servidor").value;
  }

  try {
    await api(id ? `/planos/${id}` : "/planos", {
      method: id ? "PUT" : "POST",
      body,
    });
    closeModal("modal-plano");
    showToast(id ? "Plano atualizado." : "Plano criado.");
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, true);
  }
});

$("form-clone").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("clone-plano-id").value;
  try {
    await api(`/planos/${id}/clonar`, {
      method: "POST",
      body: {
        anoCompetencia: Number($("clone-ano").value),
        mesCompetencia: Number($("clone-mes").value),
      },
    });
    closeModal("modal-clone");
    showToast("Plano clonado.");
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, true);
  }
});

$("tbody-planos").addEventListener("click", async (e) => {
  const metasBtn = e.target.closest("[data-open-metas]");
  if (metasBtn) {
    $("filter-meta-plano").value = metasBtn.dataset.openMetas;
    switchSection("metas");
    renderMetas();
    return;
  }

  const editBtn = e.target.closest("[data-edit-plano]");
  if (editBtn) {
    const plano = state.planos.find((p) => p.id === editBtn.dataset.editPlano);
    if (!plano) return;
    $("modal-plano-title").textContent = "Editar Plano de Trabalho";
    $("plano-id").value = plano.id;
    $("plano-servidor").value = plano.servidorId;
    $("plano-servidor").disabled = true;
    $("plano-mes").value = plano.mesCompetencia;
    $("plano-ano").value = plano.anoCompetencia;
    $("plano-modalidade").value = plano.modalidade;
    $("plano-status").value = plano.status;
    $("plano-horas-pres").value = plano.horasPresenciais;
    $("plano-horas-tele").value = plano.horasTeletrabalho;
    $("plano-aceite-chefia").checked = Boolean(plano.aceiteChefiaEm);
    $("plano-aceite-servidor").checked = Boolean(plano.aceiteServidorEm);
    openModal("modal-plano");
    return;
  }

  const cloneBtn = e.target.closest("[data-clone-plano]");
  if (cloneBtn) {
    const plano = state.planos.find((p) => p.id === cloneBtn.dataset.clonePlano);
    if (!plano) return;
    $("clone-plano-id").value = plano.id;
    const proxMes = plano.mesCompetencia === 12 ? 1 : plano.mesCompetencia + 1;
    const proxAno = plano.mesCompetencia === 12 ? plano.anoCompetencia + 1 : plano.anoCompetencia;
    $("clone-mes").value = proxMes;
    $("clone-ano").value = proxAno;
    openModal("modal-clone");
    return;
  }

  const delBtn = e.target.closest("[data-delete-plano]");
  if (delBtn) {
    if (!confirm("Excluir este plano e suas metas?")) return;
    try {
      await api(`/planos/${delBtn.dataset.deletePlano}`, { method: "DELETE" });
      showToast("Plano excluído.");
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

/* MODAL META */
$("btn-nova-meta").addEventListener("click", () => {
  if (!state.planos.length) {
    showToast("Cadastre um plano antes de criar uma meta.", true);
    return;
  }
  $("modal-meta-title").textContent = "Nova Meta de Atividade";
  $("meta-id").value = "";
  $("meta-plano").disabled = false;
  if ($("filter-meta-plano").value) {
    $("meta-plano").value = $("filter-meta-plano").value;
  }
  $("meta-titulo").value = "";
  $("meta-descricao").value = "";
  $("meta-horas").value = 16;
  $("meta-prazo").value = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  $("meta-status").value = "A_FAZER";
  openModal("modal-meta");
});

$("form-meta").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("meta-id").value;
  const body = {
    parametroComplexidadeId: $("meta-complexidade").value,
    tituloMeta: $("meta-titulo").value.trim(),
    descricaoEntrega: $("meta-descricao").value.trim(),
    horasEstimadas: Number($("meta-horas").value),
    dataPrazo: `${$("meta-prazo").value}T23:59:59.000Z`,
    statusExecucao: $("meta-status").value,
  };

  if (!id) {
    body.planoId = $("meta-plano").value;
  }

  try {
    await api(id ? `/metas/${id}` : "/metas", {
      method: id ? "PUT" : "POST",
      body,
    });
    closeModal("modal-meta");
    showToast(id ? "Meta atualizada." : "Meta criada.");
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, true);
  }
});

$("tbody-metas").addEventListener("click", async (e) => {
  const editBtn = e.target.closest("[data-edit-meta]");
  if (editBtn) {
    const meta = state.metas.find((m) => m.id === editBtn.dataset.editMeta);
    if (!meta) return;
    $("modal-meta-title").textContent = "Editar Meta de Atividade";
    $("meta-id").value = meta.id;
    $("meta-plano").value = meta.planoId;
    $("meta-plano").disabled = true;
    $("meta-complexidade").value = meta.parametroComplexidadeId;
    $("meta-titulo").value = meta.tituloMeta;
    $("meta-descricao").value = meta.descricaoEntrega;
    $("meta-horas").value = meta.horasEstimadas;
    $("meta-prazo").value = String(meta.dataPrazo).slice(0, 10);
    $("meta-status").value = meta.statusExecucao;
    openModal("modal-meta");
    return;
  }

  const delBtn = e.target.closest("[data-delete-meta]");
  if (delBtn) {
    if (!confirm("Excluir esta meta?")) return;
    try {
      await api(`/metas/${delBtn.dataset.deleteMeta}`, { method: "DELETE" });
      showToast("Meta excluída.");
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

renderScreen();
