/*
  AI Edit Selected — ExcalidrawAutomate script for Obsidian Excalidraw plugin
  ============================================================================
  Sends selected elements from Obsidian to the MCP Canvas Server so Claude
  can analyze them via get_selection.

  Hotkey: Ctrl+Alt+E (customizable in Obsidian Hotkeys settings)
*/

var elements = ea.getViewSelectedElements();

if (!elements || elements.length === 0) {
  new Notice("No element selected. Click on an element first.");
  return;
}

var selectedData = [];
for (var i = 0; i < elements.length; i++) {
  var el = elements[i];
  var boundIds = [];
  if (el.boundElements) {
    for (var j = 0; j < el.boundElements.length; j++) {
      if (el.boundElements[j] && el.boundElements[j].id) {
        boundIds.push(el.boundElements[j].id);
      }
    }
  }
  selectedData.push({
    id: el.id,
    type: el.type,
    x: el.x,
    y: el.y,
    width: el.width || 0,
    height: el.height || 0,
    text: el.text || el.originalText || "",
    fontSize: el.fontSize,
    fontFamily: el.fontFamily,
    strokeColor: el.strokeColor,
    backgroundColor: el.backgroundColor,
    strokeWidth: el.strokeWidth,
    strokeStyle: el.strokeStyle || "solid",
    fillStyle: el.fillStyle || "solid",
    roughness: el.roughness || 0,
    opacity: el.opacity || 100,
    groupIds: el.groupIds || [],
    boundElementIds: boundIds,
    locked: el.locked || false,
  });
}

var filePath = "";
try {
  filePath = ea.targetView.file.path || "";
} catch (e) {
  // fallback: try app.workspace
  try { filePath = app.workspace.getActiveFile()?.path || ""; } catch (e2) {}
}

var payload = JSON.stringify({
  elements: selectedData,
  timestamp: new Date().toISOString(),
  source: "obsidian-ea-script",
  filePath: filePath,
});

fetch("http://127.0.0.1:3000/api/selection/update", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: payload,
})
  .then(function (response) {
    if (response.ok) {
      new Notice(
        "Sent " + selectedData.length + " element(s) to Claude.\nFile: " + filePath
      );
    } else {
      return response.json().then(function (err) {
        new Notice(
          "Server error: " + (err.error || response.status)
        );
      });
    }
  })
  .catch(function (error) {
    new Notice(
      "Cannot reach Canvas Server. Is it running at http://127.0.0.1:3000?"
    );
    console.error("AI Edit Selected error:", error);
  });
