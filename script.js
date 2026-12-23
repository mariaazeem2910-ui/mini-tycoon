const businessDefaults = [
  {
    id: "fashion",
    name: "Fashion Store",
    icon: "👕",
    floor: 1,
    income: 5,
    unlockCost: 0,
    upgradeCost: 100
  },
  {
    id: "cafe",
    name: "Coffee Cafe",
    icon: "☕",
    floor: 1,
    income: 15,
    unlockCost: 300,
    upgradeCost: 250
  },
  {
    id: "cinema",
    name: "Cinema Hall",
    icon: "🎬",
    floor: 1,
    income: 40,
    unlockCost: 1000,
    upgradeCost: 600
  },
  {
    id: "food",
    name: "Food Court",
    icon: "🍔",
    floor: 2,
    income: 65,
    unlockCost: 1800,
    upgradeCost: 900
  },
  {
    id: "arcade",
    name: "Gaming Arcade",
    icon: "🎮",
    floor: 2,
    income: 100,
    unlockCost: 3500,
    upgradeCost: 1500
  },
  {
    id: "bookstore",
    name: "Bookstore",
    icon: "📚",
    floor: 3,
    income: 160,
    unlockCost: 6000,
    upgradeCost: 2500
  }
];

const floorCosts = {
  2: 2500,
  3: 7000
};

function createDefaultState() {
  return {
    money: 500,
    pending: 0,
    floors: 1,
    businesses: businessDefaults.map(b => ({
      ...b,
      unlocked: b.id === "fashion",
      level: b.id === "fashion" ? 1 : 0
    }))
  };
}

// Load old game and preserve existing progress.
function loadGame() {
  try {
    const saved = localStorage.getItem("miniTycoonSave");

    if (!saved) return createDefaultState();

    const old = JSON.parse(saved);

    if (
      !old ||
      !Number.isFinite(old.money) ||
      !Array.isArray(old.businesses)
    ) {
      return createDefaultState();
    }

    const newBusinesses = businessDefaults.map(def => {
      const previous = old.businesses.find(
        b => b.id === def.id
      );

      if (!previous) {
        return {
          ...def,
          unlocked: false,
          level: 0
        };
      }

      return {
        ...def,
        unlocked: Boolean(previous.unlocked),
        level: Math.max(0, Number(previous.level) || 0),
        income: def.income,
        upgradeCost: def.upgradeCost
      };
    });

    return {
      money: old.money,
      pending: Math.max(0, Number(old.pending) || 0),
      floors: Math.min(3, Math.max(1, Number(old.floors) || 1)),
      businesses: newBusinesses
    };
  } catch (error) {
    return createDefaultState();
  }
}

let state = loadGame();

function saveGame() {
  localStorage.setItem("miniTycoonSave", JSON.stringify(state));
}

function formatMoney(amount) {
  return "$" + Math.floor(amount).toLocaleString("en-US");
}

