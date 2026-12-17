// Task input
const inputDesc = document.getElementById("inputDesc");
const transType = document.getElementById("transType");
const inputAmt = document.getElementById("inputAmt");
const inputCategory = document.getElementById("inputCategory");
const inputDate = document.getElementById("inputDate");
const expButton = document.getElementById("expButton");
const transList = document.getElementById("transList");
const income = document.getElementById("income");
const expenses = document.getElementById("expenses");
const balance = document.getElementById("balance");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const sortFilter = document.getElementById("sortFilter");
const exportBtn = document.getElementById("exportBtn");
const importFile = document.getElementById("importFile");
const cancelEdit = document.getElementById("cancelEdit");
cancelEdit.style.display = "none";

let transactions = [];
transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let editIndex = null;

const formatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
});

// console.log(formatter.format(200000));

expButton.addEventListener("click", addTransaction);

function addTransaction() {
  const description = inputDesc.value.trim();
  const amount = parseFloat(inputAmt.value);
  const transaction = transType.value;
  const category = inputCategory.value.trim();
  const date = inputDate.value;

  if (
    description === "" ||
    !Number.isFinite(amount) ||
    category === "" ||
    date === "" ||
    amount <= 0 ||
    transaction === "" ||
    amount > Number.MAX_SAFE_INTEGER
  ) {
    return;
  }

  // console.log("Description:", description);
  // console.log("Category:", category);

  const newTransaction = {
    // id: Date.now(),
    description: description,
    amount: amount,
    transaction: transaction,
    category: category,
    date: date,
  };

  // Input object into the array
  if (editIndex === null) {
    transactions.push(newTransaction);
  } else {
    transactions[editIndex] = newTransaction;
  }
  editIndex = null;
  expButton.value = "Save Expense";
  cancelEdit.style.display = "none";

  localStorage.setItem("transactions", JSON.stringify(transactions));

  displayTransactions();
  calculateTotals();

  // clear for next input
  inputDesc.value = "";
  inputAmt.value = "";
  transType.value = "";
  inputCategory.value = "";
  inputDate.value = "";
}

cancelEdit.onclick = () => {
  editIndex = null;
  inputDesc.value = "";
  inputAmt.value = "";
  transType.value = "";
  inputCategory.value = "";
  inputDate.value = "";
  expButton.value = "Save Expense";
  cancelEdit.style.display = "none";
};

function displayTransactions(
  list = transactions.map((item, index) => ({ item, index })),
) {
  transList.innerHTML = "";
  list.forEach(({ item, index }) => {
    const li = document.createElement("li");
    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";

    deleteBtn.addEventListener("click", () => {
      deleteList(index);
      displayTransactions();
      calculateTotals();
    });

    editBtn.addEventListener("click", () => {
      inputDesc.value = transactions[index].description;
      inputAmt.value = transactions[index].amount;
      transType.value = transactions[index].transaction;
      inputCategory.value = transactions[index].category;
      inputDate.value = transactions[index].date;
      editIndex = index;
      expButton.value = "Update Transaction";
      cancelEdit.style.display = "inline-block";

      console.log(expButton);
      console.log(expButton.textContent);
    });

    li.textContent = `${item.description} | ${formatter.format(item.amount)}
     | ${item.transaction} | ${item.category} | ${item.date}`;
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    transList.appendChild(li);
  });
}

searchInput.addEventListener("input", () => {
  filterTransactions();
});

typeFilter.addEventListener("change", () => {
  filterTransactions();
});

sortFilter.addEventListener("change", () => {
  filterTransactions();
});

function filterTransactions() {
  const selectedType = typeFilter.value;
  const searchTerm = searchInput.value.toLowerCase().trim();
  const filteredTransactions = transactions
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const matchesSearch = item.description.toLowerCase().includes(searchTerm);

      const matchesType =
        selectedType === "all" || item.transaction === selectedType;

      return matchesSearch && matchesType;
    });

  const selectedSort = sortFilter.value;

  if (selectedSort === "highest") {
    filteredTransactions.sort((a, b) => b.item.amount - a.item.amount);
  } else if (selectedSort === "lowest") {
    filteredTransactions.sort((a, b) => a.item.amount - b.item.amount);
  } else if (selectedSort === "newest") {
    filteredTransactions.sort(
      (a, b) => new Date(b.item.date) - new Date(a.item.date),
    );
  } else if (selectedSort === "oldest") {
    filteredTransactions.sort(
      (a, b) => new Date(a.item.date) - new Date(b.item.date),
    );
  }

  displayTransactions(filteredTransactions);
}

