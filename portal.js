"use strict";

const cityList = document.querySelector("#city-list");
const cityPanel = document.querySelector("#city-panel");
const cityTabs = [...document.querySelectorAll(".place-tabs [role=tab]")];
const locations = {
  "city-izhevsk": [...cityList.children].map(item => item.textContent),
  "city-sarapul": ["Сарапульский многопрофильный колледж"],
  "city-mozhga": ["Можгинский агропромышленный колледж им. Г. Г. Оревкова","Можгинский педагогический колледж"],
  "city-uva": ["Увинский профессиональный колледж"],
  "city-igra": ["Игринский политехнический техникум"],
};

function chooseCity(tab) {
  const places = locations[tab.id];
  if (!places || tab.getAttribute("aria-selected") === "true") return;
  for (const candidate of cityTabs) {
    candidate.setAttribute("aria-selected", String(tab === candidate));
    candidate.tabIndex = tab === candidate ? 0 : -1;
  }
  cityPanel.setAttribute("aria-labelledby", tab.id);
  cityList.replaceChildren(...places.map(place => {
    const item = document.createElement("li");
    item.textContent = place;
    return item;
  }));
}

for (const tab of cityTabs) {
  tab.addEventListener("click", () => chooseCity(tab));
  tab.addEventListener("keydown", event => {
    const index = cityTabs.indexOf(tab);
    const next = {
      ArrowLeft: (index + cityTabs.length - 1) % cityTabs.length,
      ArrowRight: (index + 1) % cityTabs.length,
      Home: 0,
      End: cityTabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    chooseCity(cityTabs[next]);
    cityTabs[next].focus();
  });
}
