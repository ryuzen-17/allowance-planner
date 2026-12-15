const $ = id => document.getElementById(id);
const form = $("planner");
const rowsBox = $("rows");
const CATS = { "Food": "#ff7a59", "Transport": "#38a3d9", "School": "#9a8cff", "Games / Fun": "#f06aa8", "Other": "#8fb5a8" };
const WORD = { daily: "day", weekly: "week", monthly: "month" };
const KEY = "allowancePlan";

const peso = n => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 2 });

function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2200);
}

// ===== EXPENSE ROWS =====
function addRow(item = "", cat = "Food", amt = "") {
    if (rowsBox.children.length >= 8) { toast("Maximum of 8 expenses"); return null; }
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
        '<input class="item" type="text" placeholder="e.g. snacks" aria-label="What I spend on">' +
        '<select class="cat" aria-label="Category">' +
        Object.keys(CATS).map(c => "<option>" + c + "</option>").join("") +
        "</select>" +
        '<input class="amt" type="number" min="0" placeholder="0" aria-label="Amount">' +
        '<button type="button" class="del" aria-label="Remove expense">×</button>';
    row.querySelector(".item").value = item;
    row.querySelector(".cat").value = cat;
    row.querySelector(".amt").value = amt;
    rowsBox.appendChild(row);
    return row;
}

function resetRows() {
    rowsBox.innerHTML = "";
    for (let i = 0; i < 3; i++) addRow();
}

$("addRow").addEventListener("click", () => {
    const r = addRow();
    if (r) r.querySelector(".item").focus();
});

$("chips").addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    // reuse an empty row if there is one
    let row = [...rowsBox.children].find(r => !r.querySelector(".item").value && !r.querySelector(".amt").value);
    if (!row) row = addRow();
    if (!row) return;
    row.querySelector(".item").value = chip.dataset.item;
    row.querySelector(".cat").value = chip.dataset.cat;
    row.querySelector(".amt").focus();
    calculate();
});

rowsBox.addEventListener("click", e => {
    if (!e.target.classList.contains("del")) return;
    if (rowsBox.children.length > 1) e.target.closest(".row").remove();
    else { e.target.closest(".row").querySelectorAll("input").forEach(i => i.value = ""); }
    calculate();
});

// ===== MAIN CALCULATION =====
function calculate(bump) {
    const allowance = Number($("allowance").value) || 0;
    let total = 0;
    const byCat = {};

    rowsBox.querySelectorAll(".row").forEach(row => {
        const v = Number(row.querySelector(".amt").value) || 0;
        const c = row.querySelector(".cat").value;
        total += v;
        byCat[c] = (byCat[c] || 0) + v;
    });

    const saved = allowance - total;
    const pct = allowance > 0 ? Math.min(1, Math.max(0, saved / allowance)) : 0;

    $("totalExp").textContent = peso(total);
    $("sumAllowance").textContent = peso(allowance);
    $("sumSpent").textContent = peso(total);
    $("donutTotal").textContent = peso(total);
    $("sumSaved").textContent = peso(saved);
    $("sumSaved").classList.toggle("neg", saved < 0);

    // piggy bank fills up
    $("pigFill").style.transform = "translateY(" + (1 - pct) * 104 + "px)";
    if (bump) {
        const pig = $("pig");
        pig.classList.remove("bump");
        void pig.getBoundingClientRect();
        pig.classList.add("bump");
    }

    // message from the pig
    let msg;
    if (allowance === 0 && total === 0) msg = "Oink! Enter your allowance to start.";
    else if (saved < 0) msg = "Oops! Over budget by " + peso(-saved) + ". Try cutting an expense.";
    else if (saved === 0) msg = "Everything is spent. Can you save a little?";
    else if (pct >= 0.5) msg = "Great! You keep " + Math.round(pct * 100) + "% of your allowance.";
    else msg = "You can save " + peso(saved) + ". Keep going!";
    $("bubble").textContent = msg;

    // donut chart by category
    const parts = [];
    let acc = 0;
    let legend = "";
    Object.keys(CATS).forEach(c => {
        const v = byCat[c] || 0;
        if (v <= 0) return;
        const start = acc / total * 100;
        acc += v;
        parts.push(CATS[c] + " " + start + "% " + (acc / total * 100) + "%");
        legend += '<li><i style="background:' + CATS[c] + '"></i>' + c + "<span>" + peso(v) + "</span></li>";
    });
    $("donut").style.background = total > 0 ? "conic-gradient(" + parts.join(",") + ")" : "rgba(255,255,255,0.15)";
    $("legend").innerHTML = legend || '<li class="empty">Add expenses to see your chart.</li>';

    // saving goal
    const goal = Number($("goal_amount").value) || 0;
    const name = $("goal").value.trim();
    $("goalLabel").textContent = name ? "🎯 " + name : "Saving goal";
    $("goalBar").style.width = goal > 0 ? Math.min(100, Math.max(0, saved) / goal * 100) + "%" : "0%";
    if (goal <= 0) {
        $("goalNote").textContent = "Add a goal to see your progress.";
    } else if (saved <= 0) {
        $("goalNote").textContent = "Save something every " + WORD[$("period").value] + " to reach " + peso(goal) + ".";
    } else {
        const n = Math.ceil(goal / saved);
        $("goalNote").textContent = "At this rate: " + n + " " + WORD[$("period").value] + (n > 1 ? "s" : "") + " to reach " + peso(goal) + ".";
    }
}

form.addEventListener("input", () => calculate(true));
form.addEventListener("change", () => calculate(true));

// ===== SAVE / CLEAR (stays in this browser) =====
form.addEventListener("submit", e => {
    e.preventDefault();
    const data = {
        allowance: $("allowance").value,
        period: $("period").value,
        goal: $("goal").value,
        goal_amount: $("goal_amount").value,
        notes: $("notes").value,
        rows: [...rowsBox.children].map(r => ({
            item: r.querySelector(".item").value,
            cat: r.querySelector(".cat").value,
            amt: r.querySelector(".amt").value
        }))
    };
    try {
        localStorage.setItem(KEY, JSON.stringify(data));
        toast("✅ Plan saved!");
    } catch (err) {
        toast("Could not save in this browser.");
    }
});

form.addEventListener("reset", () => {
    try { localStorage.removeItem(KEY); } catch (err) { }
    setTimeout(() => { resetRows(); calculate(); }, 0);
});

function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (err) { }
    rowsBox.innerHTML = "";
    if (data) {
        $("allowance").value = data.allowance || "";
        $("period").value = data.period || "weekly";
        $("goal").value = data.goal || "";
        $("goal_amount").value = data.goal_amount || "";
        $("notes").value = data.notes || "";
        (data.rows || []).forEach(r => addRow(r.item, r.cat, r.amt));
    }
    if (!rowsBox.children.length) resetRows();
    calculate();
}

load();