function exportTransactions() {
  let csvContent = "Description,Amount,Type,Category,Date\n";
  transactions.forEach((item) => {
    const safeDescription = item.description.replace(/"/g, '""');
    const safeCategory = item.description.replace(/"/g, '""');
    const row = `${escapeCSV(item.description)},${item.amount},${escapeCSV(item.transaction)},${escapeCSV(item.category)},${escapeCSV(item.date)}`;

    csvContent += row + "\n";
  });
  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "expense-transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parseCSVRow(row) {
  const columns = [];
  let currentValue = "";
  let insideQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"' && row[i + 1] === '"' && insideQuotes) {
      currentValue += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      columns.push(currentValue);
      currentValue = "";
    } else {
      currentValue += char;
    }
  }
  columns.push(currentValue);
  return columns;
}

// console.log(
//   parseCSVRow(
//     '"Customer said ""payment received""",5000,"expense","Feeding","2026-12-12"',
//   ),
// );

function escapeCSV(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

exportBtn.addEventListener("click", () => {
  exportTransactions();
});

importFile.addEventListener("change", () => {
  const file = importFile.files[0];
  if (!file) {
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const csvText = reader.result;
    const rows = csvText.trim().split(/\r?\n/);
    const dataRows = rows.slice(1);
    const importedData = dataRows.map((row) => parseCSVRow(row));
    const newTransactions = importedData.map((columns) => ({
      description: columns[0],
      amount: Number(columns[1]),
      transaction: columns[2],
      category: columns[3],
      date: columns[4],
    }));

    let importedCount = 0;
    let rejectedCount = 0;

    newTransactions.forEach((newItem) => {
      const alreadyExists = transactions.some(
        (item) =>
          item.description === newItem.description &&
          item.amount === newItem.amount &&
          item.transaction === newItem.transaction &&
          item.category === newItem.category &&
          item.date === newItem.date,
      );

      if (
        !Number.isFinite(newItem.amount) ||
        newItem.amount <= 0 ||
        newItem.amount > Number.MAX_SAFE_INTEGER
      ) {
        rejectedCount++;
        return;
      }

      if (
        newItem.transaction !== "income" &&
        newItem.transaction !== "expense"
      ) {
        rejectedCount++;
        return;
      }

      if (!newItem.description.trim() || !newItem.category.trim()) {
        rejectedCount++;
        return;
      }

      const datePattern = /^\d{4}-\d{2}-\d{2}$/;
      if (!datePattern.test(newItem.date)) {
        rejectedCount++;
        return;
      }

      const [year, month, day] = newItem.date.split("-").map(Number);
      const dateCheck = new Date(year, month - 1, day);
      if (
        dateCheck.getFullYear() !== year ||
        dateCheck.getMonth() !== month - 1 ||
        dateCheck.getDate() !== day
      ) {
        rejectedCount++;
        return;
      }

      if (!alreadyExists) {
        transactions.push(newItem);
        importedCount++;
      } else {
        rejectedCount++;
      }
    });

    alert(
      `Import completed!\n\n` +
        `Successfully imported: ${importedCount}\n` +
        `Rejected: ${rejectedCount}`,
    );
    localStorage.setItem("transactions", JSON.stringify(transactions));
    filterTransactions();

    console.log(newTransactions);
    //console.log(dataRows);
    //console.log(importedData);
    dataRows.forEach((row) => {});
    //console.log(rows);
  };
  reader.readAsText(file);
});

function calculateTotals() {
  const totalIncome = transactions
    .filter((item) => item.transaction === "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpenses = transactions
    .filter((item) => item.transaction === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const currentBalance = totalIncome - totalExpenses;
  // console.log(currentBalance);
  // console.log(income);
  // console.log(expenses);
  // console.log(balance);
  income.textContent = formatter.format(totalIncome);
  expenses.textContent = formatter.format(totalExpenses);
  balance.textContent = formatter.format(currentBalance);
}

function deleteList(index) {
  transactions.splice(index, 1);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  displayTransactions();
}

// Display transactions and calculate dashboard totals
filterTransactions();
calculateTotals();

console.log(transactions[transactions.length - 1]);