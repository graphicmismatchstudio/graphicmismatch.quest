const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const load = (name) => fetch(`data/${name}.json`).then((r) => {
  if (!r.ok) throw new Error(`data/${name}.json: ${r.status}`);
  return r.json();
});

const gameCard = (g) => `
  <a class="card" href="${esc(g.href)}">
    ${g.image
      ? `<img class="art" src="${esc(g.image.src)}" alt="${esc(g.image.alt)}" />`
      : `<div class="art-icon" style="background: ${esc(g.icon.bg)}"><img src="${esc(g.icon.src)}" alt="" /></div>`}
    <div class="body">
      <div class="tags">${g.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <h3>${esc(g.title)}</h3>
      <p>${esc(g.description)}</p>
      <span class="more">${esc(g.more)}</span>
    </div>
  </a>`;

const contactRow = (c) => {
  const ext = c.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
  return `<dt>${esc(c.label)}</dt><dd><a href="${esc(c.href)}"${ext}>${esc(c.text)}</a></dd>`;
};

const render = async (name, selector, tpl) => {
  try {
    document.querySelector(selector).innerHTML = (await load(name)).map(tpl).join("");
  } catch (e) {
    console.error(e);
  }
};

render("games", "#releases .cards", gameCard);
render("contact", "#contact .facts", contactRow);
