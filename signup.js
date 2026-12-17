(() => {
  const PAYPAL_CONFIG = window.NXT_GEN_PAYPAL_CONFIG || {};
  const TRAINING_PACKAGES = window.NXT_GEN_TRAINING_PACKAGES || {};

  const form = document.getElementById("registration-form");
  const signupFlow = document.getElementById("signup-flow");
  const confirmationPanel = document.getElementById("confirmation-panel");
  const confirmHeading = document.getElementById("confirm-heading");
  const receiptDetails = document.getElementById("receipt-details");
  const confirmEmailLink = document.getElementById("confirm-email-link");
  const printReceiptBtn = document.getElementById("print-receipt-btn");

  const summaryPackName = document.getElementById("summary-pack-name");
  const summaryPackRate = document.getElementById("summary-pack-rate");
  const summaryPackTotal = document.getElementById("summary-pack-total");
  const checkoutStatus = document.getElementById("checkout-status");

  const paypalContainer = document.getElementById("paypal-button-container");
  const reserveSpotBtn = document.getElementById("reserve-spot-btn");
  const paymentHeading = document.getElementById("payment-heading");
  const paymentSub = document.getElementById("payment-sub");

  const fields = {
    parentName: document.getElementById("reg-parent-name"),
    email: document.getElementById("reg-email"),
    phone: document.getElementById("reg-phone"),
    athleteName: document.getElementById("reg-athlete-name"),
    athleteAge: document.getElementById("reg-athlete-age"),
    position: document.getElementById("reg-position"),
    experience: document.getElementById("reg-experience"),
    notes: document.getElementById("reg-notes"),
    waiver: document.getElementById("reg-waiver"),
  };

  // ---------------------------------------------------------------------------
  // 1. Package Selection & URL Pre-fill (?pack=1-session|4-pack|10-pack|specialty-camp)
  // ---------------------------------------------------------------------------
  const getSelectedPackage = () => {
    const checked = form?.querySelector('input[name="packageId"]:checked');
    const id = checked?.value || "10-pack";
    return TRAINING_PACKAGES[id] || TRAINING_PACKAGES["10-pack"];
  };

  const formatUSD = (amount) => `$${Number(amount).toFixed(2)}`;

  const updateSummary = () => {
    const pkg = getSelectedPackage();
    if (!pkg) return;

    if (summaryPackName) summaryPackName.textContent = pkg.name;
    if (summaryPackRate) summaryPackRate.textContent = pkg.perSession;
    if (summaryPackTotal) summaryPackTotal.textContent = formatUSD(pkg.price);
    if (reserveSpotBtn) {
      reserveSpotBtn.textContent = `Reserve Spot (${formatUSD(pkg.price)})`;
    }
  };

  const preselectPackageFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const packParam = params.get("pack");
    if (packParam && TRAINING_PACKAGES[packParam]) {
      const radio = form?.querySelector(`input[name="packageId"][value="${CSS.escape(packParam)}"]`);
      if (radio) radio.checked = true;
    }
    updateSummary();
  };

  const packRadios = form?.querySelectorAll('input[name="packageId"]') || [];
  for (const radio of packRadios) {
    radio.addEventListener("change", updateSummary);
  }

  // ---------------------------------------------------------------------------
  // 2. Accessible Field Validation
  // ---------------------------------------------------------------------------
  const setError = (input, errorId, message, hintId = "") => {
    const errorEl = document.getElementById(errorId);
    if (!input || !errorEl) return;

    if (message) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", hintId ? `${hintId} ${errorId}` : errorId);
      errorEl.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      if (hintId) {
        input.setAttribute("aria-describedby", hintId);
      } else {
        input.removeAttribute("aria-describedby");
      }
      errorEl.textContent = "";
    }
  };

  const validators = {
    parentName: () => {
      const ok = fields.parentName.value.trim().length >= 2;
      setError(fields.parentName, "reg-parent-name-error", ok ? "" : "Please enter the parent or guardian's full name.");
      return ok;
    },
    email: () => {
      const val = fields.email.value.trim();
      const ok = val.length > 0 && fields.email.checkValidity();
      setError(fields.email, "reg-email-error", ok ? "" : "Please enter a valid email address.");
      return ok;
    },
    phone: () => {
      const digits = fields.phone.value.replace(/\D/g, "");
      const ok = digits.length >= 10;
      setError(fields.phone, "reg-phone-error", ok ? "" : "Please enter a 10-digit mobile phone number.");
      return ok;
    },
    athleteName: () => {
      const ok = fields.athleteName.value.trim().length >= 2;
      setError(fields.athleteName, "reg-athlete-name-error", ok ? "" : "Please enter the athlete's full name.");
      return ok;
    },
    athleteAge: () => {
      const age = Number(fields.athleteAge.value.trim());
      const ok = Number.isInteger(age) && age >= 6 && age <= 15;
      setError(fields.athleteAge, "reg-athlete-age-error", ok ? "" : "Enter an athlete age between 6 and 15.", "reg-age-hint");
      return ok;
    },
    position: () => {
      const ok = fields.position.value.trim().length > 0;
      setError(fields.position, "reg-position-error", ok ? "" : "Please select a primary position.");
      return ok;
    },
    waiver: () => {
      const ok = fields.waiver.checked;
      setError(fields.waiver, "reg-waiver-error", ok ? "" : "Please confirm parent/guardian acknowledgment to continue.");
      return ok;
    },
  };

  for (const [key, validateFn] of Object.entries(validators)) {
    const el = fields[key];
    if (!el) continue;

    el.addEventListener("blur", () => {
      if (key === "waiver" || el.value.trim().length > 0) {
        validateFn();
      }
    });

    const clearEvent = key === "waiver" || el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(clearEvent, () => {
      if (el.getAttribute("aria-invalid") === "true") {
        validateFn();
      }
    });
  }

  const validateForm = () => {
    const order = ["parentName", "email", "phone", "athleteName", "athleteAge", "position", "waiver"];
    let firstInvalid = null;

    for (const key of order) {
      const ok = validators[key]();
      if (!ok && !firstInvalid) {
        firstInvalid = fields[key];
      }
    }

    if (firstInvalid) {
      firstInvalid.focus();
      if (checkoutStatus) {
        checkoutStatus.textContent = "Please complete the highlighted registration fields before checking out.";
        checkoutStatus.dataset.state = "error";
      }
      return false;
    }

    if (checkoutStatus) {
      checkoutStatus.textContent = "";
      checkoutStatus.dataset.state = "";
    }
    return true;
  };

  const getRegistrationData = () => {
    const pkg = getSelectedPackage();
    return {
      packageId: pkg.id,
      packageName: pkg.name,
      amount: pkg.price,
      parentName: fields.parentName.value.trim(),
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      athleteName: fields.athleteName.value.trim(),
      athleteAge: fields.athleteAge.value.trim(),
      position: fields.position.value,
      experience: fields.experience.value,
      notes: fields.notes.value.trim(),
    };
  };

  // ---------------------------------------------------------------------------
  // 3. Confirmation Receipt Renderer (Safe DOM APIs)
  // ---------------------------------------------------------------------------
  const showConfirmation = (registration, transactionId, isDemo = false) => {
    if (!signupFlow || !confirmationPanel || !receiptDetails) return;

    receiptDetails.replaceChildren();

    const rows = [
      ["Status", isDemo ? "Registration Requested (Payment Pending)" : "Paid via PayPal"],
      ["Confirmation ID", transactionId],
      ["Training Package", `${registration.packageName} (${formatUSD(registration.amount)})`],
      ["Athlete", `${registration.athleteName} (Age ${registration.athleteAge})`],
      ["Position & Level", `${registration.position} · ${registration.experience}`],
      ["Parent / Guardian", `${registration.parentName} · ${registration.phone}`],
      ["Email", registration.email],
    ];

    if (registration.notes) {
      rows.push(["Notes", registration.notes]);
    }

    for (const [label, value] of rows) {
      const wrapper = document.createElement("div");
      wrapper.className = "receipt-row";

      const dt = document.createElement("dt");
      dt.textContent = label;

      const dd = document.createElement("dd");
      dd.textContent = value;

      wrapper.append(dt, dd);
      receiptDetails.append(wrapper);
    }

    const subject = `New Registration: ${registration.athleteName} (${registration.packageName})`;
    const body = `Hi NXT Gen Performance,\n\nI just registered ${registration.athleteName} (Age ${registration.athleteAge}, ${registration.position}) for the ${registration.packageName} (${formatUSD(registration.amount)}).\nParent: ${registration.parentName}\nEmail: ${registration.email}\nPhone: ${registration.phone}\nConfirmation ID: ${transactionId}`;
    if (confirmEmailLink) {
      confirmEmailLink.href = `mailto:info@nxtgenperformance.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    signupFlow.hidden = true;
    confirmationPanel.hidden = false;
    confirmHeading?.focus();
  };

  printReceiptBtn?.addEventListener("click", () => window.print());

  // ---------------------------------------------------------------------------
  // 4. PayPal JS SDK Loader & Checkout Integration
  // ---------------------------------------------------------------------------
  const isPayPalConfigured = () =>
    typeof PAYPAL_CONFIG.clientId === "string" &&
    PAYPAL_CONFIG.clientId.trim().length > 10 &&
    !PAYPAL_CONFIG.clientId.includes("YOUR_PAYPAL_CLIENT_ID");

  const loadPayPalSdk = () =>
    new Promise((resolve, reject) => {
      if (window.paypal) {
        resolve(window.paypal);
        return;
      }

      const params = new URLSearchParams({
        "client-id": PAYPAL_CONFIG.clientId.trim(),
        currency: PAYPAL_CONFIG.currency || "USD",
        intent: "capture",
        "enable-funding": "venmo,card",
      });

      const script = document.createElement("script");
      script.src = `https://www.paypal.com/sdk/js?${params.toString()}`;
      script.async = true;
      script.addEventListener("load", () => resolve(window.paypal));
      script.addEventListener("error", () => reject(new Error("Failed to load PayPal SDK.")));
      document.head.append(script);
    });

  const initPayPalButtons = async () => {
    if (!isPayPalConfigured()) {
      if (reserveSpotBtn) reserveSpotBtn.hidden = false;
      return;
    }

    if (paymentHeading) paymentHeading.textContent = "Pay with PayPal";
    if (paymentSub) paymentSub.textContent = "Pay with PayPal, Venmo, or debit/credit card.";

    try {
      const paypal = await loadPayPalSdk();

      paypal
        .Buttons({
          style: {
            layout: "vertical",
            color: "gold",
            shape: "pill",
            label: "paypal",
          },

          onClick: (_data, actions) => {
            return validateForm() ? actions.resolve() : actions.reject();
          },

          createOrder: async (_data, actions) => {
            const reg = getRegistrationData();

            if (PAYPAL_CONFIG.createOrderUrl) {
              const response = await fetch(PAYPAL_CONFIG.createOrderUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(reg),
              });
              const order = await response.json();
              return order.id;
            }

            return actions.order.create({
              purchase_units: [
                {
                  description: `NXT Gen Performance — ${reg.packageName} (${reg.athleteName}, Age ${reg.athleteAge}, ${reg.position})`.slice(0, 127),
                  custom_id: `${reg.packageId}|${reg.athleteName}|${reg.phone}`.slice(0, 127),
                  amount: {
                    currency_code: PAYPAL_CONFIG.currency || "USD",
                    value: Number(reg.amount).toFixed(2),
                  },
                },
              ],
            });
          },

          onApprove: async (data, actions) => {
            const reg = getRegistrationData();
            if (checkoutStatus) {
              checkoutStatus.textContent = "Finalizing your payment…";
              checkoutStatus.dataset.state = "";
            }

            let transactionId = data.orderID;

            if (PAYPAL_CONFIG.captureOrderUrl) {
              const response = await fetch(PAYPAL_CONFIG.captureOrderUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderID: data.orderID, registration: reg }),
              });
              const result = await response.json();
              transactionId = result.transactionId || data.orderID;
            } else {
              const details = await actions.order.capture();
              transactionId = details?.id || data.orderID;
            }

            showConfirmation(reg, transactionId, false);
          },

          onCancel: () => {
            if (checkoutStatus) {
              checkoutStatus.textContent = "Payment cancelled. Your registration details are still saved above.";
              checkoutStatus.dataset.state = "";
            }
          },

          onError: (err) => {
            console.error("PayPal checkout error:", err);
            if (checkoutStatus) {
              checkoutStatus.textContent = "Unable to process PayPal checkout right now. Please try again or email info@nxtgenperformance.com.";
              checkoutStatus.dataset.state = "error";
            }
          },
        })
        .render(paypalContainer);
    } catch (err) {
      console.error(err);
      if (checkoutStatus) {
        checkoutStatus.textContent = "Could not load PayPal. Please check your Client ID in paypal-config.js or email info@nxtgenperformance.com.";
        checkoutStatus.dataset.state = "error";
      }
    }
  };

  reserveSpotBtn?.addEventListener("click", () => {
    if (!validateForm()) return;
    const reg = getRegistrationData();
    const refId = `NGP-${Date.now().toString(36).toUpperCase()}`;
    showConfirmation(reg, refId, true);
  });

  preselectPackageFromUrl();
  initPayPalButtons();
})();
