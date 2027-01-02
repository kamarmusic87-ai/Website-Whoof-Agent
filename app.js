document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Menu Toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');

  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }

  // 2. Interactive Spatial Pro Preview Tabs (Sidebar + Topbar Sync)
  const tabTriggers = document.querySelectorAll('[data-tab]');
  const tabPanels = document.querySelectorAll('[data-panel]');

  function switchTab(targetTab) {
    tabTriggers.forEach((btn) => {
      const isMatch = btn.dataset.tab === targetTab;
      btn.classList.toggle('active', isMatch);
      if (btn.hasAttribute('aria-selected')) {
        btn.setAttribute('aria-selected', String(isMatch));
      }
    });

    tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.panel === targetTab);
    });
  }

  tabTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // 3. Privacy Mode Toggle (Rp Nominal Masking)
  const togglePrivacyBtn = document.getElementById('togglePrivacyBtn');
  const sensitiveNodes = document.querySelectorAll('[data-real][data-masked]');
  let isMasked = false;

  if (togglePrivacyBtn) {
    togglePrivacyBtn.addEventListener('click', () => {
      isMasked = !isMasked;
      sensitiveNodes.forEach((el) => {
        el.textContent = isMasked ? el.dataset.masked : el.dataset.real;
      });
      togglePrivacyBtn.style.background = isMasked
        ? 'rgba(16, 185, 129, 0.24)'
        : 'rgba(255, 255, 255, 0.08)';
    });
  }

  // 4. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const qBtn = item.querySelector('.faq-question');
    qBtn.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      faqItems.forEach((i) => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  // 5. Billing Toggle (Bulanan / Tahunan) & Order Modal
  const billingBtns = document.querySelectorAll('.billing-btn');
  const priceNums = document.querySelectorAll('.price-amount .num[data-monthly]');
  const pricePeriods = document.querySelectorAll('.price-amount .period[data-monthly]');
  const billingNotes = document.querySelectorAll('.billing-note[data-monthly]');
  const openOrderBtns = document.querySelectorAll('.open-order-btn');

  billingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.billing;
      billingBtns.forEach((b) => b.classList.toggle('active', b === btn));

      priceNums.forEach((el) => {
        el.textContent = el.dataset[mode];
      });

      pricePeriods.forEach((el) => {
        el.textContent = el.dataset[mode];
      });

      billingNotes.forEach((el) => {
        el.textContent = el.dataset[mode];
      });

      openOrderBtns.forEach((orderBtn) => {
        const base = orderBtn.dataset.planBase;
        const priceLabel = orderBtn.dataset[mode];
        if (base && priceLabel) {
          orderBtn.dataset.plan = `${base} — ${priceLabel}`;
        }
      });
    });
  });

  const inlineCheckout = document.getElementById('inlineCheckout');
  const closeCheckoutBtn = document.getElementById('closeCheckoutBtn');
  const doneModalBtn = document.getElementById('doneModalBtn');
  const planInput = document.getElementById('planInput');
  const payAmountDisplay = document.getElementById('payAmountDisplay');
  const checkoutPaymentFields = document.getElementById('checkoutPaymentFields');
  const modalTitle = document.getElementById('modalTitle');
  const submitOrderBtn = document.getElementById('submitOrderBtn');
  const waConfirmOrderLink = document.getElementById('waConfirmOrderLink');
  const orderForm = document.getElementById('orderForm');
  const modalStepForm = document.getElementById('modalStepForm');
  const modalStepSuccess = document.getElementById('modalStepSuccess');
  const selectableCards = document.querySelectorAll('.price-card, .token-card');

  const payTabs = document.querySelectorAll('.pay-tab');
  const payBoxQris = document.getElementById('payBoxQris');
  const payBoxTransfer = document.getElementById('payBoxTransfer');
  const copyAccBtns = document.querySelectorAll('.copy-acc-btn');

  // Opsional 1: Isi endpoint webhook/Formspree/backend Anda untuk kirim email otomatis
  const EMAIL_WEBHOOK_URL = '';

  // Opsional 2: Isi kredensial EmailJS (gratis di emailjs.com) untuk kirim email otomatis ke pembeli
  const EMAILJS_CONFIG = {
    serviceId: 'service_sta3skp',
    templateId: 'template_teikkr9',
    publicKey: 'oxoaj-EF4slPqKh5o'
  };

  function trackEvent(eventName, params = {}) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  }

  document.querySelectorAll('a[download]').forEach((dlBtn) => {
    dlBtn.addEventListener('click', () => {
      trackEvent('download_app', { version: 'v2.6.6' });
    });
  });

  let selectedPayMethod = 'transfer';

  let isTrialCheckout = false;

  function openInlineCheckout(planName, triggerBtn) {
    trackEvent('select_plan', { plan: planName });
    isTrialCheckout = /trial/i.test(String(planName || ''));
    planInput.value = planName;
    if (payAmountDisplay) {
      const parts = planName.split('—');
      payAmountDisplay.textContent = parts[1] ? `Total: ${parts[1].trim()}` : planName;
    }
    if (checkoutPaymentFields) {
      checkoutPaymentFields.hidden = isTrialCheckout;
    }
    if (modalTitle) {
      modalTitle.textContent = isTrialCheckout ? 'Daftar Trial Gratis (3–7 Hari)' : 'Checkout Paket Sewa';
    }
    if (submitOrderBtn) {
      submitOrderBtn.textContent = isTrialCheckout ? 'Minta Kode Trial Gratis' : 'Konfirmasi Pembayaran';
    }

    selectableCards.forEach((card) => card.classList.remove('selected'));
    if (triggerBtn) {
      const parentCard = triggerBtn.closest('.price-card, .token-card');
      if (parentCard) {
        parentCard.classList.add('selected');
        const parentSection = parentCard.closest('section');
        if (parentSection && inlineCheckout) {
          parentSection.appendChild(inlineCheckout);
        }
      }
    }

    if (modalStepForm && modalStepSuccess) {
      modalStepForm.hidden = false;
      modalStepSuccess.hidden = true;
    }

    inlineCheckout.hidden = false;
    inlineCheckout.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function closeInlineCheckout() {
    inlineCheckout.hidden = true;
    selectableCards.forEach((card) => card.classList.remove('selected'));
  }

  openOrderBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openInlineCheckout(btn.dataset.plan, btn);
    });
  });

  selectableCards.forEach((card) => {
    card.addEventListener('click', () => {
      const btn = card.querySelector('.open-order-btn');
      if (btn) openInlineCheckout(btn.dataset.plan, btn);
    });
  });

  if (closeCheckoutBtn) closeCheckoutBtn.addEventListener('click', closeInlineCheckout);
  if (doneModalBtn) doneModalBtn.addEventListener('click', closeInlineCheckout);

  // Switch Payment Method (QRIS / Transfer Bank)
  payTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      selectedPayMethod = tab.dataset.pay;
      payTabs.forEach((t) => t.classList.toggle('active', t === tab));
      if (payBoxQris && payBoxTransfer) {
        payBoxQris.classList.toggle('active', selectedPayMethod === 'qris');
        payBoxTransfer.classList.toggle('active', selectedPayMethod === 'transfer');
      }
    });
  });

  // Copy Bank Account Number
  copyAccBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const acc = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(acc);
        const orig = btn.textContent;
        btn.textContent = 'Tersalin!';
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch {
        btn.textContent = acc;
      }
    });
  });

  if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const plan = planInput.value.trim();
      const name = document.getElementById('buyerName').value.trim();
      const wa = document.getElementById('buyerWa').value.trim();
      const email = document.getElementById('buyerEmail').value.trim();
      const proofInput = document.getElementById('paymentProof');
      const proofName = proofInput && proofInput.files.length > 0
        ? proofInput.files[0].name
        : 'Belum dilampirkan';
      const methodLabel = isTrialCheckout
        ? 'Trial Gratis'
        : (selectedPayMethod === 'qris' ? 'QRIS' : 'Transfer Bank');
      const orderId = `INV-WF-${Date.now().toString().slice(-6)}`;

      // Simpan data pesanan + bukti bayar ke Netlify Forms
      const netlifyOrderId = document.getElementById('netlifyOrderId');
      const netlifyPayMethod = document.getElementById('netlifyPayMethod');
      if (netlifyOrderId) netlifyOrderId.value = orderId;
      if (netlifyPayMethod) netlifyPayMethod.value = methodLabel;

      let issuedTrialKey = '';
      if (isTrialCheckout) {
        try {
          const tRes = await fetch('/.netlify/functions/trial', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, name, wa }),
          });
          if (tRes.ok) {
            const tData = await tRes.json();
            if (tData?.ok && tData.licenseKey) issuedTrialKey = tData.licenseKey;
          }
        } catch (err) {
          console.warn('Trial generator endpoint belum aktif:', err);
        }
      } else {
        try {
          const pRes = await fetch('/.netlify/functions/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId, email, name, wa, plan }),
          });
          if (pRes.ok) {
            const pData = await pRes.json();
            if (pData?.mode === 'midtrans' && pData.redirectUrl) {
              window.open(pData.redirectUrl, '_blank', 'noopener');
            }
          }
        } catch (err) {
          console.warn('Payment gateway check skipped:', err);
        }
      }

      try {
        const formData = new FormData(orderForm);
        await fetch('/', {
          method: 'POST',
          body: formData
        });
      } catch (err) {
        console.warn('Netlify Forms gagal mengirim:', err);
      }

      // Kirim ke EmailJS jika sudah dikonfigurasi
      if (EMAILJS_CONFIG.serviceId && EMAILJS_CONFIG.templateId && EMAILJS_CONFIG.publicKey) {
        try {
          await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              service_id: EMAILJS_CONFIG.serviceId,
              template_id: EMAILJS_CONFIG.templateId,
              user_id: EMAILJS_CONFIG.publicKey,
              template_params: {
                order_id: orderId,
                plan,
                buyer_name: name,
                buyer_wa: wa,
                buyer_email: email,
                payment_method: methodLabel,
                proof_name: issuedTrialKey ? `KODE TRIAL: ${issuedTrialKey}` : proofName,
                license_key: issuedTrialKey || '-'
              }
            })
          });
        } catch (err) {
          console.warn('EmailJS gagal mengirim:', err);
        }
      }

      // Kirim ke webhook email / backend jika sudah dikonfigurasi
      trackEvent('checkout_submit', { plan, method: methodLabel });
      if (EMAIL_WEBHOOK_URL) {
        try {
          await fetch(EMAIL_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId, plan, name, wa, email, method: methodLabel, proofName, licenseKey: issuedTrialKey })
          });
        } catch (err) {
          console.warn('Webhook email gagal dihubungi:', err);
        }
      }

      // Tampilkan ringkasan konfirmasi langsung di dalam jendela modal
      document.getElementById('invOrderId').textContent = orderId;
      document.getElementById('invPlan').textContent = plan;
      document.getElementById('invMethod').textContent = methodLabel;
      document.getElementById('invEmail').textContent = email;
      document.getElementById('invProof').textContent = issuedTrialKey ? 'Otomatis Aktif' : proofName;
      const invLicRow = document.getElementById('invLicenseRow');
      const invLicKey = document.getElementById('invLicenseKey');
      if (invLicRow && invLicKey) {
        if (issuedTrialKey) {
          invLicKey.textContent = issuedTrialKey;
          invLicRow.hidden = false;
        } else {
          invLicRow.hidden = true;
        }
      }
      document.getElementById('successEmailMsg').textContent = isTrialCheckout
        ? (issuedTrialKey
            ? `Kode Trial Gratis Anda sudah aktif! Masukkan Email (${email}) & Kode Lisensi di bawah ini ke aplikasi Whoof Agent.`
            : `Permintaan Trial diterima! Kode lisensi Trial untuk ${email} akan segera dikirim ke email/WhatsApp Anda.`)
        : `Notifikasi invoice & detail aktivasi lisensi akan dikirim langsung ke email ${email}.`;

      if (waConfirmOrderLink) {
        const waText = isTrialCheckout
          ? `Halo Admin Whoof Agent, saya baru mendaftar Trial Gratis:\n• ID: ${orderId}\n• Nama: ${name}\n• Email: ${email}\n• Paket: ${plan}`
          : `Halo Admin Whoof Agent, saya sudah melakukan pemesanan:\n• ID: ${orderId}\n• Nama: ${name}\n• Email: ${email}\n• Paket: ${plan}\n• Metode: ${methodLabel}`;
        waConfirmOrderLink.href = `https://wa.me/6282321866113?text=${encodeURIComponent(waText)}`;
      }

      modalStepForm.hidden = true;
      modalStepSuccess.hidden = false;
      orderForm.reset();
    });
  }
});
