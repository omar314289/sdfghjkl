console.log("Content script injected into Google Maps");

// Example interaction
const badge = document.createElement("div");
badge.style.position = "fixed";
badge.style.top = "10px";
badge.style.right = "10px";
badge.style.padding = "10px";
badge.style.backgroundColor = "white";
badge.style.border = "2px solid red";
badge.style.zIndex = "9999";
badge.textContent = "Extension Active";
document.body.appendChild(badge);