function getIncome() {
  return state.businesses
    .filter(b => b.unlocked)
    .reduce((total, b) => {
      return total + b.income * b.level;
    }, 0);
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

// Draw the mall and its unlocked floors.
function renderMall() {
  const building = document.getElementById("mallBuilding");

  let html = `
    <div class="mall-sign">MINI MALL</div>
  `;

  for (let floor = state.floors; floor >= 1; floor--) {
    const stores = state.businesses.filter(
      b => b.floor === floor
    );

    html += `
      <div class="mall-floor">
        ${stores.map(b => `
          <div class="mall-store"
            title="${b.name}">
            ${b.unlocked ? b.icon : "🔒"}
          </div>
        `).join("")}
      </div>
    `;
  }

  building.innerHTML = html;
}

// Create walking customers.
function createCustomers() {
  const lane = document.getElementById("customerLane");

  const people = ["🚶", "🧍", "🛍️", "🚶‍♀️", "🛒", "🚶‍♂️"];

  lane.innerHTML = people.map((person, index) => {
    const duration = 7 + Math.random() * 7;
    const delay = Math.random() * -14;

    return `
      <span class="customer"
        style="
          animation-duration:${duration}s;
          animation-delay:${delay}s;
          bottom:${Math.floor(Math.random() * 8)}px;
        ">
        ${person}
      </span>
    `;
  }).join("");
}

function renderBusinesses() {
  const list = document.getElementById("businessList");

  list.innerHTML = state.businesses.map(b => {
    const floorLocked = b.floor > state.floors;

    if (!b.unlocked) {
      let description = floorLocked
        ? `🔒 Requires floor ${b.floor}`
        : "Ready to open your new business!";

      return `
        <div class="business-card">
          <div class="business-top">
            <div class="business-icon">
              ${floorLocked ? "🔒" : b.icon}
            </div>

            <div class="business-info">
              <h3>${b.name}</h3>
              <p>Floor ${b.floor} · Not open yet</p>
            </div>
          </div>

          <div class="locked-info">${description}</div>

          <div class="business-actions">
            <button
              class="action-btn unlock-btn"
              data-action="unlock"
              data-id="${b.id}"
              ${floorLocked || state.money < b.unlockCost ? "disabled" : ""}>
              ${floorLocked
                ? "Expand mall first"
                : "🔓 Open · " + formatMoney(b.unlockCost)}
            </button>
          </div>
        </div>
      `;
    }

    const cost = b.upgradeCost * b.level;

    return `
      <div class="business-card">
        <div class="business-top">
          <div class="business-icon">${b.icon}</div>

          <div class="business-info">
            <h3>${b.name}</h3>
            <p>Floor ${b.floor} · Level ${b.level}</p>
          </div>

          <div class="business-income">
            +${formatMoney(b.income * b.level)}/s
          </div>
        </div>

        <div class="business-actions">
          <button
            class="action-btn"
            data-action="upgrade"
            data-id="${b.id}"
            ${state.money < cost ? "disabled" : ""}>
            ⬆ Upgrade · ${formatMoney(cost)}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function render() {
  const income = getIncome();

  const unlocked = state.businesses.filter(
    b => b.unlocked
  );

  const totalLevels = unlocked.reduce(
    (total, b) => total + b.level,
    0
  );

  document.getElementById("money").textContent =
    formatMoney(state.money);

  document.getElementById("pending").textContent =
    formatMoney(state.pending);

  document.getElementById("income").textContent =
    formatMoney(income);

  document.getElementById("level").textContent =
    Math.max(1, totalLevels + state.floors - 1);

  document.getElementById("collectBtn").disabled =
    state.pending < 1;

  document.getElementById("businessCount").textContent =
    unlocked.length + " / " + state.businesses.length;

  document.getElementById("statBusinesses").textContent =
    unlocked.length;

  document.getElementById("statIncome").textContent =
    formatMoney(income) + "/s";

  document.getElementById("floorDescription").textContent =
    "You own " + state.floors + " floor(s)";

  const expandButton = document.getElementById("expandBtn");

  if (state.floors >= 3) {
    expandButton.textContent = "Maximum Expansion";
    expandButton.disabled = true;
  } else {
    const nextFloor = state.floors + 1;
    const cost = floorCosts[nextFloor];

    expandButton.textContent =
      "Unlock Floor " + nextFloor + " · " + formatMoney(cost);

    expandButton.disabled = state.money < cost;
  }

  renderMall();
  renderBusinesses();
}

// Collect accumulated income.
document.getElementById("collectBtn").addEventListener("click", () => {
  if (state.pending < 1) return;

  const collected = Math.floor(state.pending);

  state.money += collected;
  state.pending -= collected;

  showToast("Collected " + formatMoney(collected) + "! 💰");

  saveGame();
  render();
});

// Unlock floors.
document.getElementById("expandBtn").addEventListener("click", () => {
  if (state.floors >= 3) return;

  const nextFloor = state.floors + 1;
  const cost = floorCosts[nextFloor];

  if (state.money < cost) {
    showToast("Not enough money!");
    return;
  }

  state.money -= cost;
  state.floors = nextFloor;

  showToast("Floor " + nextFloor + " unlocked! 🏢");

  saveGame();
  render();
});

// Open and upgrade businesses.
document.getElementById("businessList").addEventListener("click", e => {
  const button = e.target.closest("button[data-action]");

  if (!button || button.disabled) return;

  const business = state.businesses.find(
    b => b.id === button.dataset.id
  );

  if (!business) return;

  if (button.dataset.action === "unlock") {
    if (
      business.unlocked ||
      business.floor > state.floors ||
      state.money < business.unlockCost
    ) return;

    state.money -= business.unlockCost;
    business.unlocked = true;
    business.level = 1;

    showToast(business.name + " is now open! 🎉");
  }

  if (button.dataset.action === "upgrade") {
    const cost = business.upgradeCost * business.level;

    if (!business.unlocked || state.money < cost) return;

    state.money -= cost;
    business.level++;

    showToast(business.name + " upgraded! ⬆");
  }

  saveGame();
  render();
});

// Passive income.
setInterval(() => {
  state.pending += getIncome();
  render();
}, 1000);

// Automatic saving.
setInterval(saveGame, 5000);

// Start game.
createCustomers();
render();
saveGame();
