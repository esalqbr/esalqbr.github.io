const list = document.querySelector("#file-list");
const search = document.querySelector("#search");
const sort = document.querySelector("#sort");
const count = document.querySelector("#count");
const state = document.querySelector("#state");
const more = document.querySelector("#more");
const sentinel = document.querySelector("#sentinel");
const template = document.querySelector("#file-template");

const dates = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" });
const numbers = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const batchSize = 20;
let entries = [];
let visibleEntries = [];
let rendered = 0;

function normalize(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
}

function formatSize(bytes) {
  const units = ["B", "KB", "MB", "GB"];
  let unit = 0;
  while (bytes >= 1024 && unit < units.length - 1) {
    bytes /= 1024;
    unit++;
  }
  return `${numbers.format(bytes)} ${units[unit]}`;
}

function createRow(file) {
  const row = template.content.firstElementChild.cloneNode(true);
  const type = file.name.split(".").pop().toLowerCase();
  const label = file.name.includes(".") && /^[a-z0-9]{1,6}$/.test(type) ? type.toUpperCase() : "ARQ";
  row.dataset.kind = type === "pdf" ? "pdf" : /^(pptx?|odp)$/.test(type) ? "slides" : "file";
  row.querySelector(".file-icon").textContent = label;
  row.querySelector("h3").textContent = file.name;
  row.querySelector("p").textContent = [
    file.added && dates.format(new Date(file.added)),
    formatSize(file.size),
  ].filter(Boolean).join(" · ");

  const open = row.querySelector(".open");
  open.hidden = !file.inline;
  if (file.inline) {
    open.href = file.url;
    open.setAttribute("aria-label", `Abrir ${file.name} em nova aba`);
  }
  const download = row.querySelector(".download");
  download.href = file.url;
  download.download = file.name;
  download.setAttribute("aria-label", `Baixar ${file.name}`);
  return row;
}

function appendBatch() {
  const next = visibleEntries.slice(rendered, rendered + batchSize);
  list.append(...next.map(createRow));
  rendered += next.length;
  more.hidden = rendered >= visibleEntries.length;
}

function render() {
  const query = normalize(search.value.trim());
  visibleEntries = entries.filter((file) => normalize(file.name).includes(query));
  if (sort.value === "newest") visibleEntries.reverse();
  rendered = 0;
  list.replaceChildren();
  const total = visibleEntries.length;
  count.textContent = total === 1 ? "1 arquivo" : `${numbers.format(total)} arquivos`;
  state.hidden = total > 0;
  if (!total) state.textContent = entries.length ? "Nenhum arquivo encontrado." : "Ainda não há arquivos publicados.";
  appendBatch();
}

async function load() {
  try {
    const response = await fetch("acervo.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(response.status);
    entries = await response.json();
    document.querySelector(".controls").hidden = entries.length === 0;
    render();
  } catch {
    state.textContent = "Não foi possível carregar o acervo. Atualize a página para tentar novamente.";
  }
}

search.addEventListener("input", render);
sort.addEventListener("change", render);
more.addEventListener("click", appendBatch);
if ("IntersectionObserver" in window) {
  new IntersectionObserver((items) => {
    if (items.some((item) => item.isIntersecting) && rendered < visibleEntries.length) appendBatch();
  }, { rootMargin: "250px" }).observe(sentinel);
}
load();
