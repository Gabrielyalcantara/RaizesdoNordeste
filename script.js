const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const products = [
  ["Combo Sertão", "Baião, carne de sol e suco regional.", 29.9, "baiao-carne-sol-suco.webp"],
  ["Combo Lampião", "Sanduíche, batata e refrigerante.", 31.9, "sanduiche-batata-refri.webp"],
  ["X-Caju", "Hambúrguer com molho de caju da casa.", 22.5, "hamburger-caju.webp"],
  ["Tapioca Nordestina", "Tapioca com queijo e carne seca.", 18.9, "tapioca-queijo-carne-seca.webp"],
  ["Suco de Acerola", "Natural, gelado e feito na hora.", 8.9, "suco-acerola.webp"],
  ["Cajuína", "Bebida regional levemente adocicada.", 7.5, "cajuina.webp"],
  ["Cartola", "Banana, queijo, canela e açúcar.", 14.9, "cartola.jpg"],
  ["Bolo de Rolo", "Fatia doce com recheio de goiabada.", 12.9, "bolo-de-rolo.jpg"]
].map((p, i) => ({ id: i + 1, name: p[0], desc: p[1], price: p[2], img: `assets/${p[3]}` }));

let cart = {};
let search = "";
let logged = false;
let order = null;
let unit = "Unidade Centro";
let user = JSON.parse(localStorage.getItem("raizesUser") || "null");

const money = n => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const saveUser = () => user && localStorage.setItem("raizesUser", JSON.stringify(user));

function toast(text) {
  $("#toast").textContent = text;
  $("#toast").classList.add("show");
  setTimeout(() => $("#toast").classList.remove("show"), 1500);
}

function show(page) {
  if (!logged && !["login", "register", "privacy"].includes(page)) page = "login";
  if (page === "orders" && !order) {
    toast("Você ainda não fez nenhum pedido");
    page = "menu";
  }

  $$(".page").forEach(p => p.classList.toggle("active", p.id === page));
  $("#topbar").classList.toggle("hidden", page === "login" || page === "register" || (!logged && page === "privacy"));
  $$("[data-route]").forEach(b => b.classList.toggle("active", b.dataset.route === page));

  if (page === "cart") renderCart();
  if (page === "payment") renderPayment();
  window.scrollTo(0, 0);
}

function updateTop() {
  const total = Object.values(cart).reduce((s, q) => s + q, 0);
  $("#cartCount").textContent = total;
  $$(".orders-link").forEach(b => b.classList.toggle("hidden", !order));
  $$(".unitText").forEach(el => el.textContent = unit);
  $("#unitTitle").textContent = unit;
  $("#homePoints").textContent = `${user?.points || 0} pts`;
  $("#profilePoints").textContent = `${user?.points || 0} pts`;
}

function enter() {
  logged = true;
  fillProfile();
  updateTop();
  show("home");
}

function renderMenu() {
  const list = products.filter(p => `${p.name} ${p.desc}`.toLowerCase().includes(search));
  $("#products").innerHTML = list.map(p => `
    <article class="product">
      <img class="food" src="${p.img}" alt="${p.name}">
      <div>
        <h2>${p.name}</h2>
        <p>${p.desc}</p>
        <div class="row">
          <strong class="price">${money(p.price)}</strong>
          <button class="primary" data-add="${p.id}">Adicionar</button>
        </div>
      </div>
    </article>
  `).join("");

  $$("[data-add]").forEach(btn => btn.onclick = () => {
    const id = btn.dataset.add;
    cart[id] = (cart[id] || 0) + 1;
    updateTop();
    toast("Item adicionado ao carrinho");
  });
}

function calc() {
  const subtotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = products.find(p => p.id == id);
    return sum + item.price * qty;
  }, 0);

  let discount = 0;
  let pointsUsed = 0;
  if ($("#usePoints")?.checked && user) {
    const byPoints = Math.floor((user.points || 0) / 100) * 5;
    const limit = Math.floor((subtotal * 0.3) / 5) * 5;
    discount = Math.min(byPoints, limit);
    pointsUsed = discount * 20;
  }

  return { subtotal, discount, pointsUsed, total: subtotal - discount, earned: Math.floor(subtotal - discount) };
}

function renderCart() {
  const entries = Object.entries(cart);
  $("#cartItems").innerHTML = entries.length ? entries.map(([id, qty]) => {
    const p = products.find(item => item.id == id);
    return `
      <div class="cart-row">
        <span>${p.name}</span>
        <div class="qty">
          <button data-dec="${id}">-</button>
          <strong>${qty}</strong>
          <button data-inc="${id}">+</button>
        </div>
      </div>
    `;
  }).join("") : "<p>Seu carrinho está vazio.</p>";

  $$("[data-inc]").forEach(b => b.onclick = () => { cart[b.dataset.inc]++; renderCart(); updateTop(); });
  $$("[data-dec]").forEach(b => b.onclick = () => {
    cart[b.dataset.dec]--;
    if (cart[b.dataset.dec] <= 0) delete cart[b.dataset.dec];
    renderCart();
    updateTop();
  });

  renderTotals();
}

