import { suscribir } from '../../api/newsletter.js';

function getMessageEl(form) {
  let msg = form.querySelector(".news-msg, #mensaje");
  if (!msg) {
    msg = document.createElement("p");
    msg.className = "news-msg";
    msg.setAttribute("aria-live", "polite");
    form.appendChild(msg);
  }
  return msg;
}

document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (!form.matches("#form-newsletter, [data-newsletter]")) return;
  e.preventDefault();

  const button = form.querySelector("button[type='submit']");
  const mensaje = getMessageEl(form);
  const email = form.email.value.trim();

  button.disabled = true;
  mensaje.textContent = "Enviando...";

  try {
    await suscribir(email);
    mensaje.textContent = "¡Listo! Revisa tu correo de confirmación.";
    form.reset();
  } catch {
    mensaje.textContent = "No se pudo enviar el correo. Intenta de nuevo.";
  } finally {
    button.disabled = false;
  }
});
