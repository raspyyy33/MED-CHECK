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
async function StartChecking() {
  const drug1 = "warfarin";
  const drug2 = "ibuprofen";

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

  // Display the results
  console.log("\n==================================");
  console.log("          MED-CHECK REPORT");
  console.log("==================================");

  console.log(`\nDrugs: ${drug1} + ${drug2}`);

  console.log("\nWARFARIN LABEL EVIDENCE:");
  console.log(evidence1.length > 0 ? evidence1 : "No direct mentions found.");

  console.log("\nIBUPROFEN LABEL EVIDENCE:");
  console.log(evidence2.length > 0 ? evidence2 : "No direct mentions found.");

  console.log("\n==================================");
}

// Run the test
test();
