(function () {
  var form = document.getElementById("enquiry-form");
  if (!form) return;

  var statusEl = document.getElementById("form-status");
  var btn = form.querySelector('button[type="submit"]');
  var contactInput = form.elements.namedItem("contact");
  var contactErrorEl = document.getElementById("contact-error");
  var CONTACT_MSG = "Please enter a phone number or email address so Duncan can get back to you.";

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.className = "form-status" + (isError ? " error" : "");
  }

  // Phone: digits plus + spaces brackets dots dashes, at least 10 digits.
  // Email: simple something@something.tld pattern.
  function isValidContact(value) {
    var v = (value || "").trim();
    if (!v) return false;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return true;
    if (/^[+\d\s().-]+$/.test(v) && v.replace(/\D/g, "").length >= 10) return true;
    return false;
  }

  function setContactError(msg) {
    if (contactErrorEl) contactErrorEl.textContent = msg || "";
    if (contactInput) {
      if (msg) contactInput.setAttribute("aria-invalid", "true");
      else contactInput.removeAttribute("aria-invalid");
    }
  }

  if (contactInput) {
    contactInput.addEventListener("input", function () {
      if (contactInput.getAttribute("aria-invalid") === "true" && isValidContact(contactInput.value)) {
        setContactError("");
      }
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    var name = (form.elements.namedItem("name").value || "").trim();
    var contact = (contactInput.value || "").trim();
    var issue = (form.elements.namedItem("issue").value || "").trim();

    if (!name || !contact || !issue) {
      if (!contact) setContactError(CONTACT_MSG);
      setStatus("Please fill in all fields.", true);
      return;
    }

    if (!isValidContact(contact)) {
      setContactError(CONTACT_MSG);
      setStatus("");
      contactInput.focus();
      return;
    }
    setContactError("");

    btn.disabled = true;
    setStatus("Sending…");

    try {
      var res = await fetch("/.herenow/data/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name, contact: contact, issue: issue })
      });
      if (!res.ok) {
        throw new Error("HTTP " + res.status);
      }
      form.reset();
      setStatus("Thanks, your message has been sent. We’ll get back to you soon.");
    } catch (err) {
      if (window.console && console.warn) console.warn("Enquiry send failed:", err);
      setStatus("Couldn’t send. Please call 07988 070768 or WhatsApp instead.", true);
    } finally {
      btn.disabled = false;
    }
  });
})();
