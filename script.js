let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let friends = JSON.parse(localStorage.getItem("friends")) || [];
let budget = Number(localStorage.getItem("budget")) || 0;
let editingId = null;
let charts = {};
let chartLibPromise = null;
let chartObserverInitialized = false;

const $ = id => document.getElementById(id);

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
    updateAll();
}

function totals() {
    let income = transactions
        .filter(t => t.type === "Income")
        .reduce((s, t) => s + t.amount, 0);

    let expense = transactions
        .filter(t => t.type === "Expense")
        .reduce((s, t) => s + t.amount, 0);

    return { income, expense, balance: income - expense };
}

function money(value) {
    return "₹" + value.toLocaleString("en-IN");
}

function updateAll() {
    let t = totals();

    if ($("totalIncome")) $("totalIncome").textContent = money(t.income);
    if ($("totalExpense")) $("totalExpense").textContent = money(t.expense);
    if ($("balance")) $("balance").textContent = money(t.balance);

    if ($("analyticsIncome")) $("analyticsIncome").textContent = money(t.income);
    if ($("analyticsExpense")) $("analyticsExpense").textContent = money(t.expense);
    if ($("analyticsBalance")) $("analyticsBalance").textContent = money(t.balance);

    displayRecent();
    displayTransactions();
    displayFriends();
    updateBudget();

    if ($("dashChart") || $("barChart") || $("pieChart")) {
        initLazyCharts();
    }
}

function loadChartLibrary() {
    if (typeof Chart !== "undefined") return Promise.resolve();
    if (chartLibPromise) return chartLibPromise;

    chartLibPromise = new Promise((resolve, reject) => {
        let script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/chart.js";
        script.async = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });

    return chartLibPromise;
}

function renderVisibleCharts() {
    loadChartLibrary()
        .then(() => {
            if ($("dashChart")) updateDashboardChart();
            if ($("barChart") || $("pieChart")) updateCharts();
        })
        .catch(() => {
            // Keep app functional even when offline
        });
}

function initLazyCharts() {
    if (typeof Chart !== "undefined") {
        if ($("dashChart")) updateDashboardChart();
        if ($("barChart") || $("pieChart")) updateCharts();
        return;
    }

    if (chartObserverInitialized) return;

    let targets = ["dashChart", "barChart", "pieChart"]
        .map(id => $(id))
        .filter(Boolean);

    if (!targets.length) return;

    if (!("IntersectionObserver" in window)) {
        chartObserverInitialized = true;
        renderVisibleCharts();
        return;
    }

    chartObserverInitialized = true;
    let observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
            observer.disconnect();
            renderVisibleCharts();
        }
    }, { rootMargin: "120px" });

    targets.forEach(el => observer.observe(el));
}

function displayRecent() {
    let recentList = $("recentList");
    if (!recentList) return;

    let recent = [...transactions].reverse().slice(0, 4);
    recentList.innerHTML = "";

    if (!recent.length) {
        recentList.textContent = "No transactions yet.";
        return;
    }

    let frag = document.createDocumentFragment();

    recent.forEach(t => {
        let row = document.createElement("div");
        row.className = "recent-row";

        let info = document.createElement("div");
        let name = document.createElement("strong");
        name.textContent = t.title;

        let category = document.createElement("p");
        category.textContent = t.category + " • " + (t.friend || "Self") + " • " + t.date;

        info.append(name, category);

        let amount = document.createElement("strong");
        amount.className = t.type === "Income" ? "positive" : "negative";
        amount.textContent = (t.type === "Income" ? "+" : "-") + money(t.amount);

        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:13px 0;border-bottom:1px solid #eee;gap:10px;";
        row.append(info, amount);
        frag.append(row);
    });

    recentList.append(frag);
}

function displayTransactions() {
    let listEl = $("transactionList");
    if (!listEl) return;

    let search = $("search") ? $("search").value.toLowerCase() : "";
    let filter = $("typeFilter") ? $("typeFilter").value : "All";
    let friendFilter = $("friendFilter") ? $("friendFilter").value : "All";

    let filtered = transactions.filter(t => {
        let friendName = t.friend || "Self";
        let matchesSearch =
            t.title.toLowerCase().includes(search) ||
            friendName.toLowerCase().includes(search);
        let matchesType = filter === "All" || t.type === filter;
        let matchesFriend = friendFilter === "All" || friendName === friendFilter;
        return matchesSearch && matchesType && matchesFriend;
    });

    listEl.innerHTML = "";
    let frag = document.createDocumentFragment();

    filtered.forEach(t => {
        let tr = document.createElement("tr");
        let friendName = t.friend || "Self";
        let typeLabel = t.type === "Expense" ? "Debit" : "Credit";

        [t.title, t.category, friendName, t.date, typeLabel, money(t.amount)].forEach((value, i) => {
            let td = document.createElement("td");
            td.textContent = value;

            if (i === 5) td.className = t.type === "Income" ? "positive" : "negative";

            tr.append(td);
        });

        let action = document.createElement("td");

        let edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => {
            window.location.href = "add.html?edit=" + encodeURIComponent(t.id);
        };

        let del = document.createElement("button");
        del.textContent = "Delete";
        del.style.background = "#e26b6b";
        del.style.marginLeft = "5px";
        del.onclick = () => deleteTransaction(t.id);

        action.append(edit, del);
        tr.append(action);

        frag.append(tr);
    });

    listEl.append(frag);
}

