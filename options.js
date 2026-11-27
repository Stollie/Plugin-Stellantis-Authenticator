import { forget, getApproved } from "./approved.js";

const t = (key) => chrome.i18n.getMessage(key);
const $ = (id) => document.getElementById(id);

$("title").textContent = t("optionsTitle");
$("intro").textContent = t("optionsIntro");
$("empty").textContent = t("optionsEmpty");

async function render() {
  const origins = await getApproved();
  $("list").replaceChildren(...origins.map((origin) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = origin;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = t("optionsForget");
    button.addEventListener("click", async () => {
      await forget(origin);
      render();
    });
    item.append(label, button);
    return item;
  }));
  $("empty").hidden = origins.length > 0;
}

render();
