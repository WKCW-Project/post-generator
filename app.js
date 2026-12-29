const form = document.querySelector("#postForm");
const preview = document.querySelector("#preview");
const copyButton = document.querySelector("#copyButton");
const resetButton = document.querySelector("#resetButton");
const toast = document.querySelector("#toast");
const postType = document.querySelector("#postType");
const nameLabel = document.querySelector("#nameLabel");
const typePicker = document.querySelector("#typePicker");
const typeTrigger = document.querySelector("#typeTrigger");
const typeLabel = document.querySelector("#typeLabel");
const typePopover = document.querySelector("#typePopover");
const updateDateInput = document.querySelector("#updateDate");
const datePicker = document.querySelector("#datePicker");
const dateTrigger = document.querySelector("#dateTrigger");
const dateLabel = document.querySelector("#dateLabel");
const datePopover = document.querySelector("#datePopover");
const calendarMonth = document.querySelector("#calendarMonth");
const calendarDays = document.querySelector("#calendarDays");
document.querySelector("#copyrightYear").textContent = new Date().getFullYear();

const defaults = Object.fromEntries(
  [...form.elements].filter((element) => element.id).map((element) => [element.id, element.value])
);

function getValue(id) {
  return document.querySelector(`#${id}`).value.trim();
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function toUnicodeStyle(value, uppercaseOffset, lowercaseOffset) {
  return [...value]
    .map((character) => {
      const codePoint = character.codePointAt(0);
      if (codePoint >= 65 && codePoint <= 90) {
        return String.fromCodePoint(uppercaseOffset + codePoint - 65);
      }
      if (codePoint >= 97 && codePoint <= 122) {
        return String.fromCodePoint(lowercaseOffset + codePoint - 97);
      }
      if (uppercaseOffset === 0x1d400 && codePoint >= 48 && codePoint <= 57) {
        return String.fromCodePoint(0x1d7ce + codePoint - 48);
      }
      return character;
    })
    .join("");
}

function toUnicodeBold(value) {
  return toUnicodeStyle(value, 0x1d400, 0x1d41a);
}

function toUnicodeItalic(value) {
  return toUnicodeStyle(value, 0x1d434, 0x1d44e);
}

function linesToList(value) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `• ${line}`);
}

function formatUpdateDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/'${year.slice(-2)}`;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

let visibleMonth = new Date();

function updateDateLabel() {
  const hasDate = Boolean(updateDateInput.value);
  dateLabel.textContent = hasDate ? formatUpdateDate(updateDateInput.value) : "Select a date";
  dateTrigger.classList.toggle("has-date", hasDate);
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  calendarMonth.textContent = visibleMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  calendarDays.replaceChildren();

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = formatLocalDate(new Date());
  const selectedDate = updateDateInput.value;

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(year, month, index - firstWeekday + 1);
    const dateValue = formatLocalDate(date);
    const dayButton = document.createElement("button");
    dayButton.className = "calendar-day";
    dayButton.type = "button";
    dayButton.textContent = String(date.getDate());
    dayButton.setAttribute(
      "aria-label",
      date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    );

    if (date.getMonth() !== month) dayButton.classList.add("outside-month");
    if (dateValue === today) dayButton.classList.add("today");
    if (dateValue === selectedDate) {
      dayButton.classList.add("selected");
      dayButton.setAttribute("aria-pressed", "true");
    } else {
      dayButton.setAttribute("aria-pressed", "false");
    }

    dayButton.addEventListener("click", () => {
      updateDateInput.value = dateValue;
      updateDateInput.dispatchEvent(new Event("input", { bubbles: true }));
      updateDateInput.dispatchEvent(new Event("change", { bubbles: true }));
      updateDateLabel();
      closeDatePicker();
      dateTrigger.focus();
    });
    calendarDays.append(dayButton);
  }
}

function openDatePicker() {
  const selectedDate = updateDateInput.value
    ? new Date(`${updateDateInput.value}T12:00:00`)
    : new Date();
  visibleMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  renderCalendar();
  datePopover.hidden = false;
  dateTrigger.setAttribute("aria-expanded", "true");
}

function closeDatePicker() {
  datePopover.hidden = true;
  dateTrigger.setAttribute("aria-expanded", "false");
}