if ($("search")) $("search").oninput = displayTransactions;
if ($("typeFilter")) $("typeFilter").onchange = displayTransactions;
if ($("friendFilter")) $("friendFilter").onchange = displayTransactions;

function updateFriendDropdowns() {
    let formSelect = $("friend");
    let filterSelect = $("friendFilter");

    if (formSelect) {
        let currentFormValue = formSelect.value || "Self";
        formSelect.innerHTML = '<option value="Self">Self (Personal)</option>';

        friends.forEach(name => {
            let opt = document.createElement("option");
            opt.value = name;
            opt.textContent = name;
            formSelect.append(opt);
        });

        formSelect.value = friends.includes(currentFormValue) ? currentFormValue : "Self";
    }

    if (filterSelect) {
        let currentFilterValue = filterSelect.value || "All";
        filterSelect.innerHTML = '<option value="All">All Friends</option><option value="Self">Self</option>';

        friends.forEach(name => {
            let opt = document.createElement("option");
            opt.value = name;
            opt.textContent = name;
            filterSelect.append(opt);
        });

        filterSelect.value =
            currentFilterValue === "All" || currentFilterValue === "Self" || friends.includes(currentFilterValue)
                ? currentFilterValue
                : "All";
    }
}

function displayFriends() {
    let tbody = $("friendList");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!friends.length) {
        let tr = document.createElement("tr");
        let td = document.createElement("td");
        td.colSpan = 5;
        td.textContent = "No friends added yet.";
        tr.append(td);
        tbody.append(tr);
        return;
    }

    friends.forEach(name => {
        let given = transactions
            .filter(t => (t.friend || "Self") === name && t.type === "Expense")
            .reduce((s, t) => s + t.amount, 0);

        let received = transactions
            .filter(t => (t.friend || "Self") === name && t.type === "Income")
            .reduce((s, t) => s + t.amount, 0);

        let net = given - received;
        let netText =
            net > 0
                ? money(net) + " (To Receive)"
                : net < 0
                    ? money(Math.abs(net)) + " (To Pay)"
                    : "Settled (₹0)";

        let tr = document.createElement("tr");

        [name, money(given), money(received), netText].forEach((val, i) => {
            let td = document.createElement("td");
            td.textContent = val;
            if (i === 3) {
                if (net > 0) td.className = "positive";
                else if (net < 0) td.className = "negative";
            }
            tr.append(td);
        });

        let action = document.createElement("td");
        let viewBtn = document.createElement("button");
        viewBtn.textContent = "View";
        viewBtn.onclick = () => {
            window.location.href = "transactions.html?friend=" + encodeURIComponent(name);
        };

        let delBtn = document.createElement("button");
        delBtn.textContent = "Delete";
        delBtn.style.background = "#e26b6b";
        delBtn.style.marginLeft = "5px";
        delBtn.onclick = () => deleteFriend(name);

        action.append(viewBtn, delBtn);
        tr.append(action);
        tbody.append(tr);
    });
}

function addFriend() {
    let input = $("friendInput");
    if (!input) return;

    let name = input.value.trim();

    if (!name) {
        alert("Please enter a friend name.");
        return;
    }

    if (name.toLowerCase() === "self" || friends.some(f => f.toLowerCase() === name.toLowerCase())) {
        alert("Friend already exists.");
        return;
    }

    friends.push(name);
    localStorage.setItem("friends", JSON.stringify(friends));
    input.value = "";
    updateFriendDropdowns();
    displayFriends();
}

function deleteFriend(name) {
    if (!confirm(`Remove "${name}" from friends list?`)) return;

    friends = friends.filter(f => f !== name);
    localStorage.setItem("friends", JSON.stringify(friends));
    updateFriendDropdowns();
    displayFriends();
}

if ($("addFriendBtn")) $("addFriendBtn").onclick = addFriend;

if ($("transactionForm")) {
    $("transactionForm").onsubmit = function(e) {
        e.preventDefault();

        let data = {
            title: $("title").value.trim(),
            amount: Number($("amount").value),
            type: $("type").value,
            category: $("category").value,
            friend: $("friend").value || "Self",
            date: $("date").value
        };

        if (!data.title || data.amount <= 0 || !Number.isFinite(data.amount) || !data.date) {
            alert("Please enter valid transaction details.");
            return;
        }

        if (editingId !== null) {
            let index = transactions.findIndex(t => t.id === editingId);
            if (index !== -1) transactions[index] = { ...transactions[index], ...data };
        } else {
            transactions.push({ id: Date.now(), ...data });
        }

        resetForm();
        saveData();
        window.location.href = "transactions.html";
    };
}