function renderTotals() {
  const t = calc();
  const points = user?.points || 0;
  const canUse = points >= 100 && t.subtotal >= 17;

  $("#usePoints").disabled = !canUse;
  if (!canUse) $("#usePoints").checked = false;
  $("#pointsText").textContent = canUse ? "Usar pontos de fidelidade" : "Sem pontos suficientes para desconto";
  $("#pointsInfo").textContent = canUse
    ? `Saldo: ${points} pts. A cada 100 pts, você ganha R$ 5,00 de desconto.`
    : `Saldo: ${points} pts. Junte 100 pontos para trocar por desconto.`;

  $("#subtotal").textContent = money(t.subtotal);
  $("#discount").textContent = money(t.discount);
  $("#total").textContent = money(t.total);
}

function renderPayment() {
  const t = calc();
  $("#paySubtotal").textContent = money(t.subtotal);
  $("#payDiscount").textContent = money(t.discount);
  $("#payTotal").textContent = money(t.total);
}

function finishOrder() {
  const t = calc();
  user.points = Math.max(0, (user.points || 0) - t.pointsUsed + t.earned);
  saveUser();

  order = { number: Math.floor(4000 + Math.random() * 5000), unit, earned: t.earned };
  $("#orderNumber").textContent = `Pedido #${order.number}`;
  $("#orderUnit").textContent = order.unit;
  $("#orderPoints").textContent = `+${order.earned} pts`;

  cart = {};
  $("#usePoints").checked = false;
  $("#privacyConsent").checked = false;
  updateTop();
  show("orders");
}

function fillProfile() {
  if (!user) return;
  $("#profileName").value = user.name || "";
  $("#profileEmail").value = user.email || "";
  $("#profilePhone").value = user.phone || "";
  $("#profileAddress").value = user.address || "";
  $("#profilePass").value = user.pass || "";
  updateTop();
}

$$("[data-route]").forEach(btn => btn.onclick = e => {
  e.preventDefault();
  show(btn.dataset.route);
});

$("#loginForm").onsubmit = e => {
  e.preventDefault();
  const email = $("#loginEmail").value.trim().toLowerCase();
  const pass = $("#loginPassword").value;
  if (!user) return $("#loginMsg").textContent = "Você ainda não tem cadastro. Crie sua conta primeiro.";
  if (email !== user.email || pass !== user.pass) return $("#loginMsg").textContent = "E-mail ou senha incorretos.";
  $("#loginMsg").textContent = "";
  enter();
};

$("#registerForm").onsubmit = e => {
  e.preventDefault();
  user = {
    name: $("#cadName").value.trim(),
    email: $("#cadEmail").value.trim().toLowerCase(),
    phone: $("#cadPhone").value.trim(),
    address: $("#cadAddress").value.trim(),
    pass: $("#cadPass").value,
    points: 0
  };
  saveUser();
  $("#registerMsg").textContent = "Cadastro criado com sucesso.";
  enter();
};

$("#search").oninput = e => {
  search = e.target.value.trim().toLowerCase();
  renderMenu();
};

$("#unitSelect").onchange = e => {
  unit = e.target.value;
  updateTop();
};

$("#clearCart").onclick = () => {
  cart = {};
  renderCart();
  updateTop();
  toast("Carrinho limpo");
};

$("#usePoints").onchange = renderTotals;

$("#goPayment").onclick = () => {
  if (!Object.keys(cart).length) return $("#cartMsg").textContent = "Adicione pelo menos um item antes de pagar.";
  if (!$("#privacyConsent").checked) return $("#cartMsg").textContent = "Aceite a política de privacidade para continuar.";
  $("#cartMsg").textContent = "";
  show("payment");
};

$("#confirmPayment").onclick = finishOrder;

$$(".pay").forEach(pay => pay.onclick = () => {
  $$(".pay").forEach(p => p.classList.remove("active"));
  pay.classList.add("active");
  pay.querySelector("input").checked = true;
});

$("#saveProfile").onclick = () => {
  user.name = $("#profileName").value.trim();
  user.email = $("#profileEmail").value.trim().toLowerCase();
  user.phone = $("#profilePhone").value.trim();
  user.address = $("#profileAddress").value.trim();
  user.pass = $("#profilePass").value;
  saveUser();
  toast("Dados atualizados");
};

$("#clearData").onclick = () => {
  localStorage.removeItem("raizesUser");
  user = null;
  logged = false;
  order = null;
  cart = {};
  $("#loginForm").reset();
  $("#registerForm").reset();
  updateTop();
  toast("Dados apagados");
  show("login");
};

$("#logout").onclick = () => {
  logged = false;
  show("login");
};

$("#privacyBack").onclick = () => show(logged ? "profile" : "register");

if (user) user.points = user.points || 0;
renderMenu();
updateTop();
show("login");