function toTag(value) {
  return value
    .trim()
    .replace(/^#/, "")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .toLowerCase();
}

function buildTags() {
  const buildName = toTag(getValue("romName"));
  const kindTag = postType.value === "kernel" ? "kernel" : "rom";
  const buildType = toTag(getValue("buildType"));
  const deviceCodename = toTag(getValue("deviceCodename"));
  const androidMatch = getValue("androidVersion").match(/\d+(?:\.\d+)*/);
  const androidTag = androidMatch ? `a${androidMatch[0].replace(/\./g, "")}` : "";

  if (!buildName && !buildType && !androidTag && !deviceCodename) return "";

  return [buildName, kindTag, buildType, androidTag, deviceCodename]
    .map((tag) => (tag ? `#${tag}` : ""))
    .filter(Boolean)
    .join(" ");
}

function updatePostTypeLabel() {
  nameLabel.textContent = postType.value === "kernel" ? "Kernel name" : "ROM name";
  typeLabel.textContent = postType.value === "kernel" ? "Kernel" : "ROM";
  typePopover.querySelectorAll(".type-option").forEach((option) => {
    const isSelected = option.dataset.type === postType.value;
    option.classList.toggle("selected", isSelected);
    option.setAttribute("aria-selected", String(isSelected));
  });
}

function closeTypePicker() {
  typePopover.hidden = true;
  typeTrigger.setAttribute("aria-expanded", "false");
}

function buildPost() {
  const romName = getValue("romName");
  const romVersion = getValue("romVersion");
  const buildType = getValue("buildType");
  const androidVersion = getValue("androidVersion");
  const updateDate = formatUpdateDate(getValue("updateDate"));
  const downloadLink = getValue("downloadLink");
  const supportLink = getValue("supportLink");
  const screenshotLink = getValue("screenshotLink");
  const changelog = getValue("changelog") ? linesToList(getValue("changelog")) : [];
  const notes = getValue("notes") ? linesToList(getValue("notes")) : [];
  const credits = getValue("credits") ? linesToList(getValue("credits")) : [];
  const byUser = getValue("byUser");
  const followChannel = getValue("followChannel");
  const joinChannel = getValue("joinChannel");
  const tags = buildTags();
  document.querySelector("#tags").value = tags;

  const titleParts = [romName, romVersion].filter(Boolean).join(" ");
  const androidLabel = androidVersion ? `Android ${androidVersion}` : "";
  const title = [titleParts, buildType, androidLabel].filter(Boolean).join(" | ");
  const plainBlocks = [];
  const htmlBlocks = [];
  const headerLines = [];
  const headerHtmlLines = [];

  if (tags) {
    headerLines.push(tags);
    headerHtmlLines.push(escapeHtml(tags));
  }

  if (title || updateDate) {
    if (title) {
      headerLines.push(toUnicodeBold(title));
      headerHtmlLines.push(`<strong>${escapeHtml(title)}</strong>`);
    }
    if (updateDate) {
      headerLines.push(`${toUnicodeBold("Updated:")} ${toUnicodeItalic(updateDate)}`);
      headerHtmlLines.push(`<strong>Updated:</strong> <em>${escapeHtml(updateDate)}</em>`);
    }
  }

  if (byUser) {
    headerLines.push(`${toUnicodeBold("By")} ${byUser}`);
    headerHtmlLines.push(`<strong>By</strong> ${escapeHtml(byUser)}`);
  }

  const linkLines = [];
  const linkHtmlLines = [];
  if (downloadLink) {
    linkLines.push(`▪️${toUnicodeBold("Download")}: ${downloadLink}`);
    linkHtmlLines.push(`▪️<a href="${escapeHtml(downloadLink)}">Download</a>`);
  }
  if (supportLink) {
    linkLines.push(`▪️${toUnicodeBold("Support")}: ${supportLink}`);
    linkHtmlLines.push(`▪️<a href="${escapeHtml(supportLink)}">Support</a>`);
  }
  if (screenshotLink) {
    linkLines.push(`▪️${toUnicodeBold("Screenshot")}: ${screenshotLink}`);
    linkHtmlLines.push(`▪️<a href="${escapeHtml(screenshotLink)}">Screenshot</a>`);
  }
  if (headerLines.length) plainBlocks.push(headerLines.join("\n"));
  if (headerHtmlLines.length) htmlBlocks.push(headerHtmlLines.join("<br>"));
  if (linkLines.length) plainBlocks.push(linkLines.join("\n"));
  if (linkHtmlLines.length) htmlBlocks.push(linkHtmlLines.join("<br>"));

  if (changelog.length) {
    plainBlocks.push([toUnicodeBold("Changelog"), ...changelog].join("\n"));
    htmlBlocks.push(["<strong>Changelog</strong>", ...changelog.map((line) => escapeHtml(line))].join("<br>"));
  }
  if (notes.length) {
    plainBlocks.push([toUnicodeBold("Notes"), ...notes].join("\n"));
    htmlBlocks.push(["<strong>Notes</strong>", ...notes.map((line) => escapeHtml(line))].join("<br>"));
  }
  if (credits.length) {
    plainBlocks.push([toUnicodeBold("Credits"), ...credits].join("\n"));
    htmlBlocks.push(["<strong>Credits</strong>", ...credits.map((line) => escapeHtml(line))].join("<br>"));
  }

  const footerLines = [];
  const footerHtmlLines = [];
  if (followChannel) {
    footerLines.push(`Follow ${followChannel}`);
    footerHtmlLines.push(`Follow ${escapeHtml(followChannel)}`);
  }
  if (joinChannel) {
    footerLines.push(`Join ${joinChannel}`);
    footerHtmlLines.push(`Join ${escapeHtml(joinChannel)}`);
  }
  if (footerLines.length) {
    plainBlocks.push(footerLines.join("\n"));
    htmlBlocks.push(footerHtmlLines.join("<br>"));
  }

  const plain = plainBlocks.join("\n\n");

  const html = htmlBlocks.join("<br><br>");

  preview.innerHTML = html || `
    <div class="preview-ghost" aria-hidden="true">
      <span>#rom-name #rom #unofficial #a17 #codename</span><br>
      <strong>ROM name 1.0 | Unofficial | Android 17</strong><br>
      <strong>Updated:</strong> <em>dd/mm/yy</em><br>
      <strong>By</strong> @username<br><br>
      ▪️Download<br>
      ▪️Support<br><br>
      <strong>Changelog</strong><br>
      • Changelog item<br><br>
      Follow @channel<br>
      Join @group
    </div>`;
  return plain;
}

form.addEventListener("input", buildPost);
typeTrigger.addEventListener("click", () => {
  const isOpening = typePopover.hidden;
  typePopover.hidden = !isOpening;
  typeTrigger.setAttribute("aria-expanded", String(isOpening));
});
typePopover.querySelectorAll(".type-option").forEach((option) => {
  option.addEventListener("click", () => {
    postType.value = option.dataset.type;
    updatePostTypeLabel();
    closeTypePicker();
    buildPost();
    typeTrigger.focus();
  });
});

resetButton.addEventListener("click", () => {
  Object.entries(defaults).forEach(([id, value]) => {
    document.querySelector(`#${id}`).value = value;
  });
  updatePostTypeLabel();
  updateDateLabel();
  closeTypePicker();
  closeDatePicker();
  buildPost();
});

dateTrigger.addEventListener("click", () => {
  if (datePopover.hidden) openDatePicker();
  else closeDatePicker();
});
document.querySelector("#previousMonth").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});
document.querySelector("#nextMonth").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});
document.querySelector("#clearDate").addEventListener("click", () => {
  updateDateInput.value = "";
  updateDateInput.dispatchEvent(new Event("input", { bubbles: true }));
  updateDateLabel();
  closeDatePicker();
  dateTrigger.focus();
});
document.addEventListener("pointerdown", (event) => {
  if (!datePicker.contains(event.target)) closeDatePicker();
  if (!typePicker.contains(event.target)) closeTypePicker();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !datePopover.hidden) {
    closeDatePicker();
    dateTrigger.focus();
  }
  if (event.key === "Escape" && !typePopover.hidden) {
    closeTypePicker();
    typeTrigger.focus();
  }
});

copyButton.addEventListener("click", async () => {
  const plain = buildPost();
  if (!plain) {
    showToast("Fill in the post details first");
    return;
  }
  const html = preview.innerHTML;

  try {
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([plain], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" })
        })
      ]);
    } else {
      await navigator.clipboard.writeText(plain);
    }
    showToast("Post copied");
  } catch {
    showToast("Copy failed");
  }
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 1800);
}

updatePostTypeLabel();
updateDateLabel();
buildPost();
