const themeToggle = document.querySelector(".theme-toggle");
const root = document.documentElement;

function setTheme(theme) {
    root.dataset.theme = theme;
    const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
    try { localStorage.setItem("theme", theme); } catch {}
}

setTheme(root.dataset.theme || "dark");
themeToggle.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

const pages = document.querySelectorAll(".page");
const homeTab = document.getElementById("home-tab");
const modsTab = document.getElementById("mods-tab");
const menu = document.querySelector(".mods-nav");
const menuButton = menu.querySelector(".menu-button");
const gameTabs = menu.querySelectorAll(".game-tabs a");
let closeTimer;

function showMenu(open) {
    clearTimeout(closeTimer);
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", open);
}

function current(link, active) {
    active ? link.setAttribute("aria-current", "page") : link.removeAttribute("aria-current");
}

function showPage() {
    const requested = location.hash.slice(1);
    const active = [...pages].find(page => page.id === requested) || pages[0];
    pages.forEach(page => page.hidden = page !== active);
    current(homeTab, active.id === "home");
    current(modsTab, active.id !== "home");
    gameTabs.forEach(link => current(link, link.hash === "#" + active.id));
    document.title = active.id === "home" ? "samllea1" : active.querySelector("h1").textContent + " | samllea1";
    showMenu(false);
    window.scrollTo(0, 0);
}

menu.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") showMenu(true); });
menu.addEventListener("pointerleave", event => { if (event.pointerType === "mouse" && !menu.querySelector(".game-tabs").contains(document.activeElement)) closeTimer = setTimeout(() => showMenu(false), 70); });
menuButton.addEventListener("click", () => showMenu(!menu.classList.contains("open")));
menu.addEventListener("focusout", event => { if (!menu.contains(event.relatedTarget)) showMenu(false); });
menu.addEventListener("keydown", event => { if (event.key === "Escape") { showMenu(false); menuButton.focus(); } });
document.addEventListener("click", event => { if (!menu.contains(event.target)) showMenu(false); });
gameTabs.forEach(link => link.addEventListener("click", () => showMenu(false)));
modsTab.addEventListener("click", () => showMenu(false));
window.addEventListener("hashchange", showPage);

showPage();

const age = document.getElementById("age");
const birthdayDate = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Melbourne", year: "numeric", month: "numeric", day: "numeric" });

function getAge(date = new Date()) {
    const { year, month, day } = Object.fromEntries(birthdayDate.formatToParts(date).map(part => [part.type, Number(part.value)]));
    return year - 2009 - (month < 4 || (month === 4 && day < 7) ? 1 : 0);
}

function updateAge() { age.textContent = getAge(); }

updateAge();
setInterval(updateAge, 1000);
document.addEventListener("visibilitychange", updateAge);
