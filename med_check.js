function activateButtons() {
  const searchForm = document.getElementById("drug-search-form");

  searchForm.addEventListener("submit", function () {
    const firstDrug = document.getElementById("drug1-input").value;
    const secondDrug = document.getElementById("drug2-input").value;

    // Save the drug names
    sessionStorage.setItem("drug1", firstDrug);
    sessionStorage.setItem("drug2", secondDrug);
  });
}

async function displayResult() {
  // Retrieve the drug names from sessionStorage
  const firstDrug = sessionStorage.getItem("drug1");
  const secondDrug = sessionStorage.getItem("drug2");

  // Find the HTML elements
  const firstDrugElement = document.getElementById("drug1-name");
  const secondDrugElement = document.getElementById("drug2-name");
  const outputDiv = document.getElementById("interaction-details");
  const statusElement = document.getElementById("interaction-status");

  // Display the drug names
  firstDrugElement.textContent = `Drug 1: ${firstDrug}`;
  secondDrugElement.textContent = `Drug 2: ${secondDrug}`;

  // Retrieve the API results
  const outputText = await StartChecking(firstDrug, secondDrug);

  if (!outputText) {
    statusElement.textContent = "Unable to retrieve medication information.";
    return;
  }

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
}

// Run when the results page loads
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

// Retrieve a drug's official label from the openFDA API
async function getDrugLabel(drugName) {
  try {
    const search = `openfda.generic_name:"${drugName.toUpperCase()}"`;
    const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(search)}&limit=1`;

    const response = await fetch(url);

    // Check whether the API request was successful
    if (!response.ok) {
      console.log(`FDA API error for ${drugName}: ${response.status}`);
      return null;
    }

    const content = await response.json();

    // Check whether the API returned a drug label
    if (!content.results || content.results.length === 0) {
      console.log(`No label found for ${drugName}`);
      return null;
    }

    return content.results[0];
  } catch (error) {
    console.error(`Failed to fetch ${drugName}:`, error.message);
    return null;
  }
}

// Extract sentences that directly mention the other drug
function extractPairEvidence(label, otherDrug) {
  if (!label || !otherDrug) {
    return [];
  }

  // Search these three sections of the FDA label
  const sections = ["drug_interactions", "warnings", "adverse_reactions"];

  const evidence = [];
  const seenSentences = new Set();

  sections.forEach(function (sectionName) {
    // Skip sections that do not exist
    if (!label[sectionName]) {
      return;
    }

    // Combine the text and divide it into sentences
    const text = label[sectionName].join(" ");
    const sentences = text.split(/(?<=[.!?])\s+/);

    sentences.forEach(function (sentence) {
      // Check for the other drug's name (case-insensitive)
      if (sentence.toLowerCase().includes(otherDrug.toLowerCase())) {
        const cleanedSentence = sentence.trim();
        const uniqueKey = sectionName + cleanedSentence;

        // Prevent duplicate evidence from being added
        if (!seenSentences.has(uniqueKey)) {
          evidence.push({
            section: sectionName,
            text: cleanedSentence,
            evidenceType: "Direct drug mention",
          });

          seenSentences.add(uniqueKey);
        }
      }
    });
  });

  return evidence;
}

// TEST: Check Warfarin and Ibuprofen
async function StartChecking(drug1, drug2) {
  // Retrieve both drug labels
  const label1 = await getDrugLabel(drug1);
  const label2 = await getDrugLabel(drug2);

  // Stop if either label could not be retrieved
  if (!label1 || !label2) {
    console.log("Could not retrieve both drug labels.");
    return;
  }

  // Search each label for a direct mention of the other drug
  const evidence1 = extractPairEvidence(label1, drug2);
  const evidence2 = extractPairEvidence(label2, drug1);

  return {
    drug1: drug1,
    drug2: drug2,
    evidence1: evidence1,
    evidence2: evidence2,
  };
}