function editTransaction(id) {
    let t = transactions.find(t => t.id === id);
    if (!t || !$("transactionForm")) return;

    editingId = id;

    $("title").value = t.title;
    $("amount").value = t.amount;
    $("type").value = t.type;
    $("category").value = t.category;
    let friendName = t.friend || "Self";
    if (![...$("friend").options].some(o => o.value === friendName)) {
        let opt = document.createElement("option");
        opt.value = friendName;
        opt.textContent = friendName;
        $("friend").append(opt);
    }
    $("friend").value = friendName;
    $("date").value = t.date;

    $("formTitle").textContent = "Edit Transaction";
    $("submitBtn").textContent = "Update Transaction";
}

function deleteTransaction(id) {
    if (!confirm("Delete this transaction?")) return;

    transactions = transactions.filter(t => t.id !== id);
    saveData();
}

function resetForm() {
    if (!$("transactionForm")) return;

    $("transactionForm").reset();
    editingId = null;
    updateFriendDropdowns();
    $("friend").value = "Self";
    $("date").value = new Date().toISOString().split("T")[0];
    $("formTitle").textContent = "Add New Transaction";
    $("submitBtn").textContent = "Save Transaction";

    if (window.location.search) {
        window.history.replaceState(null, "", window.location.pathname);
    }
}

function createChart(id, config) {
    if (!$(id) || typeof Chart === "undefined") return;
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart($(id), config);
}

function chartTotals() {
    let t = totals();

    return {
        income: t.income,
        expense: t.expense
    };
}

function updateDashboardChart() {
    if (!$("dashChart")) return;
    let t = chartTotals();

    createChart("dashChart", {
        type: "doughnut",
        data: {
            labels: ["Income", "Expenses"],
            datasets: [{
                data: [t.income, t.expense],
                backgroundColor: ["#20a477", "#e26b6b"],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: "bottom" } }
        }
    });
}

function updateCharts() {
    let t = chartTotals();

    if ($("barChart")) {
        createChart("barChart", {
            type: "bar",
            data: {
                labels: ["Income", "Expenses"],
                datasets: [{
                    label: "Amount (₹)",
                    data: [t.income, t.expense],
                    backgroundColor: ["#20a477", "#e26b6b"]
                }]
            },
            options: { responsive: true }
        });
    }

    if ($("pieChart")) {
        let categories = {};

        transactions.filter(t => t.type === "Expense").forEach(t => {
            categories[t.category] = (categories[t.category] || 0) + t.amount;
        });

        createChart("pieChart", {
            type: "pie",
            data: {
                labels: Object.keys(categories).length ? Object.keys(categories) : ["No Expenses"],
                datasets: [{
                    data: Object.keys(categories).length ? Object.values(categories) : [1],
                    backgroundColor: ["#4779e8", "#20a477", "#e6a34a", "#d96b9a", "#9474d1", "#50b8c2", "#e26b6b"]
                }]
            },
            options: { responsive: true }
        });
    }
}

if ($("budgetSave")) {
    $("budgetSave").onclick = () => {
        let value = Number($("budgetInput").value);

        if (!Number.isFinite(value) || value <= 0) {
            alert("Enter a valid budget.");
            return;
        }

        budget = value;
        localStorage.setItem("budget", budget);
        updateBudget();
        $("budgetInput").value = "";
    };
}

function updateBudget() {
    if (!$("budgetTotal")) return;

    let spent = totals().expense;
    let remaining = budget - spent;
    let percentage = budget ? Math.round(spent / budget * 100) : 0;

    $("budgetTotal").textContent = money(budget);
    $("budgetSpent").textContent = money(spent);
    $("budgetRemaining").textContent = money(remaining);

    $("budgetProgress").style.width = Math.min(percentage, 100) + "%";
    $("budgetPercent").textContent = percentage + "% Used";
}

function downloadReport() {
    let csv = [
        ["Title", "Amount", "Type", "Category", "Friend", "Date"],
        ...transactions.map(t => [
            t.title,
            t.amount,
            t.type === "Expense" ? "Debit" : "Credit",
            t.category,
            t.friend || "Self",
            t.date
        ])
    ];

    let content = csv.map(row =>
        row.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")
    ).join("\n");

    let blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
    let url = URL.createObjectURL(blob);

    let link = document.createElement("a");
    link.href = url;
    link.download = "FinTrack_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

if ($("themeBtn")) {
    $("themeBtn").onclick = () => {
        document.body.classList.toggle("dark");
    };
}

if ($("date")) {
    $("date").value = new Date().toISOString().split("T")[0];
}

updateFriendDropdowns();

let params = new URLSearchParams(window.location.search);

let friendParam = params.get("friend");
if (friendParam && $("friendFilter")) {
    if (![...$("friendFilter").options].some(o => o.value === friendParam)) {
        let opt = document.createElement("option");
        opt.value = friendParam;
        opt.textContent = friendParam;
        $("friendFilter").append(opt);
    }
    $("friendFilter").value = friendParam;
}

let editParam = params.get("edit");
if (editParam && $("transactionForm")) {
    editTransaction(Number(editParam));
}

updateAll();
