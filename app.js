const storeKey = "agrilab-erp-v1";

const seed = {
  clients: [
    { id: "CL-001", name: "Ferme Belle Terre", contact: "Karim Haddad", phone: "514-555-0190", email: "contact@belleterre.ca", region: "Montérégie" },
    { id: "CL-002", name: "Serres du Nord", contact: "Nadia B.", phone: "450-555-0122", email: "qualite@serresnord.ca", region: "Laval" },
  { id: "CL-003", name: "Coop Agro Rive-Sud", contact: "Marc L.", phone: "438-555-0177", email: "lab@coopagro.ca", region: "Rive-Sud" },
  ],
  samples: [
    { id: "ECH-2026-001", client: "Ferme Belle Terre", site: "Champ A-12", type: "Sol", crop: "Maïs", analysis: "Fertilité complète", received: "2026-04-24", due: "2026-04-29", priority: "Normale", status: "Reçu" },
    { id: "ECH-2026-002", client: "Serres du Nord", site: "Serre 4", type: "Eau", crop: "Tomate", analysis: "pH et salinité", received: "2026-04-25", due: "2026-04-26", priority: "Urgente", status: "En analyse" },
    { id: "ECH-2026-003", client: "Coop Agro Rive-Sud", site: "Lot compost 18", type: "Compost", crop: "N/A", analysis: "Microbiologie", received: "2026-04-23", due: "2026-04-30", priority: "Normale", status: "Validation" },
  ],
  analyses: [
    { code: "ANA-SOL-01", name: "Fertilité complète", matrix: "Sol", turnaround: "5 jours", price: 95, method: "ICP-OES + pH" },
    { code: "ANA-EAU-02", name: "pH et salinité", matrix: "Eau", turnaround: "24 h", price: 45, method: "Électrode + conductivité" },
    { code: "ANA-MIC-04", name: "Microbiologie", matrix: "Compost", turnaround: "7 jours", price: 140, method: "Culture + dénombrement" },
    { code: "ANA-MET-03", name: "Métaux lourds", matrix: "Sol/Eau", turnaround: "6 jours", price: 160, method: "ICP-MS" },
  ],
  results: [
    { sample: "ECH-2026-001", parameter: "pH", value: "6.8", unit: "", range: "6.2 - 7.2", flag: "Conforme" },
    { sample: "ECH-2026-001", parameter: "Azote disponible", value: "42", unit: "mg/kg", range: "30 - 60", flag: "Conforme" },
    { sample: "ECH-2026-002", parameter: "Conductivité", value: "2.7", unit: "mS/cm", range: "< 2.5", flag: "À surveiller" },
  ],
  invoices: [
    { id: "FAC-2026-001", client: "Ferme Belle Terre", sample: "ECH-2026-001", amount: 95, status: "Non payé", date: "2026-04-24" },
    { id: "FAC-2026-002", client: "Serres du Nord", sample: "ECH-2026-002", amount: 45, status: "Payé", date: "2026-04-25" },
  ],
};

const data = JSON.parse(localStorage.getItem(storeKey) || "null") || seed;
const state = { view: "dashboard", query: "" };

const money = new Intl.NumberFormat("fr-CA", { style: "currency", currency: "CAD" });
const titles = {
  dashboard: "Tableau de bord",
  samples: "Échantillons",
  clients: "Clients",
  analyses: "Catalogue analyses",
  results: "Résultats",
  billing: "Facturation",
};

function save() {
  localStorage.setItem(storeKey, JSON.stringify(data));
}

function text(row) {
  return Object.values(row).join(" ").toLowerCase();
}

function filtered(rows) {
  return rows.filter((row) => !state.query || text(row).includes(state.query));
}

function statusClass(value) {
  const status = String(value || "").toLowerCase();
  if (status.includes("payé") || status.includes("conforme") || status.includes("validé")) return "ok";
  if (status.includes("urgence") || status.includes("surveiller") || status.includes("validation")) return "warn";
  if (status.includes("non") || status.includes("rejet")) return "bad";
  return "";
}

