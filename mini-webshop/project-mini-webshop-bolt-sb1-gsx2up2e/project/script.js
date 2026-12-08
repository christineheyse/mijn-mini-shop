"use strict";

const PRODUCTEN = {
  aardbei: {
    naam: "Aardbei",
    prijs: 6.5,
    afbeelding: "uploads/aardbei.webp",
  },
  peer: {
    naam: "Peer",
    prijs: 6,
    afbeelding: "uploads/peer.jpg",
  },
  kiwi: {
    naam: "Kiwi",
    prijs: 6.5,
    afbeelding: "uploads/kiwi.jpg",
  },
  pompoen: {
    naam: "Pompoen",
    prijs: 5.5,
    afbeelding: "uploads/pompoen.jpg",
  },
};

const OPHAALUREN = [
  "09:00", "10:00", "11:00", "12:00", "13:00", "14:00",
  "15:00", "16:00", "17:00", "18:00", "19:00",
];

const SLEUTEL_BESTELLINGEN = "confituur_bestellingen";
const SLEUTEL_MAND = "confituur_winkelmand";
const MAX_AANTAL = 99;

function laadJson(sleutel, standaard) {
  try {
    const ruw = localStorage.getItem(sleutel);
    return ruw ? JSON.parse(ruw) : standaard;
  } catch {
    return standaard;
  }
}

function laadBestellingen() {
  const lijst = laadJson(SLEUTEL_BESTELLINGEN, []);
  return Array.isArray(lijst) ? lijst : [];
}

function slaBestellingenOp(lijst) {
  localStorage.setItem(SLEUTEL_BESTELLINGEN, JSON.stringify(lijst));
}

function laadMand() {
  const lijst = laadJson(SLEUTEL_MAND, []);
  if (!Array.isArray(lijst)) return [];
  return lijst
    .filter((item) => item && Object.prototype.hasOwnProperty.call(PRODUCTEN, item.product))
    .map((item) => ({
      product: item.product,
      aantal: Math.min(MAX_AANTAL, Math.max(1, Math.floor(Number(item.aantal) || 1))),
    }));
}

function slaMandOp(lijst) {
  localStorage.setItem(SLEUTEL_MAND, JSON.stringify(lijst));
}

function formatPrijs(waarde) {
  return waarde.toLocaleString("nl-BE", { style: "currency", currency: "EUR" });
}

