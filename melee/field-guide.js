// Reserve space above the game only for visits from Field Guide.
if (new URLSearchParams(location.search).get("from") === "field-guide") {
  document.querySelector("#field-guide-return").hidden = false;
  document.body.classList.add("from-field-guide");
}