function table(title, rows, columns) {
  const list = filtered(rows);
  return `
    <article class="table-card">
      <div class="table-title"><h2>${title}</h2><span>${list.length} dossier(s)</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr>${columns.map((column) => `<th>${column.label}</th>`).join("")}</tr></thead>
          <tbody>
            ${list
              .map(
                (row) => `
                  <tr>
                    ${columns
                      .map((column) => {
                        const value = row[column.key] ?? "";
                        if (column.money) return `<td>${money.format(Number(value) || 0)}</td>`;
                        if (column.status) return `<td><span class="status ${statusClass(value)}">${value}</span></td>`;
                        return `<td>${value || "-"}</td>`;
                      })
                      .join("")}
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </article>
  `;
}

function renderDashboard() {
  const openSamples = data.samples.filter((sample) => !["Validé", "Archivé"].includes(sample.status)).length;
  const urgent = data.samples.filter((sample) => sample.priority === "Urgente" || sample.priority === "Critique").length;
  const revenue = data.invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const unpaid = data.invoices.filter((invoice) => invoice.status !== "Payé").reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);

  document.querySelector("#dashboard").innerHTML = `
    <section class="kpi-grid">
      ${[
        ["Échantillons ouverts", openSamples],
        ["Urgences", urgent],
        ["Clients actifs", data.clients.length],
        ["À encaisser", money.format(unpaid)],
        ["Analyses catalogue", data.analyses.length],
        ["Résultats saisis", data.results.length],
        ["Factures", data.invoices.length],
        ["CA estimé", money.format(revenue)],
      ]
        .map(([label, metric]) => `<article class="kpi"><span>${label}</span><strong>${metric}</strong></article>`)
        .join("")}
    </section>
    <section class="split">
      ${table("Échantillons récents", data.samples, [
        { label: "Lot", key: "id" },
        { label: "Client", key: "client" },
        { label: "Type", key: "type" },
        { label: "Analyse", key: "analysis" },
        { label: "Statut", key: "status", status: true },
      ])}
      ${table("Résultats à surveiller", data.results, [
        { label: "Échantillon", key: "sample" },
        { label: "Paramètre", key: "parameter" },
        { label: "Valeur", key: "value" },
        { label: "Unité", key: "unit" },
        { label: "Flag", key: "flag", status: true },
      ])}
    </section>
  `;
}

function renderAll() {
  renderDashboard();
  document.querySelector("#samples").innerHTML = table("Réception et suivi des échantillons", data.samples, [
    { label: "Lot", key: "id" },
    { label: "Client", key: "client" },
    { label: "Site", key: "site" },
    { label: "Type", key: "type" },
    { label: "Culture", key: "crop" },
    { label: "Analyse", key: "analysis" },
    { label: "Échéance", key: "due" },
    { label: "Priorité", key: "priority", status: true },
    { label: "Statut", key: "status", status: true },
  ]);
  document.querySelector("#clients").innerHTML = table("Clients et exploitations", data.clients, [
    { label: "ID", key: "id" },
    { label: "Client", key: "name" },
    { label: "Contact", key: "contact" },
    { label: "Téléphone", key: "phone" },
    { label: "Email", key: "email" },
    { label: "Région", key: "region" },
  ]);
  document.querySelector("#analyses").innerHTML = table("Catalogue des analyses", data.analyses, [
    { label: "Code", key: "code" },
    { label: "Analyse", key: "name" },
    { label: "Matrice", key: "matrix" },
    { label: "Délai", key: "turnaround" },
    { label: "Prix", key: "price", money: true },
    { label: "Méthode", key: "method" },
  ]);
  document.querySelector("#results").innerHTML = table("Résultats analytiques", data.results, [
    { label: "Échantillon", key: "sample" },
    { label: "Paramètre", key: "parameter" },
    { label: "Valeur", key: "value" },
    { label: "Unité", key: "unit" },
    { label: "Référence", key: "range" },
    { label: "Flag", key: "flag", status: true },
  ]);
  document.querySelector("#billing").innerHTML = table("Facturation", data.invoices, [
    { label: "Facture", key: "id" },
    { label: "Client", key: "client" },
    { label: "Échantillon", key: "sample" },
    { label: "Date", key: "date" },
    { label: "Montant", key: "amount", money: true },
    { label: "Statut", key: "status", status: true },
  ]);
}

function setView(view) {
  state.view = view;
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === view));
  document.querySelectorAll(".nav button").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  document.querySelector("#view-title").textContent = titles[view];
}

document.querySelectorAll(".nav button").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

document.querySelector("#search").addEventListener("input", (event) => {
  state.query = event.target.value.trim().toLowerCase();
  renderAll();
});

document.querySelector("#new-sample").addEventListener("click", () => {
  document.querySelector("#sample-dialog").showModal();
});

document.querySelector("#sample-form").addEventListener("submit", (event) => {
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const next = String(data.samples.length + 1).padStart(3, "0");
  data.samples.unshift({
    id: `ECH-2026-${next}`,
    client: form.get("client"),
    site: form.get("site"),
    type: form.get("type"),
    crop: form.get("crop"),
    analysis: form.get("analysis"),
    received: new Date().toISOString().slice(0, 10),
    due: "",
    priority: form.get("priority"),
    status: "Reçu",
    notes: form.get("notes"),
  });
  save();
  event.currentTarget.reset();
  document.querySelector("#sample-dialog").close();
  renderAll();
  setView("samples");
});

renderAll();
setView("dashboard");