function formatDatum(isoDatum) {
  const datum = new Date(isoDatum + "T00:00:00");
  if (Number.isNaN(datum.getTime())) return isoDatum;
  return datum.toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isovandaag() {
  const nu = new Date();
  const maand = String(nu.getMonth() + 1).padStart(2, "0");
  const dag = String(nu.getDate()).padStart(2, "0");
  return nu.getFullYear() + "-" + maand + "-" + dag;
}

function totaalPotten(mand) {
  return mand.reduce((totaal, item) => totaal + item.aantal, 0);
}

function totaalMand(mand) {
  return mand.reduce((totaal, item) => totaal + PRODUCTEN[item.product].prijs * item.aantal, 0);
}

function updateNavTeller() {
  const teller = document.getElementById("nav-teller");
  if (teller) teller.textContent = String(laadBestellingen().length);
}

function updateMandTeller() {
  const teller = document.getElementById("mand-teller");
  if (teller) teller.textContent = String(totaalPotten(laadMand()));
}

function vulOphaaluren(select) {
  for (const uur of OPHAALUREN) {
    const optie = document.createElement("option");
    optie.value = uur;
    optie.textContent = uur;
    select.appendChild(optie);
  }
}

function voegAanMand(product, aantal) {
  if (!Object.prototype.hasOwnProperty.call(PRODUCTEN, product)) return;
  const hoeveelheid = Math.min(MAX_AANTAL, Math.max(1, Math.floor(Number(aantal) || 1)));
  const mand = laadMand();
  const bestaand = mand.find((item) => item.product === product);
  if (bestaand) {
    bestaand.aantal = Math.min(MAX_AANTAL, bestaand.aantal + hoeveelheid);
  } else {
    mand.push({ product, aantal: hoeveelheid });
  }
  slaMandOp(mand);
  updateMandTeller();
}

function toonToegevoegd(knop) {
  const origineleTekst = knop.textContent;
  knop.textContent = "Toegevoegd";
  knop.classList.add("toegevoegd");
  window.setTimeout(() => {
    knop.textContent = origineleTekst;
    knop.classList.remove("toegevoegd");
  }, 1400);
}

function initHomepagina() {
  for (const knop of document.querySelectorAll(".mand-knop")) {
    knop.addEventListener("click", () => {
      const product = knop.dataset.product;
      const kaart = knop.closest(".product-kaart");
      const invoer = kaart ? kaart.querySelector(".kaart-aantal") : null;
      voegAanMand(product, invoer ? invoer.value : 1);
      toonToegevoegd(knop);
    });
  }

  for (const invoer of document.querySelectorAll(".kaart-aantal")) {
    invoer.addEventListener("change", () => {
      const waarde = Math.min(MAX_AANTAL, Math.max(1, Math.floor(Number(invoer.value) || 1)));
      invoer.value = String(waarde);
    });
  }
}

function initBestelpagina() {
  const keuze = new URLSearchParams(window.location.search).get("product");
  if (keuze && Object.prototype.hasOwnProperty.call(PRODUCTEN, keuze)) {
    voegAanMand(keuze, 1);
  }

  const layout = document.getElementById("checkout-layout");
  const leegMelding = document.getElementById("mand-leeg");
  const regelsContainer = document.getElementById("mand-regels");
  const mandTotaal = document.getElementById("mand-totaal");
  const mandEenheid = document.getElementById("mand-eenheid");
  const form = document.getElementById("bestelformulier");
  const naamInput = document.getElementById("naam");
  const emailInput = document.getElementById("email");
  const datumInput = document.getElementById("datum");
  const uurSelect = document.getElementById("uur");
  const totaalRegel = document.getElementById("totaal");
  const samenvatting = document.getElementById("fout-overzicht");
  const vandaag = isovandaag();

  datumInput.min = vandaag;
  vulOphaaluren(uurSelect);

  function wijzigMand(product, actie, waarde) {
    let mand = laadMand();
    const item = mand.find((mandItem) => mandItem.product === product);
    if (!item) return;

    if (actie === "verwijder") {
      mand = mand.filter((mandItem) => mandItem.product !== product);
    } else if (actie === "min") {
      item.aantal = Math.max(1, item.aantal - 1);
    } else if (actie === "plus") {
      item.aantal = Math.min(MAX_AANTAL, item.aantal + 1);
    } else if (actie === "invoer") {
      item.aantal = Math.min(MAX_AANTAL, Math.max(1, Math.floor(Number(waarde) || 1)));
    }

    slaMandOp(mand);
    renderMand();
  }

  function maakMandRegel(item) {
    const product = PRODUCTEN[item.product];
    const regel = document.createElement("article");
    regel.className = "mand-regel";

    const afbeelding = document.createElement("img");
    afbeelding.src = product.afbeelding;
    afbeelding.alt = product.naam;
    regel.appendChild(afbeelding);

    const info = document.createElement("div");
    info.className = "mand-regel-info";
    const titel = document.createElement("h3");
    titel.textContent = product.naam;
    const prijs = document.createElement("p");
    prijs.textContent = formatPrijs(product.prijs) + " per pot";
    info.appendChild(titel);
    info.appendChild(prijs);
    regel.appendChild(info);

    const bediening = document.createElement("div");
    bediening.className = "hoeveelheid-bediening";
    const minKnop = document.createElement("button");
    minKnop.type = "button";
    minKnop.textContent = "−";
    minKnop.setAttribute("aria-label", "Verminder aantal " + product.naam);
    minKnop.dataset.mandActie = "min";
    minKnop.dataset.product = item.product;
    const invoer = document.createElement("input");
    invoer.type = "number";
    invoer.min = "1";
    invoer.max = String(MAX_AANTAL);
    invoer.value = String(item.aantal);
    invoer.setAttribute("aria-label", "Aantal " + product.naam);
    invoer.dataset.mandActie = "invoer";
    invoer.dataset.product = item.product;
    const plusKnop = document.createElement("button");
    plusKnop.type = "button";
    plusKnop.textContent = "+";
    plusKnop.setAttribute("aria-label", "Verhoog aantal " + product.naam);
    plusKnop.dataset.mandActie = "plus";
    plusKnop.dataset.product = item.product;
    bediening.appendChild(minKnop);
    bediening.appendChild(invoer);
    bediening.appendChild(plusKnop);
    regel.appendChild(bediening);

    const regelTotaal = document.createElement("strong");
    regelTotaal.className = "mand-regel-totaal";
    regelTotaal.textContent = formatPrijs(product.prijs * item.aantal);
    regel.appendChild(regelTotaal);

    const verwijder = document.createElement("button");
    verwijder.type = "button";
    verwijder.className = "mand-verwijder";
    verwijder.textContent = "Verwijder";
    verwijder.dataset.mandActie = "verwijder";
    verwijder.dataset.product = item.product;
    regel.appendChild(verwijder);
    return regel;
  }

  function renderMand() {
    const mand = laadMand();
    const aantal = totaalPotten(mand);
    const bedrag = totaalMand(mand);
    const isLeeg = mand.length === 0;
    layout.hidden = isLeeg;
    leegMelding.hidden = !isLeeg;
    regelsContainer.textContent = "";
    mandTotaal.textContent = formatPrijs(bedrag);
    totaalRegel.textContent = isLeeg ? "" : "Totaal: " + formatPrijs(bedrag);
    mandEenheid.textContent = aantal + " pot" + (aantal === 1 ? "" : "ten");
    for (const item of mand) regelsContainer.appendChild(maakMandRegel(item));
    updateMandTeller();
  }

  regelsContainer.addEventListener("click", (event) => {
    const doel = event.target.closest("[data-mand-actie]");
    if (!doel) return;
    wijzigMand(doel.dataset.product, doel.dataset.mandActie, doel.value);
  });

  regelsContainer.addEventListener("change", (event) => {
    const doel = event.target.closest("[data-mand-actie]");
    if (!doel || doel.dataset.mandActie !== "invoer") return;
    wijzigMand(doel.dataset.product, "invoer", doel.value);
  });

  const regels = [
    {
      veld: naamInput,
      foutId: "fout-naam",
      geldig: (waarde) => waarde.trim().length >= 2,
      boodschap: "Vul je volledige naam in (minstens 2 tekens).",
    },
    {
      veld: emailInput,
      foutId: "fout-email",
      geldig: (waarde) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(waarde.trim()),
      boodschap: "Vul een geldig e-mailadres in, bijvoorbeeld naam@voorbeeld.be.",
    },
    {
      veld: datumInput,
      foutId: "fout-datum",
      geldig: (waarde) => waarde !== "" && waarde >= vandaag,
      boodschap: "Kies een ophaaldatum die niet in het verleden ligt.",
    },
    {
      veld: uurSelect,
      foutId: "fout-uur",
      geldig: (waarde) => OPHAALUREN.includes(waarde),
      boodschap: "Kies een ophaaluur tussen 09:00 en 19:00.",
    },
  ];

  function toonFout(regel) {
    const melding = document.getElementById(regel.foutId);
    regel.veld.classList.add("ongeldig");
    if (melding) {
      melding.textContent = regel.boodschap;
      melding.hidden = false;
    }
  }

  function wisFout(regel) {
    const melding = document.getElementById(regel.foutId);
    regel.veld.classList.remove("ongeldig");
    if (melding) {
      melding.textContent = "";
      melding.hidden = true;
    }
  }

  for (const regel of regels) {
    regel.veld.addEventListener("input", () => wisFout(regel));
    regel.veld.addEventListener("change", () => wisFout(regel));
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const mand = laadMand();
    if (mand.length === 0) {
      renderMand();
      return;
    }

    const fouten = [];
    let eersteOngeldig = null;
    for (const regel of regels) {
      if (!regel.geldig(regel.veld.value)) {
        toonFout(regel);
        fouten.push(regel.boodschap);
        if (!eersteOngeldig) eersteOngeldig = regel.veld;
      } else {
        wisFout(regel);
      }
    }

    if (fouten.length > 0) {
      samenvatting.textContent = "";
      const kop = document.createElement("strong");
      kop.textContent = "Je bestelling kon niet worden geplaatst. Vul nog deze " + (fouten.length === 1 ? "fout" : fouten.length + " fouten") + " in:";
      samenvatting.appendChild(kop);
      const lijst = document.createElement("ul");
      for (const boodschap of fouten) {
        const punt = document.createElement("li");
        punt.textContent = boodschap;
        lijst.appendChild(punt);
      }
      samenvatting.appendChild(lijst);
      samenvatting.hidden = false;
      samenvatting.scrollIntoView({ behavior: "smooth", block: "start" });
      if (eersteOngeldig) eersteOngeldig.focus();
      return;
    }

    const bestelling = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      items: mand,
      aantal: totaalPotten(mand),
      totaal: totaalMand(mand),
      naam: naamInput.value.trim(),
      email: emailInput.value.trim(),
      datum: datumInput.value,
      uur: uurSelect.value,
    };
    const bestellingen = laadBestellingen();
    bestellingen.push(bestelling);
    slaBestellingenOp(bestellingen);
    slaMandOp([]);
    window.location.href = "overzicht.html?nieuw=1";
  });

  renderMand();
}

