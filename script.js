
const defaultState = {
  money: 500,
  pending: 0,
  businesses: [
    {
      id: "fashion",
      name: "Fashion Store",
      icon: "👕",
      unlocked: true,
      level: 1,
      income: 5,
      upgradeCost: 100,
      unlockCost: 0
    },
    {
      id: "cafe",
      name: "Coffee Cafe",
      icon: "☕",
      unlocked: false,
      level: 0,
      income: 15,
      upgradeCost: 250,
      unlockCost: 300
    },
    {
      id: "cinema",
      name: "Cinema Hall",
      icon: "🎬",
      unlocked: false,
      level: 0,
      income: 40,
      upgradeCost: 600,
      unlockCost: 1000
    }
  ]
};

let state;

try {
  const saved = localStorage.getItem("miniTycoonSave");
  state = saved ? JSON.parse(saved) : null;
} catch (error) {
  state = null;
}

if (
  !state ||
  !Array.isArray(state.businesses) ||
  state.businesses.length !== 3 ||
  !Number.isFinite(state.money) ||
  !Number.isFinite(state.pending)
) {
  state = JSON.parse(JSON.stringify(defaultState));
}

function saveGame() {
  localStorage.setItem("miniTycoonSave", JSON.stringify(state));
}

function formatMoney(amount) {
  return "$" + Math.floor(amount).toLocaleString("en-US");
}

function getIncome() {
  return state.businesses
    .filter(b => b.unlocked)
    .reduce((total, b) => total + b.income * b.level, 0);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}

function render() {
  const income = getIncome();
  const unlocked = state.businesses.filter(b => b.unlocked);
  const upgrades = unlocked.reduce((n, b) => n + b.level - 1, 0);

  document.getElementById("money").textContent =
    formatMoney(state.money);

  document.getElementById("pending").textContent =
    formatMoney(state.pending);

  document.getElementById("income").textContent =
    income.toLocaleString("en-US");

  document.getElementById("level").textContent =
    1 + upgrades + unlocked.length - 1;

  document.getElementById("businessCount").textContent =
    unlocked.length + " / " + state.businesses.length;

  document.getElementById("statBusinesses").textContent =
    unlocked.length;

  document.getElementById("statIncome").textContent =
    "$" + income + "/s";

  document.getElementById("collectBtn").disabled =
    state.pending < 1;

  document.getElementById("businessList").innerHTML =
    state.businesses.map(b => {
      if (!b.unlocked) {
        return `
          <div class="business-card">
            <div class="business-top">
              <div class="business-icon">🔒</div>
              <div class="business-info">
                <h3>${b.name}</h3>
                <p>Unlock a new business!</p>
              </div>
            </div>
            <div class="business-actions">
              <button class="action-btn unlock-btn"
                data-action="unlock"
                data-id="${b.id}"
                ${state.money < b.unlockCost ? "disabled" : ""}>
                🔓 Unlock ${formatMoney(b.unlockCost)}
              </button>
            </div>
          </div>`;
      }

      const upgradePrice = b.upgradeCost * b.level;

      return `
        <div class="business-card">
          <div class="business-top">
            <div class="business-icon">${b.icon}</div>
            <div class="business-info">
              <h3>${b.name}</h3>
              <p>Level ${b.level} · Running business</p>
            </div>
            <div class="business-income">
              +$${b.income * b.level}/s
            </div>
          </div>

          <div class="business-actions">
            <button class="action-btn"
              data-action="upgrade"
              data-id="${b.id}"
              ${state.money < upgradePrice ? "disabled" : ""}>
              ⬆ Upgrade · ${formatMoney(upgradePrice)}
            </button>
          </div>
        </div>`;
    }).join("");
}

document.getElementById("collectBtn").addEventListener("click", () => {
  if (state.pending < 1) return;

  const collected = Math.floor(state.pending);
  state.money += collected;
  state.pending -= collected;

  showToast("Collected " + formatMoney(collected) + "! 💰");
  saveGame();
  render();
});

document.getElementById("businessList").addEventListener("click", e => {
  const button = e.target.closest("button[data-action]");
  if (!button || button.disabled) return;

  const business = state.businesses.find(
    b => b.id === button.dataset.id
  );

  if (!business) return;

  if (button.dataset.action === "unlock") {
    if (business.unlocked || state.money < business.unlockCost) return;

    state.money -= business.unlockCost;
    business.unlocked = true;
    business.level = 1;

    showToast(business.name + " unlocked! 🎉");
  }

  if (button.dataset.action === "upgrade") {
    const cost = business.upgradeCost * business.level;

    if (state.money < cost) return;

    state.money -= cost;
    business.level++;

    showToast(business.name + " upgraded! ⬆");
  }

  saveGame();
  render();
});

// Generate passive income every second.
setInterval(() => {
  state.pending += getIncome();
  render();
}, 1000);

// Save automatically every 5 seconds.
setInterval(saveGame, 5000);

render();
saveGame();
