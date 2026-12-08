const apiUrl = "/api/check-interaction";

function activateButtons() {
  // Find the search form
  const searchForm = document.getElementById("drug-search-form");

  // Listen for when the user submits the form
  searchForm.addEventListener("submit", function (event) {
    // Get the values entered by the user
    const firstDrug = document.getElementById("drug1-input").value;
    const secondDrug = document.getElementById("drug2-input").value;

    // Check whether both drug names have been entered
    if (!validateDrugNames(firstDrug, secondDrug)) {
      // Prevent the form from submitting
      event.preventDefault();

      alert("Please enter both medication names.");
      return;
    }

    // Save both drug names in sessionStorage
    saveDrugNames(firstDrug, secondDrug);
  });
}

// Function 1: Check whether both drug names are entered
export function validateDrugNames(drug1, drug2) {
  return drug1.trim() !== "" && drug2.trim() !== "";
}

// Function 2: Save drug names
export function saveDrugNames(drug1, drug2) {
  sessionStorage.setItem("drug1", drug1.trim());
  sessionStorage.setItem("drug2", drug2.trim());
}

// Function 3: Retrieve drug names
export function getDrugNames() {
  return {
    drug1: sessionStorage.getItem("drug1"),
    drug2: sessionStorage.getItem("drug2"),
  };
}

async function displayResult() {
  // Retrieve the drug names from sessionStorage
  const drugs = getDrugNames();

  const firstDrug = drugs.drug1;
  const secondDrug = drugs.drug2;

  // Find the HTML elements
  const firstDrugElement = document.getElementById("drug1-name");
  const secondDrugElement = document.getElementById("drug2-name");
  const outputDiv = document.getElementById("interaction-details");
  const statusElement = document.getElementById("interaction-status");

  // Display the drug names
  firstDrugElement.textContent = `Drug 1: ${firstDrug || ""}`;
  secondDrugElement.textContent = `Drug 2: ${secondDrug || ""}`;

  // Check whether both drug names exist
  if (!firstDrug || !secondDrug) {
    statusElement.textContent = "Please select two medications.";
    return;
  }

  // Clear previous results
  outputDiv.innerHTML = "";

  try {
    // Send both drug names to the server
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        drug1: firstDrug,
        drug2: secondDrug,
      }),
    });

    // Check whether the server responded successfully
    if (!response.ok) {
      throw new Error("Unable to retrieve medication information.");
    }

    // Retrieve the server response
    const outputText = await response.json();

    // Display Drug 1 evidence
    outputText.evidence1.forEach(function (item) {
      const paragraph = document.createElement("p");
      paragraph.textContent = `[${item.section}] ${item.text}`;
      outputDiv.appendChild(paragraph);
    });

    // Display Drug 2 evidence
    outputText.evidence2.forEach(function (item) {
      const paragraph = document.createElement("p");
      paragraph.textContent = `[${item.section}] ${item.text}`;
      outputDiv.appendChild(paragraph);
    });

    statusElement.textContent = "Medication label search completed.";
  } catch (error) {
    console.error("Error:", error);
    statusElement.textContent = "Unable to retrieve medication information.";
  }
}

// Run browser code only when a browser environment exists
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    // Check whether the search form exists
    if (document.getElementById("drug-search-form")) {
      activateButtons();
    }

    // Check whether the results page exists
    if (document.getElementById("interaction-details")) {
      displayResult();
    }
  });
}