function bestelItems(bestelling) {
  if (Array.isArray(bestelling.items)) return bestelling.items;
  if (bestelling.product && PRODUCTEN[bestelling.product]) {
    return [{ product: bestelling.product, aantal: bestelling.aantal || 1 }];
  }
  return [];
}

function initOverzichtspagina() {
  const container = document.getElementById("bestellingen");
  const leegMelding = document.getElementById("leeg");
  const bevestiging = document.getElementById("bevestiging");

  if (new URLSearchParams(window.location.search).get("nieuw") === "1") {
    bevestiging.hidden = false;
  }

  function maakDetail(label, waarde) {
    const regel = document.createElement("p");
    regel.className = "bestelling-detail";
    const vet = document.createElement("strong");
    vet.textContent = label + ": ";
    regel.appendChild(vet);
    regel.appendChild(document.createTextNode(waarde));
    return regel;
  }

  function maakKaart(bestelling) {
    const items = bestelItems(bestelling);
    const kaart = document.createElement("article");
    kaart.className = "bestelling";
    const info = document.createElement("div");
    info.className = "bestelling-info";

    const titel = document.createElement("h3");
    titel.textContent = items.map((item) => PRODUCTEN[item.product]?.naam || item.product).join(" + ");
    const badge = document.createElement("span");
    badge.className = "aantal-label";
    const aantal = items.reduce((totaal, item) => totaal + Number(item.aantal || 0), 0);
    badge.textContent = aantal + " pot" + (aantal === 1 ? "" : "ten");
    titel.appendChild(badge);
    info.appendChild(titel);

    const itemLijst = document.createElement("div");
    itemLijst.className = "bestelling-items";
    for (const item of items) {
      const itemRegel = document.createElement("span");
      itemRegel.textContent = item.aantal + " × " + (PRODUCTEN[item.product]?.naam || item.product);
      itemLijst.appendChild(itemRegel);
    }
    info.appendChild(itemLijst);
    info.appendChild(maakDetail("Besteller", bestelling.naam));
    info.appendChild(maakDetail("E-mail", bestelling.email));
    info.appendChild(maakDetail("Ophaling", formatDatum(bestelling.datum) + " om " + bestelling.uur + " uur"));

    const totaal = typeof bestelling.totaal === "number" ? bestelling.totaal : items.reduce((som, item) => som + PRODUCTEN[item.product].prijs * item.aantal, 0);
    const subtotaal = document.createElement("p");
    subtotaal.className = "bestelling-subtotaal";
    subtotaal.textContent = "Totaal: " + formatPrijs(totaal);
    info.appendChild(subtotaal);

    const knop = document.createElement("button");
    knop.type = "button";
    knop.className = "knop knop-verwijder";
    knop.textContent = "Verwijderen";
    knop.addEventListener("click", () => {
      const resterend = laadBestellingen().filter((item) => item.id !== bestelling.id);
      slaBestellingenOp(resterend);
      render();
    });

    kaart.appendChild(info);
    kaart.appendChild(knop);
    return kaart;
  }

  function render() {
    const bestellingen = laadBestellingen();
    container.textContent = "";
    leegMelding.hidden = bestellingen.length > 0;
    for (const bestelling of bestellingen) container.appendChild(maakKaart(bestelling));
    updateNavTeller();
    updateMandTeller();
  }

  render();
}

document.addEventListener("DOMContentLoaded", () => {
  updateNavTeller();
  updateMandTeller();
  window.addEventListener("storage", () => {
    updateNavTeller();
    updateMandTeller();
  });

  const pagina = document.body.dataset.pagina;
  if (pagina === "home") initHomepagina();
  if (pagina === "bestellen") initBestelpagina();
  if (pagina === "overzicht") initOverzichtspagina();
});
