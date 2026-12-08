const express = require("express");
const path = require("path");

// Create the Express application
const app = express();

// Define the port
const PORT = 8080;

// Middleware
app.use(express.json());

// Serve frontend files from the public folder
app.use(express.static(path.join(__dirname, "public")));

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
      // Check for the other drug's name
      if (sentence.toLowerCase().includes(otherDrug.toLowerCase())) {
        const cleanedSentence = sentence.trim();
        const uniqueKey = sectionName + cleanedSentence;

        // Prevent duplicate evidence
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

// Check two medications
async function StartChecking(drug1, drug2) {
  // Retrieve both drug labels
  const label1 = await getDrugLabel(drug1);
  const label2 = await getDrugLabel(drug2);

  // Stop if either label could not be retrieved
  if (!label1 || !label2) {
    console.log("Could not retrieve both drug labels.");
    return null;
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

// API endpoint: Receive medication names from the client
app.post("/api/check-interaction", async function (req, res) {
  const drug1 = req.body.drug1;
  const drug2 = req.body.drug2;

  // Check whether both medications were provided
  if (
    typeof drug1 !== "string" ||
    typeof drug2 !== "string" ||
    !drug1.trim() ||
    !drug2.trim()
  ) {
    return res.status(400).json({
      error: "Please provide two medication names.",
    });
  }

  try {
    // Process the two medications
    const result = await StartChecking(drug1.trim(), drug2.trim());

    if (!result) {
      return res.status(404).json({
        error: "Could not retrieve both medication labels.",
      });
    }

    // Send the results back to the client
    res.json(result);
  } catch (error) {
    console.error("Server error:", error);

    res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
});

// Start the server
app.listen(PORT, function () {
  console.log(`Server running at http://localhost:${PORT}`);
});
