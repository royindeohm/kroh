'use strict';

/**
 * KROH Booking — Form validation & WhatsApp integration
 *
 * HTML contract:
 *   #booking-form            — <form> element
 *   #booking-name            — text input
 *   #booking-phone           — tel input
 *   #booking-email           — email input (optional)
 *   #booking-service         — select dropdown
 *   #booking-date            — date input
 *   #booking-time            — time input
 *   #booking-message         — textarea
 *   #booking-submit          — submit button
 *   #booking-success         — success message container
 *   .form-group              — wrapper for each field
 *   .form-error (#error-*)   — error message spans
 *
 * Classes toggled:
 *   form-group--error  — validation failed
 *   form-group--valid  — validation passed
 */
;(function () {
  /* ───────── Constants ───────── */
  const WHATSAPP_NUMBER = '919876543210';

  const FIELDS = {
    name    : { required: true,  minLen: 2 },
    phone   : { required: true,  pattern: /^[6-9]\d{9}$/ },
    email   : { required: false, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    service : { required: true },
    date    : { required: true },
    time    : { required: true },
  };

  /* ───────── State ───────── */
  let form, submitBtn, successEl;
  let inputs = {};
  let errors = {};

  /* ───────── Helpers ───────── */

  function getGroup(field) {
    return inputs[field] ? inputs[field].closest('.form-group') : null;
  }

  function showError(field, message) {
    const group = getGroup(field);
    if (group) {
      group.classList.add('form-group--error');
      group.classList.remove('form-group--valid');
    }
    if (errors[field]) {
      errors[field].textContent = message;
    }
  }

  function showValid(field) {
    const group = getGroup(field);
    if (group) {
      group.classList.remove('form-group--error');
      group.classList.add('form-group--valid');
    }
    if (errors[field]) {
      errors[field].textContent = '';
    }
  }

  function clearState(field) {
    const group = getGroup(field);
    if (group) {
      group.classList.remove('form-group--error', 'form-group--valid');
    }
    if (errors[field]) {
      errors[field].textContent = '';
    }
  }

  /* ───────── Validation ───────── */

  function validateField(field) {
    const config = FIELDS[field];
    if (!config) return true;

    const value = (inputs[field].value || '').trim();

    // Required check
    if (config.required && !value) {
      const label = field.charAt(0).toUpperCase() + field.slice(1);
      showError(field, label + ' is required');
      return false;
    }

    // Skip further checks if empty and not required
    if (!value) {
      clearState(field);
      return true;
    }

    // Min length
    if (config.minLen && value.length < config.minLen) {
      showError(field, 'Must be at least ' + config.minLen + ' characters');
      return false;
    }

    // Pattern (phone / email)
    if (config.pattern && !config.pattern.test(value)) {
      if (field === 'phone') {
        showError(field, 'Enter a valid 10-digit Indian phone number');
      } else if (field === 'email') {
        showError(field, 'Enter a valid email address');
      }
      return false;
    }

    // Date — must be today or future
    if (field === 'date') {
      const today    = new Date();
      today.setHours(0, 0, 0, 0);
      const selected = new Date(value + 'T00:00:00');
      if (selected < today) {
        showError(field, 'Please select today or a future date');
        return false;
      }
    }

    showValid(field);
    return true;
  }

  function validateAll() {
    let isValid = true;
    Object.keys(FIELDS).forEach(function (field) {
      if (!validateField(field)) isValid = false;
    });
    return isValid;
  }

  /* ───────── WhatsApp Message ───────── */

  function buildWhatsAppMessage() {
    const name    = inputs.name.value.trim();
    const phone   = inputs.phone.value.trim();
    const email   = inputs.email.value.trim() || 'Not provided';
    const service = inputs.service.value;
    const date    = inputs.date.value;
    const time    = inputs.time.value;
    const message = inputs.message ? inputs.message.value.trim() : '';

    // Format date nicely
    let formattedDate = date;
    try {
      const d = new Date(date + 'T00:00:00');
      formattedDate = d.toLocaleDateString('en-IN', {
        weekday: 'long',
        year   : 'numeric',
        month  : 'long',
        day    : 'numeric',
      });
    } catch (e) { /* fallback to raw date */ }

    // Format time nicely
    let formattedTime = time;
    try {
      const [h, m] = time.split(':');
      const d = new Date();
      d.setHours(parseInt(h, 10), parseInt(m, 10));
      formattedTime = d.toLocaleTimeString('en-IN', {
        hour  : '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch (e) { /* fallback */ }

    const lines = [
      '✨ *New Appointment Request — KROH*',
      '',
      '👤 Name: ' + name,
      '📱 Phone: ' + phone,
      '📧 Email: ' + email,
      '💅 Service: ' + service,
      '📅 Date: ' + formattedDate,
      '🕐 Time: ' + formattedTime,
    ];

    if (message) {
      lines.push('💬 Message: ' + message);
    }

    return lines.join('\n');
  }

  /* ───────── Submit Handler ───────── */

  function handleSubmit(e) {
    e.preventDefault();

    if (!validateAll()) {
      // Focus first error field
      const firstError = form.querySelector('.form-group--error .form-input');
      if (firstError) firstError.focus();
      return;
    }

    // Build & open WhatsApp
    const msg = buildWhatsAppMessage();
    const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);

    window.open(url, '_blank');

    // Show success state
    form.style.display = 'none';
    if (successEl) {
      successEl.style.display = 'block';
      // Trigger CSS animation
      requestAnimationFrame(function () {
        successEl.classList.add('form-success--visible');
      });
    }
  }

  /* ───────── Set Min Date ───────── */

  function setMinDate() {
    if (inputs.date) {
      const today = new Date();
      const yyyy  = today.getFullYear();
      const mm    = String(today.getMonth() + 1).padStart(2, '0');
      const dd    = String(today.getDate()).padStart(2, '0');
      inputs.date.setAttribute('min', yyyy + '-' + mm + '-' + dd);
    }
  }

  /* ───────── Init ───────── */

  function init() {
    form      = document.getElementById('booking-form');
    submitBtn = document.getElementById('booking-submit');
    successEl = document.getElementById('booking-success');

    if (!form) return;

    // Cache inputs
    inputs = {
      name   : document.getElementById('booking-name'),
      phone  : document.getElementById('booking-phone'),
      email  : document.getElementById('booking-email'),
      service: document.getElementById('booking-service'),
      date   : document.getElementById('booking-date'),
      time   : document.getElementById('booking-time'),
      message: document.getElementById('booking-message'),
    };

    // Cache error spans
    errors = {
      name   : document.getElementById('error-name'),
      phone  : document.getElementById('error-phone'),
      email  : document.getElementById('error-email'),
      service: document.getElementById('error-service'),
      date   : document.getElementById('error-date'),
      time   : document.getElementById('error-time'),
    };

    // Set min date to today
    setMinDate();

    // Real-time validation on blur
    Object.keys(FIELDS).forEach(function (field) {
      if (inputs[field]) {
        inputs[field].addEventListener('blur', function () {
          validateField(field);
        });

        // Also validate on change for select/date/time
        if (field === 'service' || field === 'date' || field === 'time') {
          inputs[field].addEventListener('change', function () {
            validateField(field);
          });
        }
      }
    });

    // Form submit
    form.addEventListener('submit', handleSubmit);
  }

  /* ───────── Export ───────── */
  window.KrohBooking = { init: init };
})();
