// Annalog website: the menu, and the investor access form. Plain JavaScript, no libraries,
// no cookies, no secrets. The form sends to Fair Raise, which stores requests for Annalog.
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  // ---- The menu (top right) ----
  var button = document.querySelector("[data-menu-button]");
  var menu = document.getElementById("site-menu");
  if (button && menu) {
    var setOpen = function (open) {
      button.setAttribute("aria-expanded", open ? "true" : "false");
      menu.classList.toggle("is-open", open);
    };
    button.addEventListener("click", function () {
      setOpen(button.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        button.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
    });
  }

  // ---- The investor access form ----
  var section = document.querySelector("[data-investor-form]");
  if (!section) return;
  var form = section.querySelector("form");
  var status = section.querySelector("[data-status]");
  var submit = form.querySelector("[data-submit]");
  var reason = form.elements.message;
  var counter = section.querySelector("[data-word-count]");
  var maxWords = parseInt(section.getAttribute("data-max-words"), 10) || 500;
  var endpoint = section.getAttribute("data-endpoint");

  var MESSAGES = {
    202: "Thank you. We’ve received your request and will be in touch.",
    400: "Please check the fields marked above.",
    403: "Requests aren’t open just now. Please try again later.",
    429: "Too many requests have been sent from here. Please try again later.",
    other: "Your request couldn’t be sent just now. Please try again in a few minutes."
  };

  function words(text) {
    var trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  function updateCount() {
    var n = words(reason.value);
    counter.textContent = n + " / " + maxWords + " words";
    counter.classList.toggle("is-over", n > maxWords);
  }

  function grow() {                                     // "Expands as you type"
    reason.style.height = "auto";
    reason.style.height = reason.scrollHeight + 2 + "px";
  }

  if (reason && counter) {
    reason.addEventListener("input", function () { updateCount(); grow(); });
    updateCount();
  }

  function show(text) {
    status.textContent = text;                          // plain text, never HTML
    status.hidden = false;
  }

  function clearErrors() {
    section.querySelectorAll("[data-error-for]").forEach(function (el) {
      el.textContent = "";
      el.hidden = true;
      var field = el.closest(".investor-form__field");
      if (field) field.classList.remove("has-error");
    });
  }

  function markError(name, text) {
    var el = section.querySelector('[data-error-for="' + name + '"]');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    var field = el.closest(".investor-form__field");
    if (field) field.classList.add("has-error");
  }

  function value(name) {
    var field = form.elements[name];
    return field ? field.value : "";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();
    status.hidden = true;
    if (section.getAttribute("data-live") !== "1" || !endpoint) {
      show(MESSAGES[403]);
      return;
    }
    var body = {
      name: value("name"),
      email: value("email"),
      organisation: value("organisation"),
      role: value("role"),
      message: value("message"),
      website: value("website"),                        // the hidden honeypot: people leave it empty
      page_context: section.getAttribute("data-page-context") || "",
      privacy_version: section.getAttribute("data-privacy-version") || ""
    };
    submit.disabled = true;
    show("Sending…");
    fetch(endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",                              // no cookies, ever
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (reply) {
        if (response.status === 202) {
          form.reset();
          updateCount();
          grow();
          show(MESSAGES[202]);
          return;
        }
        if (response.status === 400 && reply.fields) {
          Object.keys(reply.fields).forEach(function (name) { markError(name, reply.fields[name]); });
          var first = section.querySelector(".has-error input, .has-error textarea");
          if (first) first.focus();
        }
        show(MESSAGES[response.status] || MESSAGES.other);
      });
    }).catch(function () {
      show(MESSAGES.other);                             // offline, or this website isn't allowed
    }).then(function () {
      submit.disabled = false;
    });
  });
})();
