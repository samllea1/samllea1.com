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

const menu = document.querySelector(".mods-nav");
const menuButton = menu.querySelector(".menu-button");
const gameTabs = menu.querySelectorAll(".game-tabs a");
let closeTimer;

function showMenu(open) {
    clearTimeout(closeTimer);
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", open);
}

menu.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") showMenu(true); });
menu.addEventListener("pointerleave", event => { if (event.pointerType === "mouse" && !menu.querySelector(".game-tabs").contains(document.activeElement)) closeTimer = setTimeout(() => showMenu(false), 70); });
menuButton.addEventListener("click", () => showMenu(!menu.classList.contains("open")));
menu.addEventListener("focusout", event => { if (!menu.contains(event.relatedTarget)) showMenu(false); });
menu.addEventListener("keydown", event => { if (event.key === "Escape") { showMenu(false); menuButton.focus(); } });
document.addEventListener("click", event => { if (!menu.contains(event.target)) showMenu(false); });
gameTabs.forEach(link => link.addEventListener("click", () => showMenu(false)));
document.getElementById("mods-tab").addEventListener("click", () => showMenu(false));
window.addEventListener("pageshow", () => {
    try { setTheme(localStorage.getItem("theme") || "dark"); } catch {}
});

if (location.protocol === "file:") document.querySelectorAll('a[href$="/"]:not([href^="https:"])').forEach(link => link.href += "index.html");

const age = document.getElementById("age");
const birthdayDate = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Melbourne", year: "numeric", month: "numeric", day: "numeric" });

function getAge(date = new Date()) {
    const { year, month, day } = Object.fromEntries(birthdayDate.formatToParts(date).map(part => [part.type, Number(part.value)]));
    return year - 2009 - (month < 4 || (month === 4 && day < 7) ? 1 : 0);
}

function updateAge() { age.textContent = getAge(); }

if (age) {
    updateAge();
    setInterval(updateAge, 1000);
    document.addEventListener("visibilitychange", updateAge);
}
