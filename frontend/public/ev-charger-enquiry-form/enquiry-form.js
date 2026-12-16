(() => {
  const form = document.querySelector('[data-id="form"]');
  if (!(form instanceof HTMLFormElement)) return;

  const configuredApiBase = window.EZ_API_BASE_URL;
  const apiBaseUrl =
    typeof configuredApiBase === "string" && configuredApiBase.trim()
      ? new URL(configuredApiBase, window.location.href)
      : new URL("../api/", window.location.href);
  const apiUrl = (path) => new URL(path, apiBaseUrl).toString();
  const find = (id) => form.querySelector(`[data-id="${id}"]`);
  const fullName = find("fullName");
  const phone = find("phone");
  const countryCode = find("countryCode");
  const captchaInput = find("captchaInput");
  const captchaImage = find("captchaImage");
  const captchaError = find("captchaError");
  const otpInput = find("otpInput");
  const otpWrapper = form.querySelector(".OtpInputWrapper");
  const otpGroup = otpWrapper?.querySelector(".form-group");
  const otpMessage = form.querySelector(".otpTextMsg");
  const otpError = find("OtpError");
  const otpExpiredError = find("OtpExpiredError");
  const generateButton = find("contactUsForm");
  const submitButton = find("validateBtn");
  const resendButton = form.querySelector(".resetOTP");
  const successMessage = find("confirmationSuccess");
  const confirmationEmailStatus = find("confirmationEmailStatus");
  const confirmationAudio = find("confirmationAudio");
  const playConfirmationSoundButton = find("playConfirmationSound");
  const terms = find("acceptTerms");
  const stateSelect = find("state");
  const citySelect = find("city");

  if (
    !(phone instanceof HTMLInputElement) ||
    !(countryCode instanceof HTMLSelectElement) ||
    !(captchaInput instanceof HTMLInputElement) ||
    !(captchaImage instanceof HTMLElement) ||
    !(otpInput instanceof HTMLInputElement) ||
    !(generateButton instanceof HTMLButtonElement) ||
    !(submitButton instanceof HTMLButtonElement)
  ) {
    return;
  }

  let captchaCode = "";
  let challengeId = null;
  let challengePhone = null;
  let stateCityData = [];
  let confirmationSoundRequested = false;

  const showError = (element, message) => {
    if (!(element instanceof HTMLElement)) return;
    element.textContent = message;
    element.style.display = "block";
  };

  const hideError = (element) => {
    if (!(element instanceof HTMLElement)) return;
    element.style.display = "none";
  };

  const setStatus = (message) => {
    if (otpMessage instanceof HTMLElement) otpMessage.textContent = message;
  };

  const playConfirmationSound = () => {
    if (!(confirmationAudio instanceof HTMLAudioElement) || confirmationSoundRequested) return;
    confirmationSoundRequested = true;
    confirmationAudio.currentTime = 0;
    try {
      const playback = confirmationAudio.play();
      if (playback instanceof Promise) {
        void playback.catch((error) => {
          confirmationSoundRequested = false;
          if (playConfirmationSoundButton instanceof HTMLButtonElement) {
            playConfirmationSoundButton.hidden = false;
          }
          console.warn("The confirmation sound could not be played.", error);
        });
      }
    } catch (error) {
      confirmationSoundRequested = false;
      if (playConfirmationSoundButton instanceof HTMLButtonElement) {
        playConfirmationSoundButton.hidden = false;
      }
      console.warn("The confirmation sound could not be played.", error);
    }
  };

  const confirmationEmailMessage = (status) => {
    switch (status) {
      case "sent":
        return "A confirmation email has been sent to the address you entered.";
      case "already_sent":
        return "A confirmation email was already sent to this address; no second email was sent.";
      case "already_attempted":
        return "An email attempt was already made for this address; no second email was sent.";
      case "failed":
        return "Your request was submitted, but we could not send the confirmation email. Please contact our team.";
      case "configuration_error":
      case "not_configured":
        return "Your request was submitted, but email confirmation is not configured yet.";
      default:
        return "";
    }
  };

  const currentPhone = () => {
    const digits = phone.value.replace(/\D/g, "");
    return `${countryCode.value}${digits}`;
  };

  const postJson = async (path, payload) => {
    const response = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || "The request could not be completed.");
    }
    return result;
  };

  const resetOtp = () => {
    challengeId = null;
    challengePhone = null;
    otpInput.value = "";
    otpInput.required = false;
    if (otpWrapper instanceof HTMLElement) otpWrapper.style.display = "none";
    if (otpGroup instanceof HTMLElement) otpGroup.style.display = "none";
    generateButton.style.display = "";
    submitButton.style.display = "none";
    hideError(otpError);
    hideError(otpExpiredError);
  };

  const validateForm = (includeOtp) => {
    hideError(captchaError);
    for (const element of Array.from(form.elements)) {
      if (!(
        element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement
      )) {
        continue;
      }
      if (!element.required || (!includeOtp && element === otpInput)) continue;
      if (!element.checkValidity()) {
        element.reportValidity();
        return false;
      }
    }

    if (captchaInput.value.trim().toLowerCase() !== captchaCode.toLowerCase()) {
      showError(captchaError, "The displayed text does not match. Please try again.");
      captchaInput.focus();
      return false;
    }

    return true;
  };

  const loadStateCityData = async () => {
    const response = await fetch("./state-city.json");
    if (!response.ok) throw new Error("The state and city list could not be loaded.");
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("The state and city list is invalid.");
    stateCityData = data;

    if (!(stateSelect instanceof HTMLSelectElement) || !(citySelect instanceof HTMLSelectElement))
      return;
    stateSelect.replaceChildren(new Option("Select State", ""));
    citySelect.replaceChildren(new Option("Select City", ""));
    citySelect.disabled = true;
    for (const item of stateCityData) {
      if (typeof item.state === "string" && Array.isArray(item.cities)) {
        stateSelect.add(new Option(item.state, item.state));
      }
    }
  };

  const populateCities = () => {
    if (!(stateSelect instanceof HTMLSelectElement) || !(citySelect instanceof HTMLSelectElement))
      return;
    citySelect.replaceChildren(new Option("Select City", ""));
    const selected = stateCityData.find((item) => item.state === stateSelect.value);
    if (!selected || !Array.isArray(selected.cities)) {
      citySelect.disabled = true;
      return;
    }
    for (const city of selected.cities) {
      if (typeof city === "string") citySelect.add(new Option(city, city));
    }
    citySelect.disabled = false;
  };

  const requestOtp = async () => {
    hideError(otpError);
    hideError(otpExpiredError);
    if (!validateForm(false)) return;
    if (!/^[6-9][0-9]{9}$/.test(phone.value.replace(/\D/g, ""))) {
      phone.setCustomValidity("Enter a valid 10-digit mobile number.");
      phone.reportValidity();
      phone.setCustomValidity("");
      return;
    }

    generateButton.disabled = true;
    setStatus("Creating your WhatsApp verification request…");
    try {
      const result = await postJson("otp-request.php", {
        name: fullName instanceof HTMLInputElement ? fullName.value.trim() : "",
        phone: currentPhone(),
        consent: true,
      });
      challengeId = result.challengeId;
      challengePhone = currentPhone();
      otpInput.required = true;
      if (otpWrapper instanceof HTMLElement) {
        otpWrapper.style.display = window.matchMedia("(max-width: 991px)").matches
          ? "block"
          : "flex";
      }
      if (otpGroup instanceof HTMLElement) otpGroup.style.display = "block";
      generateButton.style.display = "none";
      submitButton.style.display = "block";
      otpInput.focus();
      setStatus(result.message);
    } catch (error) {
      showError(
        otpError,
        error instanceof Error ? error.message : "The request could not be completed.",
      );
      setStatus("Your verification request was not created.");
    } finally {
      generateButton.disabled = false;
    }
  };

  const submissionFields = () => {
    const fieldIds = [
      "fullName",
      "company",
      "email",
      "contactMode",
      "enquiring",
      "timeOfContact",
      "address",
      "pinCode",
      "state",
      "city",
      "message",
    ];
    const fields = {};
    for (const id of fieldIds) {
      const element = find(id);
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement
      ) {
        fields[id] = element.value.trim();
      }
    }
    fields.phone = currentPhone();
    fields.consent = terms instanceof HTMLInputElement && terms.checked ? "on" : "";
    return fields;
  };

  const submitEnquiry = async () => {
    hideError(otpError);
    hideError(otpExpiredError);
    if (!validateForm(true)) return;
    if (!challengeId || challengePhone !== currentPhone()) {
      resetOtp();
      showError(otpError, "The phone number changed. Generate a new verification request.");
      return;
    }
    if (!/^[0-9]{6}$/.test(otpInput.value.trim())) {
      otpInput.setCustomValidity("Enter the six-digit code sent by our team.");
      otpInput.reportValidity();
      otpInput.setCustomValidity("");
      return;
    }

    submitButton.disabled = true;
    setStatus("Verifying your code…");
    try {
      await postJson("otp-verify.php", {
        challengeId,
        phone: currentPhone(),
        code: otpInput.value.trim(),
      });
      setStatus("Saving your verified enquiry…");
      const result = await postJson("contact.php", {
        formType: "ev_charger_enquiry",
        fields: submissionFields(),
        otpChallengeId: challengeId,
      });
      if (successMessage instanceof HTMLElement) {
        successMessage.hidden = false;
        successMessage.classList.add("is-visible");
      }
      if (confirmationEmailStatus instanceof HTMLElement) {
        confirmationEmailStatus.textContent = confirmationEmailMessage(
          result.confirmationEmailStatus,
        );
      }
      playConfirmationSound();
      generateButton.disabled = true;
      submitButton.style.display = "none";
      otpInput.disabled = true;
      setStatus(result.message);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "The enquiry could not be submitted.";
      if (/expired|too many|new code/i.test(message)) showError(otpExpiredError, message);
      else showError(otpError, message);
      setStatus("Your enquiry has not been submitted.");
    } finally {
      submitButton.disabled = false;
    }
  };

  window.generateCaptcha = () => {
    const characters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    captchaCode = Array.from(bytes, (byte) => characters[byte % characters.length]).join("");
    captchaImage.textContent = captchaCode;
    captchaInput.value = "";
    hideError(captchaError);
  };

  form.querySelectorAll(".error-message").forEach((element) => hideError(element));
  if (otpMessage instanceof HTMLElement) {
    otpMessage.setAttribute("role", "status");
    otpMessage.setAttribute("aria-live", "polite");
  }
  otpInput.required = false;
  resetOtp();
  window.generateCaptcha();

  if (phone.value) phone.value = phone.value.replace(/\D/g, "");
  phone.inputMode = "numeric";
  phone.maxLength = 10;
  phone.pattern = "[6-9][0-9]{9}";
  otpInput.inputMode = "numeric";
  otpInput.maxLength = 6;

  if (stateSelect instanceof HTMLSelectElement && citySelect instanceof HTMLSelectElement) {
    stateSelect.addEventListener("change", populateCities);
  }

  phone.addEventListener("input", () => {
    phone.value = phone.value.replace(/\D/g, "").slice(0, 10);
    if (challengePhone && challengePhone !== currentPhone()) {
      resetOtp();
      setStatus("The phone number changed. Generate a new verification request.");
    }
  });

  generateButton.addEventListener("click", (event) => {
    event.preventDefault();
    void requestOtp();
  });

  resendButton?.addEventListener("click", () => {
    resetOtp();
    void requestOtp();
  });

  playConfirmationSoundButton?.addEventListener("click", playConfirmationSound);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.submitter === submitButton || challengeId) void submitEnquiry();
    else void requestOtp();
  });

  void loadStateCityData().catch((error) => {
    const message =
      error instanceof Error ? error.message : "The state and city list could not be loaded.";
    setStatus(message);
    generateButton.disabled = true;
  });
})();
